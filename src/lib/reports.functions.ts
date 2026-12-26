import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  REPORT_TARGETS,
  REPORT_TARGET_MAX,
  cleanDetails,
  isMissingTable,
  type ReportOutcome,
} from "./reports";
import { checkWindow } from "./ai-limits";

// Reports per network address: a few a minute, a few dozen a day.
const LIMIT = { perMinute: 5, perDay: 30 };
const hits = new Map<string, number[]>();

function allow(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 86_400_000);
  const ok = checkWindow(recent, now, LIMIT).ok;
  if (ok) recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > 5000) {
    const oldest = hits.keys().next().value;
    if (oldest !== undefined) hits.delete(oldest);
  }
  return ok;
}

/**
 * Files a report. Works signed in or not (a signed-in reporter is recorded). Never returns a
 * database error: only an outcome the report window turns into a sentence.
 */
export const submitReport = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        targetType: z.enum(REPORT_TARGETS),
        targetId: z.string().trim().min(1).max(REPORT_TARGET_MAX),
        reason: z.enum(REPORT_REASONS),
        details: z.string().max(REPORT_DETAILS_MAX * 2).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ outcome: ReportOutcome }> => {
    let ip = "";
    let token = "";
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const h = getRequest().headers;
      ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
      const auth = h.get("authorization") ?? "";
      if (auth.startsWith("Bearer ")) token = auth.slice(7);
    } catch {
      // Not in a request.
    }
    if (!allow(ip || "unknown")) return { outcome: "limited" };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      let reporterId: string | null = null;
      if (token.split(".").length === 3) {
        const { data: u } = await supabaseAdmin.auth.getUser(token).catch(() => ({ data: { user: null } }));
        reporterId = u.user?.id ?? null;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabaseAdmin as any).from("content_reports").insert({
        target_type: data.targetType,
        target_id: data.targetId,
        reason: data.reason,
        details: cleanDetails(data.details),
        reporter_id: reporterId,
      });
      if (error) {
        if (isMissingTable(error)) return { outcome: "unavailable" };
        console.error("[reports] insert failed", error.code ?? "");
        return { outcome: "failed" };
      }
      return { outcome: "saved" };
    } catch {
      return { outcome: "failed" };
    }
  });
