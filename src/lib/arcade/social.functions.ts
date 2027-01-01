import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_COMMENT, cleanComment, isGameKey, socialDbError, topScores, validScore, type ScoreRow } from "./social";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export type CommentView = { id: string; body: string; userId: string; name: string; createdAt: string };
export type ScoreView = { userId: string; name: string; score: number };
export type GameSocial = { ready: boolean; comments: CommentView[]; scores: ScoreView[] };

const gameKey = z.string().refine(isGameKey);

/** Public names only (never emails). */
async function namesFor(d: Awaited<ReturnType<typeof db>>, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await d.from("creator_profiles").select("user_id, display_name").in("user_id", [...new Set(ids)]);
  return new Map(((data ?? []) as { user_id: string; display_name: string | null }[]).map((p) => [p.user_id, p.display_name ?? ""]));
}

/** Comments and the top 10 (best per player) for one game. Public; "ready: false" before the tables exist. */
export const getGameSocial = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ game: gameKey }).parse(d))
  .handler(async ({ data }): Promise<GameSocial> => {
    const empty: GameSocial = { ready: false, comments: [], scores: [] };
    try {
      const d = await db();
      const [c, s] = await Promise.all([
        d.from("arcade_comments").select("id, body, user_id, created_at").eq("game_key", data.game).order("created_at", { ascending: false }).limit(50),
        d.from("arcade_game_scores").select("user_id, score, created_at").eq("game_key", data.game).order("score", { ascending: false }).order("created_at").limit(300),
      ]);
      if (c.error || s.error) return empty;
      const comments = (c.data ?? []) as { id: string; body: string; user_id: string; created_at: string }[];
      const top = topScores((s.data ?? []) as ScoreRow[]);
      const names = await namesFor(d, [...comments.map((x) => x.user_id), ...top.map((x) => x.user_id)]);
      const fallback = "Cravio Creator";
      return {
        ready: true,
        comments: comments.map((x) => ({ id: x.id, body: x.body, userId: x.user_id, name: names.get(x.user_id) || fallback, createdAt: x.created_at })),
        scores: top.map((x) => ({ userId: x.user_id, name: names.get(x.user_id) || fallback, score: x.score })),
      };
    } catch {
      return empty;
    }
  });

/** Posts a comment as the signed-in person (row-level security checks who). */
export const postGameComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game: gameKey, body: z.string().max(MAX_COMMENT * 2) }).parse(d))
  .handler(async ({ data, context }) => {
    const body = cleanComment(data.body);
    if (!body) throw new Error(data.body.trim() ? "tooLong" : "empty");
    const { error } = await context.supabase.from("arcade_comments" as never).insert({ game_key: data.game, body } as never);
    if (error) throw new Error(socialDbError(error));
    return { ok: true };
  });

export const deleteGameComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("arcade_comments" as never).delete().eq("id" as never, data.id as never).eq("user_id" as never, context.userId as never);
    if (error) throw new Error(socialDbError(error));
    return { ok: true };
  });

/** Records a finished run. Quietly does nothing before the table exists. */
export const submitGameScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game: gameKey, score: z.number(), runId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!validScore(data.score) || data.score === 0) return { saved: false };
    const { completeRun } = await import("./game-runs.server");
    const run = await completeRun(context.userId, data.runId, data.game, data.score);
    if (!run) return { saved: false };
    const d = await db();
    const { error } = await d.from("arcade_game_scores").insert({ game_key: data.game, user_id: context.userId, score: data.score, run_id: data.runId });
    return { saved: !error };
  });
