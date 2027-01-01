// Neon Cyber Strike cloud leaderboard. Reads are public; a score is saved only for a signed-in
// player, only when it beats their best, and only when it passes the plausibility check.
// Before the database update that adds the table, reads are empty and saves say "not ready".

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEVEL_COUNT, plausibleRun } from "./flagship-neon-strike";

export type ScoreRow = { user_id: string; display_name: string; score: number; level: number };

type Loose = {
  from: (t: string) => {
    select: (c: string) => {
      order: (
        c: string,
        o: { ascending: boolean },
      ) => {
        limit: (
          n: number,
        ) => Promise<{ data: ScoreRow[] | null; error: { message: string } | null }>;
      };
      eq: (
        c: string,
        v: string,
      ) => {
        maybeSingle: () => Promise<{
          data: { score: number } | null;
          error: { message: string } | null;
        }>;
      };
    };
    upsert: (row: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  };
};

async function admin(): Promise<Loose & { from: (t: string) => unknown }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as Loose & { from: (t: string) => unknown };
}

export const flagshipLeaderboard = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const db = await admin();
    const { data, error } = await db
      .from("flagship_scores")
      .select("user_id, display_name, score, level")
      .order("score", { ascending: false })
      .limit(10);
    if (error) return { ready: false, rows: [] as ScoreRow[] };
    return {
      ready: true,
      rows: (data ?? []).map((r) => ({ ...r, display_name: String(r.display_name).slice(0, 40) })),
    };
  } catch {
    return { ready: false, rows: [] as ScoreRow[] };
  }
});

export const submitFlagshipScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        score: z.number().int().min(0).max(50_000_000),
        level: z.number().int().min(1).max(LEVEL_COUNT),
        runId: z.string().uuid(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { completeRun } = await import("@/lib/arcade/game-runs.server");
    const run = await completeRun(context.userId, data.runId, "neon-cyber-strike", data.score);
    if (!run) return { ok: false as const, reason: "not_ready" as const };
    if (!plausibleRun(data.score, data.level, run.seconds))
      return { ok: false as const, reason: "implausible" as const };
    const db = await admin();
    const prev = await db
      .from("flagship_scores")
      .select("score")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (prev.error) return { ok: false as const, reason: "not_ready" as const };
    if (prev.data && prev.data.score >= data.score)
      return { ok: true as const, best: prev.data.score, improved: false };
    const { data: profile } = await context.supabase
      .from("creator_profiles")
      .select("display_name")
      .eq("user_id", context.userId)
      .maybeSingle();
    const claims = context.claims as
      | { user_metadata?: { full_name?: string; name?: string } }
      | undefined;
    const name = (
      profile?.display_name ||
      claims?.user_metadata?.full_name ||
      claims?.user_metadata?.name ||
      "Pilot"
    ).slice(0, 40);
    const { error } = await db.from("flagship_scores").upsert({
      user_id: context.userId,
      display_name: name,
      score: data.score,
      level: data.level,
      seconds: run.seconds,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false as const, reason: "not_ready" as const };
    await (db.from("arcade_game_scores") as any).insert({ game_key: "neon-cyber-strike", user_id: context.userId, score: data.score, run_id: data.runId });
    return { ok: true as const, best: data.score, improved: true };
  });
