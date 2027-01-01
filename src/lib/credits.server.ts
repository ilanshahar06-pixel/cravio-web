// Credits on the server: the daily free credits, the plans' weekly and monthly credits, and what
// happens when they run out (wait for the reset or pay as you go). The rules themselves live in
// credit-plans.ts, where they are tested; this file reads and writes the user_credits row.
import {
  FREE_DAILY_CREDITS,
  PAYG_LIVE,
  creditsErrorMessage,
  decideCharge,
  exhaustedKey,
  exhaustedPeriod,
  nextResets,
  periodKeys,
  planById,
  tierOf,
  type ChargeBucket,
  type DepletedChoice,
  type PlanId,
  type Usage,
} from "./credit-plans";

/** The old name of the daily free credits, kept for callers that still read it. */
export const DAILY_FREE_CREDITS = FREE_DAILY_CREDITS;

type Meter = { used: number; limit: number; resetsAt: string };

export type CreditState = {
  /** On any paid plan. */
  isPro: boolean;
  /** "free" or the plan's id. */
  plan: PlanId | "free";
  proUntil: string | null;
  /** The meter that limits the person now: today's free credits, or the plan's month. */
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
  day: Meter;
  week: Meter | null;
  month: Meter | null;
  overage: DepletedChoice | null;
  /** Credits used past the plan this month, with pay-as-you-go on. */
  overageUsed: number;
  /** The plan period whose credits are used up, if any. */
  exhausted: "week" | "month" | null;
  /** Extra credits (Mystery Box, gifts) that never expire; spent before the meters. */
  bonus: number;
};

/** Bonus credits, or null while the database lacks the bonus_credits column. */
export async function readBonus(userId: string): Promise<number | null> {
  const db = await admin();
  const { data, error } = await db.from("user_credits").select("bonus_credits").eq("user_id", userId).maybeSingle();
  if (error) return null;
  return Math.max(0, Number((data as { bonus_credits?: number } | null)?.bonus_credits ?? 0));
}

/**
 * Adds credits. They go to bonus_credits when the column exists; before that, they are taken off
 * the current meter (today's for free, the month's for a plan), so they can be used right away.
 */
export async function grantCredits(userId: string, amount: number): Promise<"bonus" | "meter"> {
  const db = await admin();
  const bonus = await readBonus(userId);
  if (bonus !== null) {
    const { error } = await db.from("user_credits").update({ bonus_credits: bonus + amount } as never).eq("user_id", userId);
    if (!error) return "bonus";
  }
  const { row, upgraded } = await loadRow(userId);
  const u = usageOf(row);
  if (u.tier !== "free" && upgraded) {
    await db.from("user_credits").update(planUpdate({ month_used: u.monthUsed - amount, month_key: u.keys.month })).eq("user_id", userId);
  } else {
    await db.from("user_credits").update({ used_today: u.dayUsed - amount, last_reset_day: u.keys.day }).eq("user_id", userId);
  }
  return "meter";
}

type Row = {
  used_today: number;
  last_reset_day: string;
  plan: string;
  pro_until: string | null;
  week_used?: number;
  week_key?: string | null;
  month_used?: number;
  month_key?: string | null;
  overage?: string | null;
  overage_key?: string | null;
  overage_used?: number;
};

type CreditUpdate = import("@/integrations/supabase/types").Database["public"]["Tables"]["user_credits"]["Update"];

/** Optional plan columns are checked at runtime while generated types track the live schema. */
function planUpdate(patch: CreditUpdate & Partial<Row & { plan_since: string }>): CreditUpdate {
  return patch;
}

const OLD_COLS = "used_today, last_reset_day, plan, pro_until";
const NEW_COLS = `${OLD_COLS}, week_used, week_key, month_used, month_key, overage, overage_key, overage_used`;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** A missing column: the credit plans update hasn't been run on the database yet. */
const missingColumn = (e: { message?: string; code?: string } | null) =>
  !!e && (e.code === "42703" || /column .* does not exist/i.test(e.message ?? ""));

/**
 * The person's row (made on first use). `upgraded` is false while the database still lacks the
 * plan columns; then plans can't be chosen and the old rules apply (the old Pro is unlimited).
 */
async function loadRow(userId: string): Promise<{ row: Row; upgraded: boolean }> {
  const db = await admin();
  let upgraded = true;
  let res = await db.from("user_credits").select(NEW_COLS).eq("user_id", userId).maybeSingle();
  if (missingColumn(res.error)) {
    upgraded = false;
    res = await db.from("user_credits").select(OLD_COLS).eq("user_id", userId).maybeSingle();
  }
  if (res.error) throw new Error(res.error.message);
  if (res.data) return { row: res.data as unknown as Row, upgraded };
  const created = await db
    .from("user_credits")
    .insert({ user_id: userId, used_today: 0, last_reset_day: periodKeys().day })
    .select(upgraded ? NEW_COLS : OLD_COLS)
    .single();
  if (created.error) throw new Error(created.error.message);
  return { row: created.data as unknown as Row, upgraded };
}

/** Usage now, with the counts of ended periods back at zero. */
function usageOf(row: Row, now = new Date()): Usage {
  const keys = periodKeys(now);
  const overage = row.overage === "wait" || row.overage === "payg" ? row.overage : null;
  return {
    tier: tierOf(row.plan, row.pro_until, now),
    dayUsed: row.last_reset_day === keys.day ? row.used_today : 0,
    weekUsed: row.week_key === keys.week ? (row.week_used ?? 0) : 0,
    monthUsed: row.month_key === keys.month ? (row.month_used ?? 0) : 0,
    overage,
    overageKey: row.overage_key ?? null,
    keys,
  };
}

function stateOf(row: Row, upgraded: boolean, now = new Date()): Omit<CreditState, "bonus"> {
  const u = usageOf(row, now);
  const resets = nextResets(now);
  const day: Meter = { used: u.dayUsed, limit: FREE_DAILY_CREDITS, resetsAt: resets.day };
  const paid = u.tier !== "free";
  const plan = paid ? planById(u.tier as PlanId) : null;
  // Before the database update a paid plan has no counters: it is unlimited, as the old Pro was.
  const month: Meter | null =
    plan && upgraded ? { used: u.monthUsed, limit: plan.monthly, resetsAt: resets.month } : null;
  const week: Meter | null =
    plan && upgraded && plan.weekly !== null
      ? { used: u.weekUsed, limit: plan.weekly, resetsAt: resets.week }
      : null;
  const main = paid ? month : day;
  return {
    isPro: paid,
    plan: u.tier,
    proUntil: row.pro_until,
    used: main?.used ?? 0,
    limit: main?.limit ?? 0,
    remaining: main ? Math.max(0, main.limit - main.used) : -1,
    resetsAt: main?.resetsAt ?? resets.day,
    day,
    week,
    month,
    overage: u.overage,
    overageUsed: row.month_key === u.keys.month ? (row.overage_used ?? 0) : 0,
    exhausted: upgraded ? exhaustedPeriod(u) : null,
  };
}

/** The person's credits and plan, without using any. */
export async function creditState(userId: string): Promise<CreditState> {
  const { row, upgraded } = await loadRow(userId);
  const bonus = (await readBonus(userId)) ?? 0;
  return { ...stateOf(row, upgraded), bonus };
}

const CHARGE_ATTEMPTS = 4;

/** The counters a charge must still find unchanged for its write to land. */
export function casGuard(row: Partial<Row>, upgraded: boolean): Record<string, string | number | null> {
  const base = { used_today: row.used_today ?? null, last_reset_day: row.last_reset_day ?? null };
  if (!upgraded) return base;
  return {
    ...base,
    week_used: row.week_used ?? null,
    week_key: row.week_key ?? null,
    month_used: row.month_used ?? null,
    month_key: row.month_key ?? null,
    overage_used: row.overage_used ?? null,
  };
}

/** What a charge took, so it can be given back if the request fails. */
export type ChargeReceipt = { bucket: ChargeBucket; cost: number; key: string } | null;

/**
 * Takes `cost` credits for a request, from the credits `decideCharge` picks. Throws a tagged
 * error (see creditsErrorMessage) when the request can't go on, so the app can offer a choice.
 */
export async function chargeCredits(userId: string, cost: number): Promise<ChargeReceipt> {
  if (cost > 0) {
    const bonus = await readBonus(userId);
    if (bonus !== null && bonus >= cost) {
      const db = await admin();
      // Only if nobody spent it meanwhile (same value as read).
      const { data } = await db
        .from("user_credits")
        .update({ bonus_credits: bonus - cost } as never)
        .eq("user_id", userId)
        .eq("bonus_credits" as never, bonus as never)
        .select("user_id");
      if (data && data.length) return { bucket: "bonus", cost, key: "bonus" };
    }
  }
  // Compare-and-swap: the write only lands if the counters still hold what was just read, so two
  // requests at the same moment can't both spend the same credits. On a clash, read again.
  for (let attempt = 0; attempt < CHARGE_ATTEMPTS; attempt++) {
    const { row, upgraded } = await loadRow(userId);
    const u = usageOf(row);
    const db = await admin();
    let next: Record<string, unknown>;
    let receipt: ChargeReceipt;
    if (!upgraded) {
      // Old rules until the database is updated: paid plans are unlimited, free uses the daily credits.
      if (u.tier !== "free") return null;
      const r = decideCharge(u, cost);
      if (!r.ok) throw new Error(creditsErrorMessage(r.reason));
      next = { used_today: u.dayUsed + cost, last_reset_day: u.keys.day };
      receipt = { bucket: "free", cost, key: u.keys.day };
    } else {
      const r = decideCharge(u, cost);
      if (!r.ok) throw new Error(creditsErrorMessage(r.reason));
      // Every write also moves the period keys on, so old counts never come back.
      const base = {
        week_key: u.keys.week,
        week_used: u.weekUsed,
        month_key: u.keys.month,
        month_used: u.monthUsed,
        overage_used: row.month_key === u.keys.month ? (row.overage_used ?? 0) : 0,
        last_reset_day: u.keys.day,
        used_today: u.dayUsed,
      };
      if (r.bucket === "free") base.used_today += cost;
      else if (r.bucket === "plan") {
        base.week_used += cost;
        base.month_used += cost;
      } else base.overage_used += cost;
      next = base;
      receipt = { bucket: r.bucket, cost, key: r.bucket === "free" ? u.keys.day : u.keys.month };
    }
    let q = db.from("user_credits").update(next as never).eq("user_id", userId);
    for (const [col, prev] of Object.entries(casGuard(row, upgraded))) {
      q = prev === null ? q.is(col as never, null) : q.eq(col as never, prev as never);
    }
    const { data, error } = await q.select("user_id");
    if (error) throw new Error(error.message);
    if (data && data.length) return receipt;
  }
  throw new Error("CREDITS_BUSY");
}

/** Gives back what a charge took (when a request fails outright), if its period hasn't ended. */
export async function refundCredits(userId: string, receipt: ChargeReceipt): Promise<void> {
  if (!receipt) return;
  if (receipt.bucket === "bonus") {
    await grantCredits(userId, receipt.cost);
    return;
  }
  const { row, upgraded } = await loadRow(userId);
  const u = usageOf(row);
  const db = await admin();
  if (receipt.bucket === "free") {
    if (receipt.key !== u.keys.day) return;
    await db
      .from("user_credits")
      .update({ used_today: Math.max(0, u.dayUsed - receipt.cost), last_reset_day: u.keys.day })
      .eq("user_id", userId);
    return;
  }
  if (!upgraded || receipt.key !== u.keys.month) return;
  if (receipt.bucket === "plan") {
    await db
      .from("user_credits")
      .update(planUpdate({
        month_used: Math.max(0, u.monthUsed - receipt.cost),
        week_used: Math.max(0, u.weekUsed - receipt.cost),
        month_key: u.keys.month,
        week_key: u.keys.week,
      }))
      .eq("user_id", userId);
  } else {
    await db
      .from("user_credits")
      .update(planUpdate({ overage_used: Math.max(0, (row.overage_used ?? 0) - receipt.cost) }))
      .eq("user_id", userId);
  }
}

/** Puts the person on a plan, or back on the free plan. Payments aren't connected yet. */
export async function choosePlan(userId: string, plan: PlanId | "free"): Promise<CreditState> {
  const { upgraded } = await loadRow(userId);
  if (!upgraded && plan !== "free")
    throw new Error("המסלולים יופעלו אחרי עדכון מסד הנתונים. נסו שוב בקרוב.");
  const db = await admin();
  const { error } = await db
    .from("user_credits")
    .update(planUpdate({
      plan,
      pro_until: null,
      ...(upgraded
        ? { plan_since: new Date().toISOString(), overage: null, overage_key: null }
        : {}),
    }))
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return creditState(userId);
}

/**
 * The choice when a plan's credits run out: "wait" lasts until the used-up period starts again,
 * "payg" stays on until turned off (null).
 */
export async function setOverage(
  userId: string,
  choice: DepletedChoice | null,
): Promise<CreditState> {
  if (choice === "payg" && !PAYG_LIVE) throw new Error("PAYG_UNAVAILABLE");
  const { row, upgraded } = await loadRow(userId);
  if (!upgraded) throw new Error("האפשרות תופעל אחרי עדכון מסד הנתונים.");
  const u = usageOf(row);
  const period = exhaustedPeriod(u) ?? "month";
  const db = await admin();
  const { error } = await db
    .from("user_credits")
    .update(planUpdate({ overage: choice, overage_key: choice === "wait" ? exhaustedKey(u, period) : null }))
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return creditState(userId);
}

export const DAILY_FREE_FIXES = 3;

/** On a paid plan (or the old Pro, while it lasts). Paid plans get unlimited free fixes. */
export function isProActive(
  plan: string | null | undefined,
  proUntil: string | null | undefined,
  now = new Date(),
): boolean {
  return tierOf(plan, proUntil, now) !== "free";
}

/** Free auto-fix quota left today (resets at midnight Jerusalem). */
export async function fixState(
  userId: string,
): Promise<{ used: number; remaining: number; limit: number; unlimited?: boolean }> {
  const db = await admin();
  const today = periodKeys().day;
  const { data: row } = await db
    .from("user_credits")
    .select("fixes_today, fixes_day, plan, pro_until")
    .eq("user_id", userId)
    .maybeSingle();
  const used = row && row.fixes_day === today ? row.fixes_today : 0;
  if (row && isProActive(row.plan, row.pro_until))
    return { used, remaining: 9999, limit: 9999, unlimited: true };
  return { used, remaining: Math.max(0, DAILY_FREE_FIXES - used), limit: DAILY_FREE_FIXES };
}

/** Consumes one free fix. Returns false when today's free fixes are used up. */
export async function consumeFix(userId: string): Promise<boolean> {
  await loadRow(userId); // makes sure the row exists
  const s = await fixState(userId);
  if (s.remaining <= 0) return false;
  if (s.unlimited) return true;
  const db = await admin();
  await db
    .from("user_credits")
    .update({ fixes_today: s.used + 1, fixes_day: periodKeys().day })
    .eq("user_id", userId);
  return true;
}
