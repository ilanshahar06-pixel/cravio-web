// Billing staff tools (also admins and the owner): read-only plan lookup and capped compensation
// credits. Nothing here shows card numbers, Stripe ids or keys, changes Stripe settings, deletes
// accounts or reads prompts. Every lookup and grant is written to the staff audit log.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { isEmail, isTicketCode } from "@/lib/support/tickets";
import { requireOwner, requirePermission, writeAudit, type Db } from "./actor.server";
import { DEFAULT_DAILY_CAP, MAX_DAILY_CAP, MAX_GRANT, REASON_MAX, canSetCap, checkGrant, remainingCap } from "./billing-rules";
import { can, isStaffRole, ticketScope, type StaffRole } from "./permissions";

const missingFn = (e: { message?: string; code?: string } | null | undefined) =>
  !!e && (schemaMissing(e) || e.code === "PGRST202" || /could not find the function|function .* does not exist/i.test(e.message ?? ""));

const dayStart = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
};

/** A staff member's cap and what they granted today (UTC). `ready: false` before the migration. */
async function capStatus(db: Db, staffUserId: string): Promise<{ ready: boolean; cap: number; usedToday: number; remaining: number }> {
  const [cap, used] = await Promise.all([
    db.from("billing_compensation_caps").select("daily_cap").eq("staff_user_id", staffUserId).maybeSingle(),
    db.from("billing_compensation_grants").select("amount").eq("staff_user_id", staffUserId).gte("created_at", dayStart()).limit(1000),
  ]);
  if (cap.error || used.error) return { ready: false, cap: 0, usedToday: 0, remaining: 0 };
  const c = Number((cap.data as { daily_cap?: number } | null)?.daily_cap ?? DEFAULT_DAILY_CAP);
  const u = ((used.data ?? []) as { amount: number }[]).reduce((n, r) => n + r.amount, 0);
  return { ready: true, cap: c, usedToday: u, remaining: remainingCap(c, u) };
}

export type BillingLookup =
  | { found: false }
  | {
      found: true;
      userId: string;
      email: string | null;
      plan: string;
      interval: "month" | "year" | null;
      proUntil: string | null;
      planSince: string | null;
      subscription: { status: string; cancelAtPeriodEnd: boolean; renewsAt: string | null } | null;
      hasSubscription: boolean;
      credits: { bonus: number; usedToday: number; usedWeek: number; usedMonth: number };
      grants: { amount: number; reason: string; ticketCode: string | null; at: string }[];
    };

/** Finds a person by their email or a ticket code and shows their plan. Read-only, and logged. */
export const billingLookup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ query: z.string().trim().min(3).max(254) }).parse(d))
  .handler(async ({ data, context }): Promise<BillingLookup & { cap: Awaited<ReturnType<typeof capStatus>> | null }> => {
    const { db, actor } = await requirePermission(context.userId, "billing.lookup");
    const q = data.query.trim();
    let userId: string | null = null;
    let by: "email" | "ticket";
    if (isTicketCode(q.toUpperCase())) {
      by = "ticket";
      const { data: t, error } = await db.from("support_tickets").select("user_id, category").eq("ticket_code", q.toUpperCase()).maybeSingle();
      if (error) throw new Error(schemaMissing(error) ? "migration" : "failed");
      // Billing staff look up billing tickets only.
      if (t && (ticketScope(actor) === "all" || t.category === "billing")) userId = t.user_id ?? null;
    } else if (isEmail(q.toLowerCase())) {
      by = "email";
      const found = await db.rpc("staff_find_user_by_email", { p_email: q.toLowerCase() });
      if (found.error) throw new Error(missingFn(found.error) ? "migration" : "failed");
      userId = (found.data as string | null) ?? null;
    } else {
      throw new Error("query");
    }
    await writeAudit(db, context.userId, "billing.lookup", "user", userId, { by, found: !!userId });
    const cap = can(actor, "billing.grant") && !actor.isOwner ? await capStatus(db, context.userId) : null;
    if (!userId) return { found: false, cap };

    const [u, row, grants] = await Promise.all([
      db.auth.admin.getUserById(userId).catch(() => ({ data: { user: null } })),
      db.from("user_credits").select("plan, billing_interval, pro_until, plan_since, bonus_credits, used_today, week_used, month_used, stripe_subscription_id").eq("user_id", userId).maybeSingle(),
      db.from("billing_compensation_grants").select("amount, reason, ticket_code, created_at").eq("target_user_id", userId).order("created_at", { ascending: false }).limit(20),
    ]);
    let r = row;
    if (r.error) r = await db.from("user_credits").select("plan, pro_until, used_today").eq("user_id", userId).maybeSingle();
    const c = (r.data ?? {}) as { plan?: string; billing_interval?: string | null; pro_until?: string | null; plan_since?: string | null; bonus_credits?: number; used_today?: number; week_used?: number; month_used?: number; stripe_subscription_id?: string | null };

    // Subscription state straight from Stripe, reduced to three safe fields.
    let subscription: { status: string; cancelAtPeriodEnd: boolean; renewsAt: string | null } | null = null;
    if (c.stripe_subscription_id) {
      try {
        const s = await import("@/lib/payments/stripe.server");
        if (s.stripeEnv()) {
          const sub = await s.stripeApi<{ status?: string; cancel_at_period_end?: boolean; current_period_end?: number }>(`subscriptions/${encodeURIComponent(c.stripe_subscription_id)}`, null, "GET");
          subscription = {
            status: typeof sub.status === "string" ? sub.status.slice(0, 30) : "unknown",
            cancelAtPeriodEnd: !!sub.cancel_at_period_end,
            renewsAt: typeof sub.current_period_end === "number" ? new Date(sub.current_period_end * 1000).toISOString() : null,
          };
        }
      } catch {
        subscription = null;
      }
    }
    return {
      found: true,
      userId,
      email: u?.data?.user?.email ?? null,
      plan: c.plan ?? "free",
      interval: c.billing_interval === "year" ? "year" : c.billing_interval === "month" ? "month" : null,
      proUntil: c.pro_until ?? null,
      planSince: c.plan_since ?? null,
      subscription,
      hasSubscription: !!c.stripe_subscription_id,
      credits: { bonus: c.bonus_credits ?? 0, usedToday: c.used_today ?? 0, usedWeek: c.week_used ?? 0, usedMonth: c.month_used ?? 0 },
      grants: grants.error ? [] : ((grants.data ?? []) as { amount: number; reason: string; ticket_code: string | null; created_at: string }[]).map((g) => ({ amount: g.amount, reason: g.reason, ticketCode: g.ticket_code, at: g.created_at })),
      cap,
    };
  });

/**
 * Grants compensation (bonus) credits with a reason. The daily cap is checked here and again,
 * atomically, by the database function; the owner is the only one without a cap.
 */
export const grantCompensationCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        amount: z.number().int().min(1).max(MAX_GRANT),
        reason: z.string().max(REASON_MAX * 2),
        ticketCode: z.string().max(20).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; remaining: number | null }> => {
    const { db, actor } = await requirePermission(context.userId, "billing.grant");
    const cap = actor.isOwner ? { ready: true, cap: MAX_DAILY_CAP, usedToday: 0, remaining: MAX_DAILY_CAP } : await capStatus(db, context.userId);
    if (!cap.ready) throw new Error("migration");
    const reason = data.reason.replace(/\s+/g, " ").trim();
    const check = checkGrant({ actor, targetUserId: data.userId, amount: data.amount, reason, usedToday: cap.usedToday, cap: cap.cap });
    if (check !== "ok") throw new Error(check);
    const { data: target } = await db.auth.admin.getUserById(data.userId).catch(() => ({ data: { user: null } }));
    if (!target?.user) throw new Error("notFound");
    // Make sure the person has a credits row to add to (created the same way as on first use).
    try {
      const { creditState } = await import("@/lib/credits.server");
      await creditState(data.userId);
    } catch {
      throw new Error("failed");
    }
    const ticket = data.ticketCode && isTicketCode(data.ticketCode.toUpperCase()) ? data.ticketCode.toUpperCase() : null;
    const { data: left, error } = await db.rpc("grant_compensation_credits", {
      p_staff: context.userId,
      p_target: data.userId,
      p_amount: data.amount,
      p_reason: reason,
      p_ticket: ticket,
      p_capped: !actor.isOwner,
    });
    if (error) {
      if (missingFn(error)) throw new Error("migration");
      if (/cap_exceeded/.test(error.message ?? "")) throw new Error("cap");
      if (/invalid_grant/.test(error.message ?? "")) throw new Error("amount");
      throw new Error("failed");
    }
    const remaining = typeof left === "number" ? left : null;
    await writeAudit(db, context.userId, "billing.grant", "user", data.userId, { amount: data.amount, targetUserId: data.userId, reason, ticket, remainingCap: remaining });
    return { ok: true, remaining };
  });

// ---------- Owner: daily caps ----------

export type CapRow = { userId: string; staffCode: string; displayName: string; role: StaffRole; active: boolean; cap: number; usedToday: number };

/** Billing staff and admins with their daily cap and today's total. Owner only. */
export const listCompensationCaps = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ready: boolean; rows: CapRow[] }> => {
    const { db } = await requireOwner(context.userId, "billing.caps");
    const { data: staff, error } = await db.from("staff_profiles").select("user_id, staff_code, display_name, role, is_active").in("role", ["billing", "admin"]).limit(200);
    if (error) {
      if (schemaMissing(error)) return { ready: false, rows: [] };
      throw new Error("failed");
    }
    const list = ((staff ?? []) as { user_id: string; staff_code: string; display_name: string; role: string; is_active: boolean }[]).filter((s) => isStaffRole(s.role));
    const caps = await Promise.all(list.map((s) => capStatus(db, s.user_id)));
    if (caps.some((c) => !c.ready)) return { ready: false, rows: [] };
    return {
      ready: true,
      rows: list.map((s, i) => ({ userId: s.user_id, staffCode: s.staff_code, displayName: s.display_name, role: s.role as StaffRole, active: s.is_active, cap: caps[i]!.cap, usedToday: caps[i]!.usedToday })),
    };
  });

export const setCompensationCap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ staffUserId: z.string().uuid(), cap: z.number().int().min(0).max(MAX_DAILY_CAP) }).parse(d))
  .handler(async ({ data, context }) => {
    const { db, actor } = await requireOwner(context.userId, "billing.caps");
    if (!canSetCap(actor, data.staffUserId)) throw new Error("forbidden");
    const { data: before } = await db.from("billing_compensation_caps").select("daily_cap").eq("staff_user_id", data.staffUserId).maybeSingle();
    const { error } = await db
      .from("billing_compensation_caps")
      .upsert({ staff_user_id: data.staffUserId, daily_cap: data.cap, updated_by: context.userId, updated_at: new Date().toISOString() }, { onConflict: "staff_user_id" });
    if (error) throw new Error(schemaMissing(error) ? "migration" : "failed");
    await writeAudit(db, context.userId, "billing.cap", "staff", data.staffUserId, { from: (before as { daily_cap?: number } | null)?.daily_cap ?? DEFAULT_DAILY_CAP, to: data.cap });
    return { ok: true };
  });
