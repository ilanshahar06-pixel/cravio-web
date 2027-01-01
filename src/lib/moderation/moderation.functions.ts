// Moderators acting on a reported or held item: approve (publish), hide, or "Hide & revoke
// verified badge". Every call re-checks the caller's role on the server, and every change is
// written to staff_audit_logs.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { requirePermission, writeAudit, type Db } from "@/lib/staff/actor.server";
import { MODERATION_STATUSES, hideAndRevokePlan, moderatorActions, reportItem, type ModerationStatus, type ModeratorAction } from "./safety-review";

const fail = (e: { message?: string; code?: string } | null | undefined): never => {
  throw new Error(schemaMissing(e) ? "migration" : "failed");
};

type Item = { kind: "project" | "listing"; id: string; ownerId: string; status: ModerationStatus; ownerVerified: boolean; paid: boolean };

async function loadItem(db: Db, targetType: string, targetId: string): Promise<Item | null> {
  const ref = reportItem(targetType, targetId);
  if (!ref) return null;
  const table = ref.kind === "project" ? "projects" : "marketplace_listings";
  const cols = ref.kind === "project" ? "id, owner_id, is_published" : "id, seller_id, status, price_cents";
  const col = ref.kind === "project" ? "publish_slug" : "id";
  const key = ref.kind === "project" ? ref.slug : ref.id;
  let res = await db.from(table).select(`${cols}, moderation_status`).eq(col, key).maybeSingle();
  if (res.error && schemaMissing(res.error)) res = await db.from(table).select(cols).eq(col, key).maybeSingle();
  if (res.error) fail(res.error);
  const row = res.data as { id: string; owner_id?: string; seller_id?: string; is_published?: boolean; status?: string; price_cents?: number; moderation_status?: string | null } | null;
  if (!row) return null;
  const ownerId = (row.owner_id ?? row.seller_id) as string;
  const live = ref.kind === "project" ? !!row.is_published : row.status === "published";
  const status = MODERATION_STATUSES.includes(row.moderation_status as ModerationStatus) ? (row.moderation_status as ModerationStatus) : live ? "approved" : "hidden";
  const { data: prof } = await db.from("creator_profiles").select("verified").eq("user_id", ownerId).maybeSingle();
  return { kind: ref.kind, id: row.id, ownerId, status, ownerVerified: !!prof?.verified, paid: (row.price_cents ?? 0) > 0 };
}

/** Writes the item's new state; retries without the moderation columns before the migration. */
async function setItem(db: Db, item: Item, publish: boolean, status: ModerationStatus, staffId: string) {
  const table = item.kind === "project" ? "projects" : "marketplace_listings";
  const live = item.kind === "project" ? { is_published: publish } : { status: publish ? "published" : "draft" };
  let res = await db.from(table).update({ ...live, moderation_status: status, moderation_note: `staff:${staffId.slice(0, 8)}`, moderated_at: new Date().toISOString() }).eq("id", item.id);
  if (res.error && schemaMissing(res.error)) res = await db.from(table).update(live).eq("id", item.id);
  if (res.error) fail(res.error);
  if (item.kind === "project" && !publish) {
    const { removeProjectArtOnUnpublish } = await import("@/lib/project-art.server");
    await removeProjectArtOnUnpublish(item.id, item.ownerId);
  }
}

export const staffModerateReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ reportId: z.string().uuid(), action: z.enum(["approve", "hide", "hide_revoke"]) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true; revoked: boolean }> => {
    const { db } = await requirePermission(context.userId, "reports.manage");
    const { data: report, error } = await db.from("content_reports").select("id, target_type, target_id, status").eq("id", data.reportId).maybeSingle();
    if (error) fail(error);
    if (!report) throw new Error("notFound");
    const item = await loadItem(db, report.target_type, report.target_id);
    if (!item) throw new Error("notFound");
    const allowed: ModeratorAction[] = moderatorActions({ status: item.status, ownerVerified: item.ownerVerified, exists: true });
    if (!allowed.includes(data.action)) throw new Error("forbidden");
    const where = `${report.target_type}:${report.target_id}`;

    if (data.action === "approve") {
      await setItem(db, item, true, "approved", context.userId);
      await writeAudit(db, context.userId, "moderation.approve", item.kind, item.id, { item: where });
    } else {
      await setItem(db, item, false, "hidden", context.userId);
      await writeAudit(db, context.userId, "moderation.hide", item.kind, item.id, { item: where, revoke: data.action === "hide_revoke" });
    }
    let revoked = false;
    if (data.action === "hide_revoke") {
      const plan = hideAndRevokePlan({ kind: item.kind, id: item.id, ownerId: item.ownerId });
      const v = await db.from("creator_profiles").update({ verified: false, verified_at: null }).eq("user_id", plan.revoke.user_id);
      if (v.error) fail(v.error);
      // Their paid listings leave the marketplace with the badge (the public list shows paid
      // items of verified creators only); drafts make sure they stay down if re-verified later.
      const paid = await db.from("marketplace_listings").update({ status: "draft" }).eq("seller_id", plan.revoke.user_id).gt("price_cents", 0).eq("status", "published");
      if (paid.error && !schemaMissing(paid.error)) fail(paid.error);
      await writeAudit(db, context.userId, "creator.verify", "creator", item.ownerId, { verified: false, reason: "moderation", item: where });
      revoked = true;
    }
    // The report is settled either way.
    const closed = await db.from("content_reports").update({ status: "resolved" }).eq("id", report.id);
    if (closed.error) fail(closed.error);
    await writeAudit(db, context.userId, "report.status", "content_report", report.id, { from: report.status, to: "resolved", item: where, action: data.action });
    return { ok: true, revoked };
  });
