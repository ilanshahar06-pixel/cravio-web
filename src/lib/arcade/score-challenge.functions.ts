// "Challenge a friend" on the server. Creating a challenge and recording an attempt need sign-in;
// reading one is public (names only, never emails or user ids). Before the database update every
// call answers { ready: false } / reason "migration" and the pages show "coming soon".
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { ARCADE_GAMES } from "@/lib/arcade-catalog";
import {
  CHALLENGE_SCORE_MAX,
  FLAGSHIP_GAME_ID,
  challengeExpiry,
  cleanChallengeScore,
  compareChallenge,
  generateChallengeCode,
  isChallengeExpired,
  normalizeChallengeCode,
  type ChallengeResult,
} from "./score-challenge";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const DEFAULT_NAME = "Cravio player";
const arcadeName = (id: string) => (id === FLAGSHIP_GAME_ID ? "Neon Cyber Strike" : (ARCADE_GAMES.find((g) => g.id === id)?.name ?? null));

async function publicName(d: Db, userId: string): Promise<string> {
  const { data } = await d.from("creator_profiles").select("display_name").eq("user_id", userId).maybeSingle();
  const n = typeof data?.display_name === "string" ? data.display_name.trim().slice(0, 60) : "";
  return n || DEFAULT_NAME;
}

type Reason = "migration" | "notFound" | "closed" | "own" | "rate" | "failed";
function reasonOf(e: { message?: string; code?: string } | null | undefined): Reason {
  const m = e?.message ?? "";
  if (schemaMissing(e)) return "migration";
  if (/challenge_closed/.test(m)) return "closed";
  if (/challenge_own/.test(m)) return "own";
  if (/challenge_rate_limited/.test(m)) return "rate";
  return "failed";
}

const gameInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("arcade"), id: z.string().regex(/^[A-Za-z0-9:_-]{1,80}$/) }),
  z.object({ kind: z.literal("published"), slug: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/) }),
]);

export const createScoreChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game: gameInput, runId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true; code: string } | { ok: false; reason: Reason }> => {
    const d = await db();
    let gameKey: string | null = null;
    let projectId: string | null = null;
    if (data.game.kind === "arcade") {
      if (!arcadeName(data.game.id)) return { ok: false, reason: "notFound" };
      gameKey = data.game.id;
    } else {
      const { data: p, error } = await d.from("projects").select("id").eq("publish_slug", data.game.slug).eq("is_published", true).maybeSingle();
      if (error) return { ok: false, reason: reasonOf(error) };
      if (!p) return { ok: false, reason: "notFound" };
      projectId = p.id;
    }
    const runGame = gameKey ?? `project:${projectId}`;
    const { completedRun } = await import("./game-runs.server");
    const run = await completedRun(context.userId, data.runId, runGame);
    const score = run ? cleanChallengeScore(run.score) : null;
    if (score === null) return { ok: false, reason: "failed" };
    const name = await publicName(d, context.userId);
    // A clash on the unique code is very unlikely; try a few fresh codes.
    for (let i = 0; i < 4; i++) {
      const code = generateChallengeCode();
      const { error } = await d.from("score_challenges").insert({
        code,
        game_key: gameKey,
        project_id: projectId,
        creator_user_id: context.userId,
        creator_name: name,
        target_score: score,
        expires_at: challengeExpiry(),
      });
      if (!error) return { ok: true, code };
      if (error.code !== "23505") return { ok: false, reason: reasonOf(error) };
    }
    return { ok: false, reason: "failed" };
  });

export type ChallengeAttemptView = { name: string; score: number; result: ChallengeResult; margin: number; createdAt: string };
export type ChallengeView =
  | { ready: false }
  | { ready: true; found: false }
  | {
      ready: true;
      found: true;
      code: string;
      game: { kind: "arcade"; id: string; name: string | null } | { kind: "published"; slug: string | null; name: string | null };
      creatorName: string;
      targetScore: number;
      createdAt: string;
      expiresAt: string;
      expired: boolean;
      attempts: ChallengeAttemptView[];
      attemptCount: number;
    };

/** A challenge with its best attempts. Public: names and scores only. */
export const getScoreChallenge = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ code: z.string().max(40) }).parse(d))
  .handler(async ({ data }): Promise<ChallengeView> => {
    const code = normalizeChallengeCode(data.code);
    if (!code) return { ready: true, found: false };
    const d = await db();
    const { data: ch, error } = await d.from("score_challenges").select("id, code, game_key, project_id, creator_name, target_score, created_at, expires_at").eq("code", code).maybeSingle();
    if (error) return schemaMissing(error) ? { ready: false } : { ready: true, found: false };
    if (!ch) return { ready: true, found: false };
    const [attempts, count, project] = await Promise.all([
      d.from("score_challenge_attempts").select("challenger_name, score, created_at").eq("challenge_id", ch.id).order("score", { ascending: false }).order("created_at").limit(20),
      d.from("score_challenge_attempts").select("id", { count: "exact", head: true }).eq("challenge_id", ch.id),
      ch.project_id ? d.from("projects").select("name, publish_slug, is_published").eq("id", ch.project_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const p = project.data as { name: string; publish_slug: string | null; is_published: boolean } | null;
    return {
      ready: true,
      found: true,
      code: ch.code,
      game: ch.game_key
        ? { kind: "arcade", id: ch.game_key, name: arcadeName(ch.game_key) }
        : { kind: "published", slug: p?.is_published ? p.publish_slug : null, name: p?.name ?? null },
      creatorName: ch.creator_name,
      targetScore: ch.target_score,
      createdAt: ch.created_at,
      expiresAt: ch.expires_at,
      expired: isChallengeExpired(ch.expires_at),
      attempts: ((attempts.data ?? []) as { challenger_name: string; score: number; created_at: string }[]).map((a) => ({
        name: a.challenger_name,
        score: a.score,
        createdAt: a.created_at,
        ...compareChallenge(a.score, ch.target_score),
      })),
      attemptCount: count.count ?? 0,
    };
  });

/** Records a signed-in player's score on a challenge and says who won, by how much. */
export const submitChallengeAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().max(40), runId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true; result: ChallengeResult; margin: number; target: number } | { ok: false; reason: Reason }> => {
    const code = normalizeChallengeCode(data.code);
    if (!code) return { ok: false, reason: "notFound" };
    const d = await db();
    const { data: ch, error } = await d.from("score_challenges").select("id, creator_user_id, target_score, expires_at, game_key, project_id").eq("code", code).maybeSingle();
    if (error) return { ok: false, reason: reasonOf(error) };
    if (!ch) return { ok: false, reason: "notFound" };
    if (isChallengeExpired(ch.expires_at)) return { ok: false, reason: "closed" };
    if (ch.creator_user_id === context.userId) return { ok: false, reason: "own" };
    const runGame = ch.game_key ?? `project:${ch.project_id}`;
    const { completedRun } = await import("./game-runs.server");
    const run = await completedRun(context.userId, data.runId, runGame);
    const score = run ? cleanChallengeScore(run.score) : null;
    if (score === null) return { ok: false, reason: "failed" };
    const name = await publicName(d, context.userId);
    const ins = await d.from("score_challenge_attempts").insert({ challenge_id: ch.id, challenger_user_id: context.userId, challenger_name: name, score });
    if (ins.error) return { ok: false, reason: reasonOf(ins.error) };
    return { ok: true, target: ch.target_score, ...compareChallenge(score, ch.target_score) };
  });
