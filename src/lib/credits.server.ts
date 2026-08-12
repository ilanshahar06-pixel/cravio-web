export const DAILY_FREE_CREDITS = 4;

export type CreditState = {
  isPro: boolean;
  plan: string;
  proUntil: string | null;
  used: number;
  limit: number;
  remaining: number;
  /** -1 means unlimited (pro). */
  /** ISO timestamp of the next daily reset (midnight Asia/Jerusalem). */
  resetsAt: string;
};

function jerusalemDay(): string {
  // en-CA gives YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

function nextResetIso(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const secsSinceMidnight = get("hour") * 3600 + get("minute") * 60 + get("second");
  return new Date(now.getTime() + (86400 - secsSinceMidnight) * 1000).toISOString();
}

/**
 * Reads (and optionally consumes) one daily credit for a user.
 * Pro subscribers are unlimited. Throws when a free user is out of credits.
 */
export async function creditState(userId: string, consume: boolean): Promise<CreditState> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const today = jerusalemDay();

  const { data: existing } = await supabaseAdmin
    .from("user_credits")
    .select("used_today, last_reset_day, plan, pro_until")
    .eq("user_id", userId)
    .maybeSingle();

  let row = existing;
  if (!row) {
    const { data: created, error } = await supabaseAdmin
      .from("user_credits")
      .insert({ user_id: userId, used_today: 0, last_reset_day: today })
      .select("used_today, last_reset_day, plan, pro_until")
      .single();
    if (error) throw new Error(error.message);
    row = created;
  }

  const isPro =
    row!.plan === "pro" && (!row!.pro_until || new Date(row!.pro_until) > new Date());

  let used = row!.last_reset_day === today ? row!.used_today : 0;

  if (!isPro && used >= DAILY_FREE_CREDITS) {
    throw new Error(
      `נגמרו הקרדיטים היומיים (${DAILY_FREE_CREDITS} ליום). הם מתאפסים בחצות — או שדרג ל-Cravio פרו לשימוש ללא הגבלה.`,
    );
  }

  if (consume) {
    used = used + 1;
    await supabaseAdmin
      .from("user_credits")
      .update({ used_today: used, last_reset_day: today })
      .eq("user_id", userId);
  } else if (row!.last_reset_day !== today) {
    await supabaseAdmin
      .from("user_credits")
      .update({ used_today: 0, last_reset_day: today })
      .eq("user_id", userId);
  }

  return {
    isPro,
    plan: row!.plan,
    proUntil: row!.pro_until,
    used: isPro ? 0 : used,
    limit: DAILY_FREE_CREDITS,
    remaining: isPro ? -1 : Math.max(0, DAILY_FREE_CREDITS - used),
    resetsAt: nextResetIso(),
  };
}

/** Gives back one consumed daily credit (used when a request fails outright). */
export async function refundCredit(userId: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const today = jerusalemDay();
  const { data: row } = await supabaseAdmin
    .from("user_credits")
    .select("used_today, last_reset_day")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row || row.last_reset_day !== today) return;
  await supabaseAdmin
    .from("user_credits")
    .update({ used_today: Math.max(0, row.used_today - 1) })
    .eq("user_id", userId);
}
