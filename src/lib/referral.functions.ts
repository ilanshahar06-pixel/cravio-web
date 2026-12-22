import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { REFERRAL_DAILY_CAP, REFERRAL_FRIEND_CREDITS, REFERRAL_NEW_ACCOUNT_DAYS, makeReferralCode, normalizeReferralCode } from "./referral";

const missing = (e: unknown) => /referral|user_alerts|does not exist|schema cache/i.test(String((e as { message?: string } | null)?.message ?? ""));

async function db() {
  const { referralDb } = await import("./referral.server");
  return referralDb();
}

/** The person's code (made on first use) and how their invites are going; null before the update. */
export const getMyReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const d = await db();
    const read = () => d.from("creator_profiles").select("referral_code, referral_count, referral_pro_days, referral_credits").eq("user_id", context.userId).maybeSingle();
    let { data: prof, error } = await read();
    if (error) {
      if (missing(error)) return null;
      throw new Error(error.message);
    }
    if (!prof) {
      // A profile is needed to hold the code; the name can be changed later in settings.
      const { data: u } = await d.auth.admin.getUserById(context.userId);
      const meta = (u?.user?.user_metadata ?? {}) as Record<string, unknown>;
      const name = String(meta.full_name ?? meta.name ?? "").trim().slice(0, 40) || "Cravio Creator";
      await d.from("creator_profiles").insert({ user_id: context.userId, display_name: name });
      ({ data: prof } = await read());
    }
    let code = prof?.referral_code as string | null;
    for (let i = 0; !code && i < 5; i++) {
      const next = makeReferralCode(() => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32);
      const { error: e2 } = await d.from("creator_profiles").update({ referral_code: next }).eq("user_id", context.userId).is("referral_code", null);
      if (!e2) code = ((await read()).data?.referral_code as string | null) ?? null;
    }
    if (!code) throw new Error("referral_code");
    const { count: pending } = await d.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", context.userId).eq("status", "pending");
    return {
      code,
      count: (prof?.referral_count as number) ?? 0,
      proDays: (prof?.referral_pro_days as number) ?? 0,
      credits: (prof?.referral_credits as number) ?? 0,
      pending: pending ?? 0,
    };
  });

/** The inviter's public name for a code, for the sign-up banner. */
export const getReferralInviter = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ code: z.string().max(20) }).parse(d))
  .handler(async ({ data }) => {
    const code = normalizeReferralCode(data.code);
    if (!code) return null;
    const { data: prof, error } = await (await db()).from("creator_profiles").select("display_name").eq("referral_code", code).maybeSingle();
    return error || !prof ? null : { name: prof.display_name as string };
  });

export type ClaimResult =
  | { ok: true; credits: number }
  | { ok: false; reason: "invalid" | "self" | "old_account" | "already" | "device" | "cap" | "not_ready" };

/**
 * Counts a new account as invited: one invite per account, never your own code, only new accounts,
 * and never twice from the same device or network address. The friend gets 10 credits and a
 * Mystery Box with a guaranteed prize at once; the inviter's reward waits for the first creation.
 */
export const claimReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().max(20), deviceId: z.string().min(8).max(100) }).parse(d))
  .handler(async ({ data, context }): Promise<ClaimResult> => {
    const code = normalizeReferralCode(data.code);
    if (!code) return { ok: false, reason: "invalid" };
    const d = await db();
    const { sha256, settleReferral } = await import("./referral.server");
    const { data: inviter, error } = await d.from("creator_profiles").select("user_id").eq("referral_code", code).maybeSingle();
    if (error) return { ok: false, reason: missing(error) ? "not_ready" : "invalid" };
    if (!inviter) return { ok: false, reason: "invalid" };
    if (inviter.user_id === context.userId) return { ok: false, reason: "self" };

    const { data: u } = await d.auth.admin.getUserById(context.userId);
    const user = u?.user;
    if (!user || Date.now() - new Date(user.created_at).getTime() > REFERRAL_NEW_ACCOUNT_DAYS * 86_400_000) return { ok: false, reason: "old_account" };
    const { data: already } = await d.from("referrals").select("referred_id").eq("referred_id", context.userId).maybeSingle();
    if (already) return { ok: false, reason: "already" };

    let ip = "";
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const h = getRequest().headers;
      ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    } catch {
      /* not in a request */
    }
    const deviceHash = (await sha256(`cravio-ref-device:${data.deviceId}`)).slice(0, 40);
    const ipHash = ip ? (await sha256(`cravio-ref-ip:${ip}`)).slice(0, 40) : null;
    const { count: sameDevice } = await d.from("referrals").select("referred_id", { count: "exact", head: true }).eq("device_hash", deviceHash);
    if (sameDevice) return { ok: false, reason: "device" };
    if (ipHash) {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { count: sameIp } = await d.from("referrals").select("referred_id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
      if (sameIp) return { ok: false, reason: "device" };
    }
    const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
    const { count: today } = await d.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", inviter.user_id).gte("created_at", dayAgo);
    if ((today ?? 0) >= REFERRAL_DAILY_CAP) return { ok: false, reason: "cap" };

    // The primary key on referred_id makes a second claim fail even if two arrive together.
    const { error: insErr } = await d.from("referrals").insert({ referred_id: context.userId, referrer_id: inviter.user_id, code, device_hash: deviceHash, ip_hash: ipHash });
    if (insErr) return { ok: false, reason: missing(insErr) ? "not_ready" : "already" };

    await d.from("creator_profiles").update({ referred_by: inviter.user_id }).eq("user_id", context.userId);
    const { grantCredits } = await import("./credits.server");
    await grantCredits(context.userId, REFERRAL_FRIEND_CREDITS);
    // The Welcome Mystery Box always has a real prize for invited friends.
    const meta = (user.app_metadata ?? {}) as Record<string, unknown>;
    await d.auth.admin.updateUserById(context.userId, { app_metadata: { ...meta, cravio_referral_box: true } });
    await settleReferral(context.userId).catch(() => false);
    return { ok: true, credits: REFERRAL_FRIEND_CREDITS };
  });

/** Settles a pending invite once the friend has a creation (also called after each new creation). */
export const settleMyReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { settleReferral } = await import("./referral.server");
    return { settled: await settleReferral(context.userId).catch(() => false) };
  });

/** Unread account alerts (a friend joined through you), newest first; [] before the update. */
export const listMyAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await (await db())
      .from("user_alerts")
      .select("id, kind, data, read_at, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(20);
    return error ? [] : ((data ?? []) as { id: string; kind: string; data: { days?: number; credits?: number }; read_at: string | null; created_at: string }[]);
  });

export const markMyAlertsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await (await db()).from("user_alerts").update({ read_at: new Date().toISOString() }).eq("user_id", context.userId).is("read_at", null);
    return { ok: true };
  });
