// Enforces the AI limits on the server (see ai-limits.ts for the rules).
import { AI_LIMITS, MemoryLimiter, checkDailyCount, limitErrorMessage, type AiKind } from "./ai-limits";

const memory = new MemoryLimiter();

/**
 * Counts one request of `kind` for the person, or throws a tagged limit error. The database count
 * (bump_ai_usage) is shared by every server; until its migration is applied only the in-memory
 * window applies, and a database hiccup never blocks a request.
 */
export async function enforceAiLimit(userId: string, kind: AiKind): Promise<void> {
  const local = memory.take(userId, kind);
  if (!local.ok) throw new Error(limitErrorMessage(local.reason));
  let count: number | null = null;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabaseAdmin as any).rpc("bump_ai_usage", { p_user: userId, p_kind: kind });
    if (!error && typeof data === "number") count = data;
  } catch {
    count = null;
  }
  const shared = checkDailyCount(count, AI_LIMITS[kind]);
  if (!shared.ok) throw new Error(limitErrorMessage(shared.reason));
}
