// Referral database work on the server. Settles the inviter's reward once the invited friend has
// made a first creation; safe to call any number of times.

import { inviterReward, rewardDaysFor } from "./referral";

// The referral tables come from a later migration, so the generated types do not know them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
export async function referralDb(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Gives the inviter their reward if this friend's referral is pending and they have made a creation. */
export async function settleReferral(referredId: string): Promise<boolean> {
  const db = await referralDb();
  const { data: ref, error } = await db.from("referrals").select("referrer_id, status").eq("referred_id", referredId).maybeSingle();
  if (error || !ref || ref.status !== "pending") return false;
  const { count } = await db.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", referredId);
  if (!count) return false;
  // Claimed first, so two calls at once reward only once.
  const { data: claimed } = await db
    .from("referrals")
    .update({ status: "rewarded", rewarded_at: new Date().toISOString() })
    .eq("referred_id", referredId)
    .eq("status", "pending")
    .select("referrer_id");
  if (!claimed?.length) return false;
  const inviter = ref.referrer_id as string;
  const { count: rewarded } = await db.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", inviter).eq("status", "rewarded");
  const n = rewarded ?? 1;
  const days = rewardDaysFor(n);

  const { creditState, grantCredits } = await import("./credits.server");
  const state = await creditState(inviter);
  const reward = inviterReward({ isPro: state.isPro, plan: state.plan, proUntil: state.proUntil }, days);
  if (reward.kind === "pro") {
    await db.from("user_credits").update({ plan: reward.plan, pro_until: reward.until }).eq("user_id", inviter);
  } else {
    await grantCredits(inviter, reward.credits);
  }
  await db.from("referrals").update({ reward_days: reward.kind === "pro" ? days : 0, reward_credits: reward.kind === "credits" ? reward.credits : 0 }).eq("referred_id", referredId);

  const { data: prof } = await db.from("creator_profiles").select("referral_pro_days, referral_credits").eq("user_id", inviter).maybeSingle();
  await db
    .from("creator_profiles")
    .update({
      referral_count: n,
      referral_pro_days: (prof?.referral_pro_days ?? 0) + (reward.kind === "pro" ? days : 0),
      referral_credits: (prof?.referral_credits ?? 0) + (reward.kind === "credits" ? reward.credits : 0),
    })
    .eq("user_id", inviter);
  await db.from("user_alerts").insert({
    user_id: inviter,
    kind: "referral_joined",
    data: reward.kind === "pro" ? { days } : { credits: reward.credits },
  });
  return true;
}
