import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BILLING_INTERVALS, isPaidPlan, planChangeFromEvent } from "./stripe";

function originOf(): string {
  try {
    // Only our own site may be the return address.
    return (process.env.PUBLIC_SITE_URL ?? "https://cravio-web.lovable.app").replace(/\/$/, "");
  } catch {
    return "https://cravio-web.lovable.app";
  }
}

/** Logs a billing failure without secrets or stack traces, and returns a safe tag for the app. */
function safeBillingError(where: string, e: unknown): Error {
  const raw = e instanceof Error ? e.message : "";
  console.error(`[billing] ${where} failed`, raw.replace(/sk_(live|test)_[A-Za-z0-9]+/g, "sk_***").slice(0, 160));
  return new Error(/STRIPE_NOT_CONFIGURED|BILLING_UNAVAILABLE/.test(raw) ? "BILLING_NOT_CONFIGURED" : "BILLING_FAILED");
}

/** The person's plan for Settings: Free / Pro Monthly / Pro Yearly, and whether billing is live. */
export const getBillingSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const s = await import("./stripe.server");
    const live = !!s.stripeEnv();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    let res = await db.from("user_credits").select("plan, billing_interval, stripe_customer_id, stripe_subscription_id").eq("user_id", context.userId).maybeSingle();
    if (res.error) res = await db.from("user_credits").select("plan").eq("user_id", context.userId).maybeSingle();
    const row = (res.data ?? {}) as { plan?: string; billing_interval?: string | null; stripe_customer_id?: string | null; stripe_subscription_id?: string | null };
    return {
      live,
      plan: row.plan ?? "free",
      interval: row.billing_interval === "year" ? ("year" as const) : row.billing_interval === "month" ? ("month" as const) : null,
      canManage: live && !!row.stripe_customer_id,
      hasSubscription: !!row.stripe_subscription_id,
    };
  });

/** Whether real payments are on (a Stripe key is set on the server). */
export const getPaymentsStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { stripeEnv } = await import("./stripe.server");
  return { live: !!stripeEnv() };
});

/** Starts Stripe Checkout for a plan; { url } to open, or { notConfigured } without a key. */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ plan: z.string(), interval: z.enum(BILLING_INTERVALS), origin: z.string().url().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!isPaidPlan(data.plan)) throw new Error("unknown plan");
    const s = await import("./stripe.server");
    if (!s.stripeEnv()) return { notConfigured: true as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const { customerId } = await s.stripeIdsOf(context.userId);
    // The preview address is allowed too, so testing from the editor comes back to it.
    const site = originOf();
    const origin = data.origin && /^https:\/\/[a-z0-9-]+\.(lovable\.app|lovableproject\.com)$/i.test(data.origin) ? data.origin : site;
    try {
      const session = await s.createCheckout({ userId: context.userId, email: u?.user?.email, customerId, plan: data.plan, interval: data.interval, origin });
      return { url: session.url };
    } catch (e) {
      throw safeBillingError("checkout", e);
    }
  });

/**
 * Back from Checkout: reads the session from Stripe and, if it is this person's and paid, turns the
 * plan on at once (the webhook does the same; whichever comes first wins, the other changes nothing).
 */
export const confirmCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ sessionId: z.string().regex(/^cs_[A-Za-z0-9_]+$/).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const s = await import("./stripe.server");
    if (!s.stripeEnv()) return { status: "not_configured" as const };
    let session: Record<string, unknown>;
    try {
      session = await s.stripeApi<Record<string, unknown>>(`checkout/sessions/${data.sessionId}`, null, "GET");
    } catch (e) {
      safeBillingError("confirm", e);
      return { status: "error" as const };
    }
    const change = planChangeFromEvent({ type: "checkout.session.completed", data: { object: session } });
    if (!change || change.userId !== context.userId) return { status: "pending" as const };
    // An old confirmation link must never bring back a subscription that was cancelled since.
    if (change.plan !== "free" && !(await s.subscriptionStillLive(change.subscriptionId))) return { status: "inactive" as const };
    await s.applyPlanChange({ ...change, welcome: false });
    return { status: "active" as const, plan: change.plan };
  });

/** Stripe's billing portal, to change card, switch or cancel. */
export const openBillingPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const s = await import("./stripe.server");
    if (!s.stripeEnv()) return { notConfigured: true as const };
    const { customerId } = await s.stripeIdsOf(context.userId);
    if (!customerId) return { noCustomer: true as const };
    try {
      const p = await s.stripeApi<{ url: string }>("billing_portal/sessions", { customer: customerId, return_url: `${originOf()}/projects` });
      return { url: p.url };
    } catch (e) {
      safeBillingError("portal", e);
      return { failed: true as const };
    }
  });
