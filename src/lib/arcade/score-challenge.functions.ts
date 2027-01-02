// "Challenge a friend" on the server. Creating a challenge and recording an attempt need sign-in;
// reading one is public (names only, never emails or user ids). Before the database update every
// call answers { ready: false } / reason "migration" and the pages show "coming soon".
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ChallengeResult } from "./score-challenge";
type Reason = "migration" | "notFound" | "closed" | "own" | "rate" | "failed";

const gameInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("arcade"), id: z.string().regex(/^[A-Za-z0-9:_-]{1,80}$/) }),
  z.object({ kind: z.literal("published"), slug: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/) }),
]);

export const createScoreChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game: gameInput, runId: z.string().uuid() }).parse(d))
  .handler(async (): Promise<{ ok: true; code: string } | { ok: false; reason: Reason }> => ({ ok: false, reason: "closed" }));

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

export const getScoreChallenge = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ code: z.string().max(40) }).parse(d))
  .handler(async (): Promise<ChallengeView> => ({ ready: false }));

export const submitChallengeAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().max(40), runId: z.string().uuid() }).parse(d))
  .handler(async (): Promise<{ ok: true; result: ChallengeResult; margin: number; target: number } | { ok: false; reason: Reason }> => ({ ok: false, reason: "closed" }));
