// Public scores are paused until gameplay can be verified. Local personal bests remain available.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEVEL_COUNT } from "./flagship-neon-strike";

export type ScoreRow = { user_id: string; display_name: string; score: number; level: number };

export const flagshipLeaderboard = createServerFn({ method: "GET" }).handler(async () => ({ ready: false, rows: [] as ScoreRow[], paused: true }));

export const submitFlagshipScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ score: z.number().int().min(0).max(50_000_000), level: z.number().int().min(1).max(LEVEL_COUNT), runId: z.string().uuid() }).parse(d))
  .handler(async (): Promise<{ ok: true; best: number; improved: boolean } | { ok: false; reason: "not_ready" | "implausible" }> => ({ ok: false, reason: "not_ready" }));
