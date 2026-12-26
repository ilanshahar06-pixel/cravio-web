import { describe, expect, test } from "bun:test";
import { PAYMENT_COPY, demoPaymentsAllowed, formEncode, subscriptionIsLive, planChangeFromEvent, priceCents, signStripePayload, verifyStripeSignature } from "./stripe";

describe("stripe: prices", () => {
  test("monthly and yearly with 12.5% off", () => {
    expect(priceCents("starter", "month")).toBe(1000);
    expect(priceCents("starter", "year")).toBe(10500);
    expect(priceCents("creator", "year")).toBe(26250);
    expect(() => priceCents("nope" as never, "month")).toThrow();
  });
  test("form encoding with nested values", () => {
    expect(formEncode({ mode: "subscription", line_items: [{ quantity: 1, price_data: { currency: "usd", recurring: { interval: "month" } } }], metadata: { user_id: "u 1" }, skip: undefined }))
      .toBe("mode=subscription&line_items%5B0%5D%5Bquantity%5D=1&line_items%5B0%5D%5Bprice_data%5D%5Bcurrency%5D=usd&line_items%5B0%5D%5Bprice_data%5D%5Brecurring%5D%5Binterval%5D=month&metadata%5Buser_id%5D=u%201");
  });
});

describe("stripe: webhook signatures", () => {
  const secret = "whsec_test";
  const body = '{"id":"evt_1"}';
  test("a valid signature passes, a changed body or old one fails", async () => {
    const now = 1_800_000_000;
    const h = await signStripePayload(body, secret, now);
    expect(await verifyStripeSignature(body, h, secret, now)).toBe(true);
    expect(await verifyStripeSignature(body + " ", h, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, h, "whsec_other", now)).toBe(false);
    expect(await verifyStripeSignature(body, h, secret, now + 301)).toBe(false);
    expect(await verifyStripeSignature(body, null, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, "t=1,v1=", secret, now)).toBe(false);
  });
});

describe("stripe: events to plans", () => {
  const now = new Date("2026-12-22T00:00:00Z");
  test("a paid checkout turns the plan on with a welcome", () => {
    const c = planChangeFromEvent({ type: "checkout.session.completed", data: { object: { client_reference_id: "u1", payment_status: "paid", customer: "cus_1", subscription: "sub_1", metadata: { plan: "creator", interval: "year" } } } });
    expect(c).toEqual({ userId: "u1", plan: "creator", proUntil: null, customerId: "cus_1", subscriptionId: "sub_1", interval: "year", welcome: true });
  });
  test("an unpaid checkout or one without a known plan changes nothing", () => {
    expect(planChangeFromEvent({ type: "checkout.session.completed", data: { object: { client_reference_id: "u1", payment_status: "unpaid", metadata: { plan: "creator" } } } })).toBeNull();
    expect(planChangeFromEvent({ type: "checkout.session.completed", data: { object: { client_reference_id: "u1", payment_status: "paid", metadata: { plan: "gold" } } } })).toBeNull();
    expect(planChangeFromEvent({ type: "invoice.paid", data: { object: { metadata: { user_id: "u1", plan: "creator" } } } })).toBeNull();
  });
  test("cancel at period end keeps access until then; deleted goes free", () => {
    const sub = { id: "sub_1", customer: "cus_1", status: "active", cancel_at_period_end: true, current_period_end: 1_800_000_000, metadata: { user_id: "u1", plan: "studio" } };
    expect(planChangeFromEvent({ type: "customer.subscription.updated", data: { object: sub } }, now)?.proUntil).toBe(new Date(1_800_000_000_000).toISOString());
    expect(planChangeFromEvent({ type: "customer.subscription.updated", data: { object: { ...sub, cancel_at_period_end: false } } }, now)?.proUntil).toBeNull();
    expect(planChangeFromEvent({ type: "customer.subscription.updated", data: { object: { ...sub, status: "past_due" } } }, now)?.proUntil).toBe("2026-12-25T00:00:00.000Z");
    expect(planChangeFromEvent({ type: "customer.subscription.updated", data: { object: { ...sub, status: "unpaid" } } }, now)?.plan).toBe("free");
    expect(planChangeFromEvent({ type: "customer.subscription.deleted", data: { object: sub } }, now)?.plan).toBe("free");
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(PAYMENT_COPY.en).sort();
    for (const c of Object.values(PAYMENT_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});

describe("stripe: fail closed", () => {
  test("free demo plans only when explicitly on, with no key, outside production", () => {
    expect(demoPaymentsAllowed({})).toBe(false);
    expect(demoPaymentsAllowed({ CRAVIO_PAYMENTS_DEMO: "true" })).toBe(false);
    expect(demoPaymentsAllowed({ CRAVIO_PAYMENTS_DEMO: "1" })).toBe(true);
    expect(demoPaymentsAllowed({ CRAVIO_PAYMENTS_DEMO: "1", NODE_ENV: "production" })).toBe(false);
    expect(demoPaymentsAllowed({ CRAVIO_PAYMENTS_DEMO: "1", STRIPE_SECRET_KEY: "sk_test_x" })).toBe(false);
  });
  test("only live subscriptions may (re)open a plan", () => {
    expect(subscriptionIsLive({ status: "active" })).toBe(true);
    expect(subscriptionIsLive({ status: "trialing" })).toBe(true);
    for (const status of ["canceled", "unpaid", "incomplete_expired", "past_due", "incomplete", undefined])
      expect(subscriptionIsLive({ status })).toBe(false);
    expect(subscriptionIsLive(null)).toBe(false);
  });
  test("the not-configured message never promises free plans", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const)
      expect(PAYMENT_COPY[lang].notConfigured).not.toMatch(/free|חינם|مجان|бесплат|gratis/i);
  });
});
