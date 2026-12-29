// "Send feedback to creator" on the server: send (signed in, cleaned, abuse-checked, rate-limited),
// the creator's inbox, mark as read, and "Report abuse" (into the moderator queue).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { FEEDBACK_KINDS, canSendFeedback, feedbackProblem, feedbackRateLimited, feedbackReportDetails, stripHtml, type FeedbackItem, type FeedbackKind, type InboxResult } from "./creator-feedback";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const target = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("publish"), slug: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/) }),
  z.object({ kind: z.literal("share"), shareId: z.string().regex(/^[A-Za-z0-9_-]{4,80}$/) }),
]);

export const sendCreatorFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ target, kind: z.enum(FEEDBACK_KINDS), message: z.string().max(4000) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const problem = feedbackProblem(data.message);
    if (problem) throw new Error(problem);
    const message = stripHtml(data.message);
    const d = await db();
    const q =
      data.target.kind === "publish"
        ? d.from("projects").select("id, owner_id").eq("publish_slug", data.target.slug).eq("is_published", true)
        : d.from("projects").select("id, owner_id").eq("share_id", data.target.shareId).neq("share_permission", "none");
    const { data: p } = await q.maybeSingle();
    if (!p?.id) throw new Error("notFound");
    if (!canSendFeedback(context.userId, p.owner_id)) throw new Error("self");
    const since = new Date(Date.now() - 60 * 60_000).toISOString();
    const recent = await d.from("creator_feedback").select("created_at").eq("sender_user_id", context.userId).eq("project_id", p.id).gte("created_at", since).limit(10);
    if (recent.error) throw new Error(schemaMissing(recent.error) ? "migration" : "failed");
    if (feedbackRateLimited(((recent.data ?? []) as { created_at: string }[]).map((r) => r.created_at))) throw new Error("rate");
    const ins = await d.from("creator_feedback").insert({ project_id: p.id, creator_user_id: p.owner_id, sender_user_id: context.userId, kind: data.kind, message });
    if (ins.error) throw new Error(/feedback_rate_limited/.test(ins.error.message ?? "") ? "rate" : schemaMissing(ins.error) ? "migration" : "failed");
    return { ok: true };
  });

/** The creator's feedback inbox (visible messages only; who sent it is never shown). */
export const listMyFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<InboxResult> => {
    const d = await db();
    const r = await d.from("creator_feedback").select("id, project_id, kind, message, is_read, created_at").eq("creator_user_id", context.userId).eq("status", "visible").order("created_at", { ascending: false }).limit(50);
    if (r.error) return { ready: false };
    const rows = (r.data ?? []) as { id: string; project_id: string; kind: FeedbackKind; message: string; is_read: boolean; created_at: string }[];
    const ids = [...new Set(rows.map((x) => x.project_id))];
    const projects = ids.length ? await d.from("projects").select("id, name, publish_slug, is_published").in("id", ids) : { data: [] };
    const byId = new Map(((projects.data ?? []) as { id: string; name: string; publish_slug: string | null; is_published: boolean }[]).map((p) => [p.id, p]));
    const items: FeedbackItem[] = rows.map((x) => {
      const p = byId.get(x.project_id);
      return { id: x.id, kind: x.kind, message: x.message, isRead: x.is_read, createdAt: x.created_at, project: { name: p?.name ?? "", slug: p?.is_published ? p.publish_slug : null } };
    });
    return { ready: true, items, unread: items.filter((i) => !i.isRead).length };
  });

export const markFeedbackRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ids: z.array(z.string().uuid()).max(50).optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const d = await db();
    let q = d.from("creator_feedback").update({ is_read: true }).eq("creator_user_id", context.userId).eq("is_read", false);
    if (data.ids?.length) q = q.in("id", data.ids);
    const r = await q;
    if (r.error) throw new Error(schemaMissing(r.error) ? "migration" : "failed");
    return { ok: true };
  });

/** The creator reports a message: hidden from their inbox, queued for moderators with its text. */
export const reportFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const f = await d.from("creator_feedback").select("id, kind, message, status").eq("id", data.id).eq("creator_user_id", context.userId).maybeSingle();
    if (f.error) throw new Error(schemaMissing(f.error) ? "migration" : "failed");
    if (!f.data) throw new Error("notFound");
    const upd = await d.from("creator_feedback").update({ status: "reported", is_read: true }).eq("id", data.id);
    if (upd.error) throw new Error("failed");
    if (f.data.status === "visible") {
      await d.from("content_reports").insert({ target_type: "feedback", target_id: data.id, reason: "inappropriate", details: feedbackReportDetails(f.data.kind, f.data.message), reporter_id: context.userId, status: "open" });
    }
    return { ok: true };
  });
