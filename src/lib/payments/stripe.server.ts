// Stripe on the server: Checkout, the billing portal and applying webhook events. The keys live
// only in the server's environment (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET).

import { demoPaymentsAllowed, formEncode, priceCents, subscriptionIsLive, type BillingInterval, type PlanChange } from "./stripe";
import type { PlanId } from "@/lib/credit-plans";

export function stripeEnv(): { key: string; webhookSecret: string | null } | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return { key, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null };
}

/** Paid plans open for free only when explicitly allowed outside production (see demoPaymentsAllowed). */
export const paymentsDemo = () => demoPaymentsAllowed(process.env);

export async function stripeApi<T = Record<string, unknown>>(path: string, params: Record<string, unknown> | null, method: "POST" | "GET" | "DELETE" = "POST"): Promise<T> {
  const env = stripeEnv();
  if (!env) throw new Error("STRIPE_NOT_CONFIGURED");
  const body = params ? formEncode(params) : "";
  const url = `https://api.stripe.com/v1/${path}${method === "GET" && body ? `?${body}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${env.key}`, "content-type": "application/x-www-form-urlencoded", "stripe-version": "2024-06-20" },
    ...(method === "POST" ? { body } : {}),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message ?? `Stripe ${res.status}`);
  return json;
}

const PLAN_NAMES: Record<PlanId, string> = { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" };

export async function createCheckout(opts: { userId: string; email?: string | null; customerId?: string | null; plan: PlanId; interval: BillingInterval; origin: string }) {
  const session = await stripeApi<{ url: string; id: string }>("checkout/sessions", {
    mode: "subscription",
    client_reference_id: opts.userId,
    ...(opts.customerId ? { customer: opts.customerId } : opts.email ? { customer_email: opts.email } : {}),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: priceCents(opts.plan, opts.interval),
          recurring: { interval: opts.interval },
          product_data: { name: `Cravio Pro · ${PLAN_NAMES[opts.plan]}` },
        },
      },
    ],
    allow_promotion_codes: true,
    success_url: `${opts.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.origin}/checkout/cancel`,
    metadata: { user_id: opts.userId, plan: opts.plan, interval: opts.interval },
    subscription_data: { metadata: { user_id: opts.userId, plan: opts.plan, interval: opts.interval } },
  });
  return session;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Records an event id once; false if it was already handled. */
export async function firstTimeEvent(id: string, type: string): Promise<boolean> {
  const { error } = await (await db()).from("stripe_events").insert({ id, type });
  if (!error) return true;
  // Before the update the table is missing: handle the event (plan changes are idempotent anyway).
  return !/duplicate|unique/i.test(error.message ?? "");
}

/** Forgets an event whose handling failed, so Stripe's retry is handled again. */
export async function forgetEvent(id: string): Promise<void> {
  await (await db()).from("stripe_events").delete().eq("id", id).then(() => null, () => null);
}

/** Writes a plan change, keeps the Stripe ids and sends the welcome alert. */
export async function applyPlanChange(c: PlanChange): Promise<void> {
  const d = await db();
  const { creditState } = await import("@/lib/credits.server");
  await creditState(c.userId); // makes sure the row exists
  const base = { plan: c.plan, pro_until: c.proUntil, ...(c.plan !== "free" ? { plan_since: new Date().toISOString() } : {}) };
  const extra = {
    ...(c.customerId ? { stripe_customer_id: c.customerId } : {}),
    ...(c.subscriptionId ? { stripe_subscription_id: c.subscriptionId } : {}),
    ...(c.interval ? { billing_interval: c.interval } : {}),
  };
  let { error } = await d.from("user_credits").update({ ...base, ...extra }).eq("user_id", c.userId);
  if (error && /stripe_|billing_interval|column/i.test(error.message ?? "")) ({ error } = await d.from("user_credits").update(base).eq("user_id", c.userId));
  if (error) throw new Error(error.message);
  if (c.welcome) await d.from("user_alerts").insert({ user_id: c.userId, kind: "pro_welcome", data: { plan: c.plan } }).then(() => null, () => null);
}

export async function stripeIdsOf(userId: string): Promise<{ customerId: string | null; subscriptionId: string | null }> {
  const { data, error } = await (await db()).from("user_credits").select("stripe_customer_id, stripe_subscription_id").eq("user_id", userId).maybeSingle();
  return error || !data ? { customerId: null, subscriptionId: null } : { customerId: data.stripe_customer_id ?? null, subscriptionId: data.stripe_subscription_id ?? null };
}

/**
 * Whether a subscription is still live at Stripe. A checkout session or event can arrive late or be
 * replayed after the person cancelled: then it must not turn the plan back on.
 */
export async function subscriptionStillLive(subscriptionId: string | undefined): Promise<boolean> {
  if (!subscriptionId) return false;
  try {
    const sub = await stripeApi<{ status?: string }>(`subscriptions/${encodeURIComponent(subscriptionId)}`, null, "GET");
    return subscriptionIsLive(sub);
  } catch {
    return false;
  }
}

/**
 * Cancels the person's subscription at once (used when they delete their account). Returns
 * "none" when there is nothing to cancel; throws when Stripe can't confirm the cancellation, so the
 * account is not deleted while it would still be billed.
 */
export async function cancelSubscriptionNow(userId: string): Promise<"cancelled" | "none"> {
  const { subscriptionId } = await stripeIdsOf(userId);
  if (!subscriptionId) return "none";
  if (!stripeEnv()) throw new Error("BILLING_UNAVAILABLE");
  const sub = await stripeApi<{ status?: string }>(`subscriptions/${encodeURIComponent(subscriptionId)}`, null, "GET").catch(() => null);
  if (sub && !subscriptionIsLive(sub) && sub.status !== "past_due") return "none";
  await stripeApi(`subscriptions/${encodeURIComponent(subscriptionId)}`, null, "DELETE");
  return "cancelled";
}
