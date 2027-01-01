import { isGameKey } from "./social";

export type CompletedRun = { id: string; game_key: string; score: number; seconds: number };

/** Elapsed whole seconds for a run, or null for an implausible duration. */
export function runSeconds(startedAt: string, now = Date.now()): number | null {
  const elapsed = (now - Date.parse(startedAt)) / 1000;
  if (!Number.isFinite(elapsed) || elapsed < 1 || elapsed > 6 * 3600) return null;
  return Math.round(elapsed);
}

async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Opens a server-owned run. No browser role can read or edit this table directly. */
export async function startRun(userId: string, game: string): Promise<string | null> {
  if (!isGameKey(game)) return null;
  const { data, error } = await (await db())
    .from("game_runs")
    .insert({ user_id: userId, game_key: game })
    .select("id")
    .single();
  return error ? null : ((data as { id: string } | null)?.id ?? null);
}

/** Closes a run once, using elapsed server time rather than a client-supplied duration. */
export async function completeRun(userId: string, runId: string, game: string, score: number): Promise<CompletedRun | null> {
  const d = await db();
  const { data: run, error } = await d
    .from("game_runs")
    .select("id, game_key, started_at, ended_at")
    .eq("id", runId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !run || run.game_key !== game || run.ended_at) return null;
  const seconds = runSeconds(run.started_at);
  if (seconds === null) return null;
  const { data: closed, error: updateError } = await d
    .from("game_runs")
    .update({ ended_at: new Date().toISOString(), score, seconds })
    .eq("id", runId)
    .eq("user_id", userId)
    .is("ended_at", null)
    .select("id")
    .maybeSingle();
  if (updateError || !closed) return null;
  return { id: runId, game_key: game, score, seconds };
}

/** Reads a score only after the server closed its run; used by friend challenges. */
export async function completedRun(userId: string, runId: string, game: string): Promise<CompletedRun | null> {
  const { data, error } = await (await db())
    .from("game_runs")
    .select("id, game_key, score, seconds")
    .eq("id", runId)
    .eq("user_id", userId)
    .eq("game_key", game)
    .not("ended_at", "is", null)
    .maybeSingle();
  if (error || !data || typeof data.score !== "number") return null;
  return { id: data.id, game_key: data.game_key, score: data.score, seconds: data.seconds ?? 0 };
}
