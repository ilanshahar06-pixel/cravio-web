// Server only: the safety review run on public publish (Arcade, Marketplace). Never logs the
// screened text or the model's answer, and never shows either to anyone.
import { schemaMissing } from "@/lib/community/admin";
import {
  SAFETY_SYSTEM_PROMPT,
  buildSafetyText,
  combineSafety,
  parseSafetyVerdict,
  precheckSafety,
  safetyReportDetails,
  type SafetyDecision,
  type SafetyFinding,
  type SafetyInput,
} from "./safety-review";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

const MODEL_TIMEOUT_MS = 9000;

async function askModel(text: string): Promise<SafetyFinding | null> {
  try {
    const { quickText } = await import("@/lib/ai-text.server");
    const answer = await Promise.race([
      quickText(SAFETY_SYSTEM_PROMPT, `Screen this creation:\n"""\n${text}\n"""`),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), MODEL_TIMEOUT_MS)),
    ]);
    return parseSafetyVerdict(answer);
  } catch {
    return null; // provider down or not configured: the pre-check decides (see combineSafety)
  }
}

/** Pre-check, then the model (skipped when the pre-check already blocks). */
export async function runSafetyReview(input: SafetyInput): Promise<SafetyDecision> {
  const text = buildSafetyText(input);
  const pre = precheckSafety(text, input.html ?? "");
  if (pre.verdict === "block") return combineSafety(pre, null);
  const ai = await askModel(text);
  const decision = combineSafety(pre, ai);
  if (decision.verdict !== "pass") console.info("[safety] held or blocked", decision.verdict, decision.category, decision.source);
  return decision;
}

/**
 * Puts a held item at the top of the moderators' queue. Best effort: returns false when the
 * reports table (or the new reason) is not there yet; the item stays held either way.
 */
export async function queueForModerators(db: Db, target: { type: "publish" | "marketplace"; id: string }, decision: SafetyDecision): Promise<boolean> {
  try {
    // One open automatic report per item is enough.
    const { data: open } = await db
      .from("content_reports")
      .select("id")
      .eq("target_type", target.type)
      .eq("target_id", target.id)
      .eq("reason", "auto_safety_review")
      .in("status", ["open", "reviewing"])
      .limit(1);
    if ((open ?? []).length) return true;
    const { error } = await db.from("content_reports").insert({
      target_type: target.type,
      target_id: target.id.slice(0, 200),
      reason: "auto_safety_review",
      details: safetyReportDetails(decision),
      reporter_id: null,
    });
    if (error && !schemaMissing(error)) console.error("[safety] report insert failed", error.code ?? "");
    return !error;
  } catch {
    return false;
  }
}

/** True when the moderation columns exist (the migration ran). */
export function moderationReady(error: { message?: string; code?: string } | null | undefined): boolean {
  return !schemaMissing(error);
}
