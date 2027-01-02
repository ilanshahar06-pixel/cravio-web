// Staff console server functions. Every call re-reads the caller's owner status and roles on the
// server (requirePermission); nothing the browser says about roles is trusted. Support sees
// tickets and a read-only user view that is logged before any data is read; moderators see the
// report queue; the owner (and active admins) manage staff accounts and read the audit log.
// No function here edits a user's work, signs in as a user, deletes accounts, refunds or reads
// secrets.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { REPLY_MAX, TICKET_STATUSES, cleanReply, statusAfterReply, type TicketCategory, type TicketStatus } from "@/lib/support/tickets";
import { MODERATION_STATUSES, reportItem, type ModerationStatus } from "@/lib/moderation/safety-review";
import { displayableEmail, generateTempPassword, internalStaffAlias, isInternalStaffAlias, normalizeStaffUsername, staffCreateAuditDetails, staffUsernameProblem } from "./staff-accounts";
import { isOwner as isOwnerAccount, requireOwner, requirePermission, resolveActor, writeAudit, type Db } from "./actor.server";
import {
  AUDIT_ACTIONS,
  STAFF_ROLES,
  canAssignRole,
  canHandleTicket,
  canManageMember,
  ticketScope,
  isStaffCode,
  permissionsOf,
  redactText,
  type AuditAction,
  type Permission,
  type StaffRole,
} from "./permissions";

const fail = (e: { message?: string; code?: string } | null | undefined): never => {
  throw new Error(schemaMissing(e) ? "migration" : "failed");
};

// ---------- Who am I ----------

export type StaffStatus = { isOwner: boolean; roles: StaffRole[]; active: boolean; disabled: boolean; permissions: Permission[]; migrated: boolean; mustChangePassword: boolean };

export const getStaffStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StaffStatus> => {
    try {
      const { actor, migrated } = await resolveActor(context.userId);
      return { isOwner: actor.isOwner, roles: actor.roles, active: actor.active, disabled: !!actor.disabled && !actor.isOwner, permissions: permissionsOf(actor), migrated, mustChangePassword: !!actor.mustChangePassword && !actor.isOwner && !actor.disabled };
    } catch {
      return { isOwner: false, roles: [], active: false, disabled: false, permissions: [], migrated: false, mustChangePassword: false };
    }
  });

// ---------- Support: tickets ----------

export type StaffTicketRow = {
  id: string;
  code: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  email: string;
  hasAccount: boolean;
  creationRef: string | null;
  createdAt: string;
  updatedAt: string;
};

type TicketRow = { id: string; ticket_code: string; subject: string; category: TicketCategory; status: TicketStatus; contact_email: string; user_id: string | null; creation_ref: string | null; created_at: string; updated_at: string };
const toTicket = (t: TicketRow): StaffTicketRow => ({
  id: t.id,
  code: t.ticket_code,
  subject: t.subject,
  category: t.category,
  status: t.status,
  email: t.contact_email,
  hasAccount: !!t.user_id,
  creationRef: t.creation_ref,
  createdAt: t.created_at,
  updatedAt: t.updated_at,
});
const TICKET_COLS = "id, ticket_code, subject, category, status, contact_email, user_id, creation_ref, created_at, updated_at";

export const staffListTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ status: z.enum(TICKET_STATUSES).nullable().optional(), q: z.string().max(80).optional() }).parse(d ?? {}))
  .handler(async ({ data, context }): Promise<StaffTicketRow[]> => {
    const { db, actor } = await requirePermission(context.userId, ["tickets.view", "tickets.billing"]);
    let q = db.from("support_tickets").select(TICKET_COLS).order("updated_at", { ascending: false }).limit(200);
    // Billing staff see billing tickets only, whatever the page asks for.
    if (ticketScope(actor) !== "all") q = q.eq("category", "billing");
    if (data.status) q = q.eq("status", data.status);
    const term = data.q?.trim();
    if (term && /^CRV-\d+$/i.test(term)) q = q.eq("ticket_code", term.toUpperCase());
    const { data: rows, error } = await q;
    if (error) fail(error);
    return ((rows ?? []) as TicketRow[]).map(toTicket);
  });

async function loadTicket(db: Db, id: string): Promise<TicketRow> {
  const { data, error } = await db.from("support_tickets").select(TICKET_COLS).eq("id", id).maybeSingle();
  if (error) fail(error);
  if (!data) throw new Error("notFound");
  return data as TicketRow;
}

export type StaffThreadMessage = { id: string; from: "user" | "staff" | "system"; body: string; at: string };

export const staffGetTicket = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ticketId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ticket: StaffTicketRow; messages: StaffThreadMessage[] }> => {
    const { db, actor } = await requirePermission(context.userId, ["tickets.view", "tickets.billing"]);
    const t = await loadTicket(db, data.ticketId);
    if (!canHandleTicket(actor, t.category, "view")) throw new Error("forbidden");
    const { data: rows, error } = await db.from("support_messages").select("id, sender_type, body, created_at").eq("ticket_id", t.id).order("created_at").limit(500);
    if (error) fail(error);
    await writeAudit(db, context.userId, "ticket.view", "support_ticket", t.ticket_code);
    return {
      ticket: toTicket(t),
      messages: ((rows ?? []) as { id: string; sender_type: StaffThreadMessage["from"]; body: string; created_at: string }[]).map((m) => ({ id: m.id, from: m.sender_type, body: m.body, at: m.created_at })),
    };
  });

export const staffReplyTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ ticketId: z.string().uuid(), body: z.string().max(REPLY_MAX * 2), status: z.enum(TICKET_STATUSES).nullable().optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await requirePermission(context.userId, ["tickets.reply", "tickets.billing"]);
    const body = cleanReply(data.body);
    if (!body) throw new Error("invalid");
    const t = await loadTicket(db, data.ticketId);
    if (!canHandleTicket(actor, t.category, "reply")) throw new Error("forbidden");
    const next = statusAfterReply("staff", t.status, data.status ?? null) as TicketStatus;
    const ins = await db.from("support_messages").insert({ ticket_id: t.id, sender_id: context.userId, sender_type: "staff", body });
    if (ins.error) fail(ins.error);
    const upd = await db.from("support_tickets").update({ status: next, assigned_to: context.userId, updated_at: new Date().toISOString() }).eq("id", t.id);
    if (upd.error) fail(upd.error);
    await writeAudit(db, context.userId, "ticket.reply", "support_ticket", t.ticket_code, { status: next, length: body.length });
    return { ok: true, status: next };
  });

export const staffSetTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ticketId: z.string().uuid(), status: z.enum(TICKET_STATUSES) }).parse(d))
  .handler(async ({ data, context }) => {
    const { db, actor } = await requirePermission(context.userId, ["tickets.status", "tickets.billing"]);
    const t = await loadTicket(db, data.ticketId);
    if (!canHandleTicket(actor, t.category, "status")) throw new Error("forbidden");
    if (t.status === data.status) return { ok: true };
    const { error } = await db.from("support_tickets").update({ status: data.status, updated_at: new Date().toISOString() }).eq("id", t.id);
    if (error) fail(error);
    await writeAudit(db, context.userId, "ticket.status", "support_ticket", t.ticket_code, { from: t.status, to: data.status });
    return { ok: true };
  });

// ---------- Support: read-only user view ----------

export type InvestigationView = {
  creations: { id: string; title: string; slug: string | null; createdAt: string; status: string; published: boolean; prompts: { text: string; at: string | null }[] }[];
  credits: { plan: string; usedToday: number; usedWeek: number; usedMonth: number; overageUsed: number } | null;
  aiUsage: { day: string; kind: string; count: number }[];
};

const MAX_PROMPTS = 40;
const MAX_PROMPT_LEN = 1200;

/** The prompts written in a creation: build prompts and the person's own Advisory messages. */
function promptsOf(history: unknown, chat: unknown): { text: string; at: string | null }[] {
  const out: { text: string; at: string | null }[] = [];
  for (const h of Array.isArray(history) ? history : []) {
    const p = h && typeof h === "object" ? (h as { prompt?: unknown; at?: unknown }) : null;
    if (p && typeof p.prompt === "string" && p.prompt.trim()) out.push({ text: p.prompt, at: typeof p.at === "string" ? p.at : null });
  }
  for (const m of Array.isArray(chat) ? chat : []) {
    const c = m && typeof m === "object" ? (m as { role?: unknown; content?: unknown; at?: unknown; ts?: unknown }) : null;
    if (c?.role === "user" && typeof c.content === "string" && c.content.trim()) {
      const at = typeof c.at === "string" ? c.at : typeof c.ts === "number" ? new Date(c.ts).toISOString() : null;
      out.push({ text: c.content, at });
    }
  }
  return out
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    .slice(0, MAX_PROMPTS)
    // Even here, keys and card numbers pasted into a prompt are hidden from staff.
    .map((p) => ({ text: redactText(p.text, MAX_PROMPT_LEN), at: p.at }));
}

/**
 * The ticket opener's creations, prompts and credit usage, read-only. The access is written to
 * the audit log first; if it can't be logged, nothing is shown.
 */
export const staffInvestigateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ticketId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<InvestigationView> => {
    const { db } = await requirePermission(context.userId, "user.investigate");
    const t = await loadTicket(db, data.ticketId);
    if (!t.user_id) throw new Error("guest");
    const logged = await writeAudit(db, context.userId, "user.investigate", "user", t.user_id, { ticket: t.ticket_code, scope: ["creations", "prompts", "credits"] });
    if (!logged) throw new Error("failed");

    const since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const [projects, credits, usage] = await Promise.all([
      db.from("projects").select("id, name, publish_slug, created_at, gen_status, is_published, prompts_history, advisory_chat").eq("owner_id", t.user_id).order("created_at", { ascending: false }).limit(50),
      db.from("user_credits").select("plan, used_today, week_used, month_used, overage_used").eq("user_id", t.user_id).maybeSingle(),
      db.from("ai_usage_daily").select("day, kind, count").eq("user_id", t.user_id).gte("day", since).order("day", { ascending: false }).limit(200),
    ]);
    if (projects.error) fail(projects.error);
    type P = { id: string; name: string; publish_slug: string | null; created_at: string; gen_status: string; is_published: boolean; prompts_history: unknown; advisory_chat: unknown };
    const c = credits.error ? null : (credits.data as { plan: string; used_today: number; week_used: number; month_used: number; overage_used: number } | null);
    return {
      creations: ((projects.data ?? []) as P[]).map((p) => ({
        id: p.id,
        title: p.name,
        slug: p.publish_slug,
        createdAt: p.created_at,
        status: p.gen_status,
        published: !!p.is_published,
        prompts: promptsOf(p.prompts_history, p.advisory_chat),
      })),
      credits: c ? { plan: c.plan, usedToday: c.used_today ?? 0, usedWeek: c.week_used ?? 0, usedMonth: c.month_used ?? 0, overageUsed: c.overage_used ?? 0 } : null,
      aiUsage: usage.error ? [] : ((usage.data ?? []) as { day: string; kind: string; count: number }[]),
    };
  });

// ---------- Moderators: content reports ----------

const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;
/** The creation or listing a report points at, for the moderator's buttons (no emails). */
export type ReportItem = { kind: "project" | "listing"; exists: boolean; status: ModerationStatus | null; ownerName: string | null; ownerVerified: boolean };
export type ReportRow = { id: string; targetType: string; targetId: string; reason: string; details: string | null; status: (typeof REPORT_STATUSES)[number]; createdAt: string; item: ReportItem | null };

async function reportItems(db: Db, rows: { target_type: string; target_id: string }[]): Promise<Map<string, ReportItem>> {
  const out = new Map<string, ReportItem>();
  const slugs: string[] = [];
  const listingIds: string[] = [];
  for (const r of rows) {
    const it = reportItem(r.target_type, r.target_id);
    if (it?.kind === "project") slugs.push(it.slug);
    else if (it?.kind === "listing") listingIds.push(it.id);
  }
  type P = { publish_slug: string; owner_id: string; is_published: boolean; moderation_status?: string | null };
  type L = { id: string; seller_id: string; status: string; moderation_status?: string | null };
  const withFallback = async <T,>(table: string, cols: string, col: string, ids: string[]): Promise<T[]> => {
    if (!ids.length) return [];
    let res = await db.from(table).select(`${cols}, moderation_status`).in(col, ids);
    if (res.error && schemaMissing(res.error)) res = await db.from(table).select(cols).in(col, ids);
    return res.error ? [] : ((res.data ?? []) as T[]);
  };
  const [projects, listings] = await Promise.all([
    withFallback<P>("projects", "publish_slug, owner_id, is_published", "publish_slug", [...new Set(slugs)]),
    withFallback<L>("marketplace_listings", "id, seller_id, status", "id", [...new Set(listingIds)]),
  ]);
  const owners = [...new Set([...projects.map((p) => p.owner_id), ...listings.map((l) => l.seller_id)])];
  const prof = owners.length ? await db.from("creator_profiles").select("user_id, display_name, verified").in("user_id", owners) : { data: [] };
  const byOwner = new Map(((prof.data ?? []) as { user_id: string; display_name: string | null; verified?: boolean | null }[]).map((p) => [p.user_id, p]));
  const statusOf = (m: string | null | undefined, live: boolean): ModerationStatus =>
    MODERATION_STATUSES.includes(m as ModerationStatus) ? (m as ModerationStatus) : live ? "approved" : "hidden";
  for (const p of projects) {
    const o = byOwner.get(p.owner_id);
    out.set(`publish:${p.publish_slug}`, { kind: "project", exists: true, status: statusOf(p.moderation_status, p.is_published), ownerName: o?.display_name ?? null, ownerVerified: !!o?.verified });
  }
  for (const l of listings) {
    const o = byOwner.get(l.seller_id);
    out.set(`marketplace:${l.id}`, { kind: "listing", exists: true, status: statusOf(l.moderation_status, l.status === "published"), ownerName: o?.display_name ?? null, ownerVerified: !!o?.verified });
  }
  return out;
}

export const staffListReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ status: z.enum(REPORT_STATUSES).nullable().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }): Promise<ReportRow[]> => {
    const { db } = await requirePermission(context.userId, "reports.view");
    let q = db.from("content_reports").select("id, target_type, target_id, reason, details, status, created_at").order("created_at", { ascending: false }).limit(100);
    if (data.status) q = q.eq("status", data.status);
    const { data: rows, error } = await q;
    if (error) fail(error);
    const list = (rows ?? []) as { id: string; target_type: string; target_id: string; reason: string; details: string | null; status: ReportRow["status"]; created_at: string }[];
    const items = await reportItems(db, list).catch(() => new Map<string, ReportItem>());
    return list.map((r) => ({
      id: r.id,
      targetType: r.target_type,
      targetId: r.target_id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: r.created_at,
      item: reportItem(r.target_type, r.target_id) ? (items.get(`${r.target_type}:${r.target_id}`) ?? { kind: r.target_type === "publish" ? "project" : "listing", exists: false, status: null, ownerName: null, ownerVerified: false }) : null,
    }));
  });

export const staffSetReportStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ reportId: z.string().uuid(), status: z.enum(REPORT_STATUSES), note: z.string().max(1000).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db } = await requirePermission(context.userId, "reports.manage");
    const { data: before, error: e1 } = await db.from("content_reports").select("id, status, target_type, target_id").eq("id", data.reportId).maybeSingle();
    if (e1) fail(e1);
    if (!before) throw new Error("notFound");
    const { error } = await db.from("content_reports").update({ status: data.status }).eq("id", data.reportId);
    if (error) fail(error);
    const note = cleanReply(data.note ?? "")?.slice(0, 1000) ?? null;
    await writeAudit(db, context.userId, "report.status", "content_report", data.reportId, {
      from: before.status,
      to: data.status,
      item: `${before.target_type}:${before.target_id}`,
      note,
    });
    return { ok: true };
  });

// ---------- Owner / admins: staff accounts ----------

/** No internal sign-in address is ever included: username accounts show their username instead. */
export type StaffMember = { userId: string; staffCode: string; displayName: string; role: StaffRole; active: boolean; createdAt: string; disabledAt: string | null; email: string | null; username: string | null; mustChangePassword: boolean };

export const listStaffMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StaffMember[]> => {
    const { db } = await requireOwner(context.userId, "staff.manage");
    const cols = "user_id, staff_code, display_name, role, is_active, created_at, disabled_at";
    let res = await db.from("staff_profiles").select(`${cols}, username, must_change_password`).order("created_at", { ascending: true }).limit(200);
    if (res.error && schemaMissing(res.error)) res = await db.from("staff_profiles").select(cols).order("created_at", { ascending: true }).limit(200);
    const { data, error } = res;
    if (error) fail(error);
    const rows = (data ?? []) as { user_id: string; staff_code: string; display_name: string; role: StaffRole; is_active: boolean; created_at: string; disabled_at: string | null; username?: string | null; must_change_password?: boolean }[];
    const emails = await Promise.all(
      rows.map((r) => db.auth.admin.getUserById(r.user_id).then((u: { data?: { user?: { email?: string } } }) => u.data?.user?.email ?? null).catch(() => null)),
    );
    return rows.map((r, i) => ({
      userId: r.user_id,
      staffCode: r.staff_code,
      displayName: r.display_name,
      role: r.role,
      active: r.is_active,
      createdAt: r.created_at,
      disabledAt: r.disabled_at,
      email: displayableEmail(emails[i]) || null,
      username: r.username ?? null,
      mustChangePassword: !!r.must_change_password,
    }));
  });

async function setRole(db: Db, userId: string, role: StaffRole) {
  const del = await db.from("user_roles").delete().eq("user_id", userId).in("role", STAFF_ROLES as unknown as string[]).neq("role", role);
  if (del.error) fail(del.error);
  const ins = await db.from("user_roles").upsert({ user_id: userId, role }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (ins.error) fail(ins.error);
}

/**
 * Adds a staff member by their own email (linking their existing account, or inviting them to
 * create one with their own password), or edits one. No password is ever set or shared here.
 */
export const saveStaffMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        userId: z.string().uuid().optional(),
        method: z.enum(["email", "username"]).default("email"),
        email: z.string().trim().max(254).optional(),
        username: z.string().max(64).optional(),
        staffCode: z.string().trim().toLowerCase(),
        displayName: z.string().trim().min(1).max(60),
        role: z.enum(STAFF_ROLES),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; invited: boolean; userId: string; tempPassword: string | null }> => {
    const { db, actor } = await requireOwner(context.userId, "staff.manage");
    if (!isStaffCode(data.staffCode)) throw new Error("code");
    if (!canAssignRole(actor, data.role)) throw new Error("forbidden");
    if (!data.userId && data.method === "username") return createUsernameStaff(db, context.userId, data);

    let userId = data.userId ?? null;
    let invited = false;
    let existing: { role: StaffRole } | null = null;
    if (userId) {
      const { data: row, error } = await db.from("staff_profiles").select("role").eq("user_id", userId).maybeSingle();
      if (error) fail(error);
      if (!row) throw new Error("notFound");
      existing = row as { role: StaffRole };
    } else {
      const email = (data.email ?? "").toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("email");
      const found = await db.rpc("staff_find_user_by_email", { p_email: email });
      if (found.error) fail(found.error);
      userId = (found.data as string | null) ?? null;
      if (!userId) {
        const inv = await db.auth.admin.inviteUserByEmail(email);
        if (inv.error || !inv.data?.user?.id) throw new Error("failed");
        userId = inv.data.user.id as string;
        invited = true;
      } else {
        const { data: row } = await db.from("staff_profiles").select("role").eq("user_id", userId).maybeSingle();
        existing = (row as { role: StaffRole } | null) ?? null;
      }
    }
    if (!userId) throw new Error("failed");
    if (!invited) {
      const proof = await db.rpc("staff_mailbox_proven", { uid: userId });
      if (proof.error || proof.data !== true) throw new Error("email");
    }
    if (userId === context.userId) throw new Error("self");
    // The owner account is never turned into (or edited as) a staff member.
    if (await isOwnerAccount(db, userId)) throw new Error("forbidden");
    if (existing && !canManageMember(actor, { userId, role: existing.role })) throw new Error("forbidden");

    const now = new Date().toISOString();
    const up = await db.from("staff_profiles").upsert(
      existing
        ? { user_id: userId, staff_code: data.staffCode, display_name: data.displayName, role: data.role, updated_at: now }
        : { user_id: userId, staff_code: data.staffCode, display_name: data.displayName, role: data.role, is_active: true, created_by: context.userId, created_at: now, updated_at: now },
      { onConflict: "user_id" },
    );
    if (up.error) {
      if (up.error.code === "23505") throw new Error("taken");
      fail(up.error);
    }
    await setRole(db, userId, data.role);
    await writeAudit(
      db,
      context.userId,
      existing ? "staff.update" : "staff.create",
      "staff",
      userId,
      existing
        ? { code: data.staffCode, role: data.role, previousRole: existing.role }
        : staffCreateAuditDetails({ username: "", staffCode: data.staffCode, role: data.role, method: "email", invited }),
    );
    return { ok: true, invited, userId, tempPassword: null };
  });

/**
 * A staff member without a personal email: an account behind an internal, non-routable address
 * (never shown or logged), a one-time password shown once to the owner, and a forced change on
 * first sign-in. They sign in on /staff with their username.
 */
async function createUsernameStaff(
  db: Db,
  ownerId: string,
  data: { staffCode: string; displayName: string; role: StaffRole; username?: string },
): Promise<{ ok: true; invited: false; userId: string; tempPassword: string }> {
  const username = normalizeStaffUsername(data.username);
  const problem = staffUsernameProblem(username);
  if (problem) throw new Error(problem === "reserved" ? "usernameReserved" : "username");
  const taken = await db.from("staff_profiles").select("user_id").eq("username", username).limit(1);
  if (taken.error) fail(taken.error);
  if ((taken.data ?? []).length) throw new Error("usernameTaken");
  const tempPassword = generateTempPassword();
  const created = await db.auth.admin.createUser({
    email: internalStaffAlias(),
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: data.displayName, staff_username: username },
  });
  const userId = created.data?.user?.id as string | undefined;
  if (created.error || !userId) throw new Error("failed");
  const now = new Date().toISOString();
  const ins = await db.from("staff_profiles").insert({
    user_id: userId,
    staff_code: data.staffCode,
    display_name: data.displayName,
    role: data.role,
    username,
    must_change_password: true,
    is_active: true,
    created_by: ownerId,
    created_at: now,
    updated_at: now,
  });
  if (ins.error) {
    // Don't leave an orphan account behind.
    await db.auth.admin.deleteUser(userId).catch(() => {});
    if (ins.error.code === "23505") throw new Error("taken");
    fail(ins.error);
  }
  await setRole(db, userId, data.role);
  await writeAudit(db, ownerId, "staff.create", "staff", userId, staffCreateAuditDetails({ username, staffCode: data.staffCode, role: data.role, method: "username" }));
  return { ok: true, invited: false, userId, tempPassword };
}

/** A new one-time password for a username account (shown once to the owner; changed at next sign-in). */
export const resetStaffPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true; tempPassword: string }> => {
    const { db, actor } = await requireOwner(context.userId, "staff.manage");
    const m = await memberFor(db, data.userId);
    if (!canManageMember(actor, { userId: data.userId, role: m.role, isOwner: m.isOwner })) throw new Error("forbidden");
    const { data: u } = await db.auth.admin.getUserById(data.userId);
    // Only accounts behind an internal address: people with their own email reset it themselves.
    if (!isInternalStaffAlias(u?.user?.email)) throw new Error("forbidden");
    const tempPassword = generateTempPassword();
    const up = await db.auth.admin.updateUserById(data.userId, { password: tempPassword });
    if (up.error) throw new Error("failed");
    const { error } = await db.from("staff_profiles").update({ must_change_password: true, updated_at: new Date().toISOString() }).eq("user_id", data.userId);
    if (error) fail(error);
    await writeAudit(db, context.userId, "staff.update", "staff", data.userId, { code: m.staff_code, change: "temporary_credential_issued" });
    return { ok: true, tempPassword };
  });

async function memberFor(db: Db, userId: string): Promise<{ role: StaffRole; staff_code: string; is_active: boolean; isOwner: boolean }> {
  const { data, error } = await db.from("staff_profiles").select("role, staff_code, is_active").eq("user_id", userId).maybeSingle();
  if (error) fail(error);
  if (!data) throw new Error("notFound");
  return { ...(data as { role: StaffRole; staff_code: string; is_active: boolean }), isOwner: await isOwnerAccount(db, userId) };
}

/**
 * The kill switch: switches the profile off and removes the person's role rows in one go, then
 * logs it. Their very next server call is refused ("disabled"), whatever their browser shows.
 */
async function disableNow(db: Db, actorId: string, userId: string, m: { role: StaffRole; staff_code: string }, action: "staff_disabled" | "staff.disable" = "staff_disabled") {
  const now = new Date().toISOString();
  const { error } = await db.from("staff_profiles").update({ is_active: false, disabled_at: now, updated_at: now }).eq("user_id", userId);
  if (error) fail(error);
  const r = await db.from("user_roles").delete().eq("user_id", userId).in("role", STAFF_ROLES as unknown as string[]);
  if (r.error) fail(r.error);
  await setSignInBlocked(db, userId, true);
  await writeAudit(db, actorId, action, "staff", userId, { code: m.staff_code, role: m.role, at: now });
}

/**
 * Username accounts exist only for staff work, so switching one off also stops it from signing in
 * at all (and back on when enabled). Accounts with their own email keep their personal sign-in.
 */
async function setSignInBlocked(db: Db, userId: string, blocked: boolean) {
  try {
    const { data } = await db.auth.admin.getUserById(userId);
    if (!isInternalStaffAlias(data?.user?.email)) return;
    await db.auth.admin.updateUserById(userId, { ban_duration: blocked ? "876000h" : "none" });
  } catch {
    /* the profile switch above already removed all access */
  }
}

/** "Disable now": owner for anyone (never the owner account), admins for lower roles only. */
export const emergencyDisableStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db, actor } = await requireOwner(context.userId, "staff.manage");
    if (data.userId === context.userId) throw new Error("self");
    const m = await memberFor(db, data.userId);
    if (!canManageMember(actor, { userId: data.userId, role: m.role, isOwner: m.isOwner })) throw new Error("forbidden");
    await disableNow(db, context.userId, data.userId, m);
    return { ok: true };
  });

/** Turns a staff member back on (restoring the role saved on their profile), or off (= Disable now). */
export const setStaffActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db, actor } = await requireOwner(context.userId, "staff.manage");
    if (data.userId === context.userId) throw new Error("self");
    const m = await memberFor(db, data.userId);
    if (!canManageMember(actor, { userId: data.userId, role: m.role, isOwner: m.isOwner })) throw new Error("forbidden");
    if (!data.active) {
      await disableNow(db, context.userId, data.userId, m, "staff.disable");
      return { ok: true };
    }
    const { error } = await db.from("staff_profiles").update({ is_active: true, disabled_at: null, updated_at: new Date().toISOString() }).eq("user_id", data.userId);
    if (error) fail(error);
    await setRole(db, data.userId, m.role);
    await setSignInBlocked(db, data.userId, false);
    await writeAudit(db, context.userId, "staff.enable", "staff", data.userId, { code: m.staff_code, role: m.role });
    return { ok: true };
  });

/** Removes every staff role and the staff profile. The person's own account stays as it is. */
export const revokeStaffMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db, actor } = await requireOwner(context.userId, "staff.manage");
    if (data.userId === context.userId) throw new Error("self");
    const m = await memberFor(db, data.userId);
    if (!canManageMember(actor, { userId: data.userId, role: m.role, isOwner: m.isOwner })) throw new Error("forbidden");
    const r = await db.from("user_roles").delete().eq("user_id", data.userId).in("role", STAFF_ROLES as unknown as string[]);
    if (r.error) fail(r.error);
    const p = await db.from("staff_profiles").delete().eq("user_id", data.userId);
    if (p.error) fail(p.error);
    await setSignInBlocked(db, data.userId, true);
    await writeAudit(db, context.userId, "staff.revoke", "staff", data.userId, { code: m.staff_code, role: m.role });
    return { ok: true };
  });

// ---------- Owner / admins: audit log ----------

export type AuditRow = { id: string; who: string; action: AuditAction | string; targetType: string; targetId: string | null; /** The sanitized details as compact JSON. */ details: string; at: string };

export const listAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ action: z.enum(AUDIT_ACTIONS).nullable().optional(), before: z.string().datetime().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }): Promise<AuditRow[]> => {
    const { db } = await requirePermission(context.userId, "audit.view");
    let q = db.from("staff_audit_logs").select("id, staff_user_id, action, target_type, target_id, details, created_at").order("created_at", { ascending: false }).limit(100);
    if (data.action) q = q.eq("action", data.action);
    if (data.before) q = q.lt("created_at", data.before);
    const { data: rows, error } = await q;
    if (error) fail(error);
    const list = (rows ?? []) as { id: string; staff_user_id: string; action: string; target_type: string; target_id: string | null; details: Record<string, unknown> | null; created_at: string }[];
    const ids = [...new Set(list.map((r) => r.staff_user_id))];
    const names = new Map<string, string>();
    if (ids.length) {
      const { data: staff } = await db.from("staff_profiles").select("user_id, staff_code").in("user_id", ids);
      for (const s of (staff ?? []) as { user_id: string; staff_code: string }[]) names.set(s.user_id, s.staff_code);
    }
    return list.map((r) => ({
      id: r.id,
      who: names.get(r.staff_user_id) ?? (r.staff_user_id === context.userId ? "you" : r.staff_user_id.slice(0, 8)),
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      details: JSON.stringify(r.details ?? {}).slice(0, 2000),
      at: r.created_at,
    }));
  });

// ---------- Owner: last 7 days ----------

export type WeeklySummary =
  | { ready: false }
  | {
      ready: true;
      since: string;
      ticketsOpened: number;
      ticketsResolved: number;
      reportsHandled: number | null;
      reportsOpen: number | null;
      overdueNow: number;
      investigations: number;
    };

/** Counts for the owner's drawer. Owner only (not admins, not staff): nothing leaks to others. */
export const ownerWeeklySummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WeeklySummary> => {
    const { db } = await requireOwner(context.userId, "summary.view");
    const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const overdueCutoff = new Date(Date.now() - 24 * 3_600_000).toISOString();
    const head = { count: "exact" as const, head: true };
    const [opened, resolved, overdue, investigations, handled, open] = await Promise.all([
      db.from("support_tickets").select("id", head).gte("created_at", since),
      db.from("support_tickets").select("id", head).in("status", ["resolved", "closed"]).gte("updated_at", since),
      db.from("support_tickets").select("id", head).eq("status", "open").lte("updated_at", overdueCutoff),
      db.from("staff_audit_logs").select("id", head).eq("action", "user.investigate").gte("created_at", since),
      db.from("staff_audit_logs").select("id", head).eq("action", "report.status").in("details->>to", ["resolved", "dismissed"]).gte("created_at", since),
      db.from("content_reports").select("id", head).in("status", ["open", "reviewing"]),
    ]);
    for (const r of [opened, resolved, overdue, investigations]) {
      if (r.error) {
        if (schemaMissing(r.error)) return { ready: false };
        fail(r.error);
      }
    }
    return {
      ready: true,
      since,
      ticketsOpened: opened.count ?? 0,
      ticketsResolved: resolved.count ?? 0,
      reportsHandled: handled.error ? null : (handled.count ?? 0),
      reportsOpen: open.error ? null : (open.count ?? 0),
      overdueNow: overdue.count ?? 0,
      investigations: investigations.count ?? 0,
    };
  });
