import { describe, expect, test } from "bun:test";
import { PAYMENT_COPY, billingErrorCode, billingErrorText, billingKind, demoPaymentsAllowed, formEncode, resolvePriceLine, subscriptionIsLive, planChangeFromEvent, priceCents, signStripePayload, verifyStripeSignature } from "./stripe";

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

describe("stripe: plan and price resolution", () => {
  test("monthly and yearly use the fixed price id when one is set", () => {
    const env = { STRIPE_PRICE_STARTER_MONTHLY: "price_abc123", STRIPE_PRICE_STARTER_YEARLY: "price_yr999" };
    expect(resolvePriceLine("starter", "month", env)).toEqual({ price: "price_abc123" });
    expect(resolvePriceLine("starter", "year", env)).toEqual({ price: "price_yr999" });
  });
  test("without a price id (or with a bad one) the price comes from the plan table", () => {
    const line = resolvePriceLine("creator", "year", { STRIPE_PRICE_CREATOR_YEARLY: "not-a-price" });
    expect("price_data" in line && line.price_data.unit_amount).toBe(26250);
    const m = resolvePriceLine("creator", "month", {});
    expect("price_data" in m && (m.price_data.recurring as { interval: string }).interval).toBe("month");
  });
  test("settings label: Free, Pro Monthly or Pro Yearly", () => {
    expect(billingKind("free", "year")).toBe("free");
    expect(billingKind(null, null)).toBe("free");
    expect(billingKind("studio", "year")).toBe("yearly");
    expect(billingKind("studio", "month")).toBe("monthly");
    expect(billingKind("studio", null)).toBe("monthly");
  });
});

describe("stripe: missing configuration and errors", () => {
  test("errors become codes, and codes become sentences without technical names", () => {
    expect(billingErrorCode("STRIPE_NOT_CONFIGURED")).toBe("not_configured");
    expect(billingErrorCode("PAYMENT_REQUIRED")).toBe("not_configured");
    expect(billingErrorCode("BILLING_NOT_CONFIGURED")).toBe("not_configured");
    expect(billingErrorCode("USE_PORTAL")).toBe("use_portal");
    expect(billingErrorCode("No such customer: cus_123")).toBe("failed");
    expect(billingErrorCode(undefined)).toBe("failed");
    for (const lang of ["he", "en", "ar", "ru", "es"] as const)
      for (const code of ["not_configured", "no_customer", "use_portal", "failed"] as const) {
        const text = billingErrorText(code, PAYMENT_COPY[lang]);
        expect(text).toBeTruthy();
        expect(text).not.toMatch(/STRIPE|_KEY|SECRET|Error:|at \w+ \(/);
      }
  });
});

describe("stripe: webhook edge cases", () => {
  const secret = "whsec_test";
  test("a missing header, empty secret, future timestamp or extra bad signature are handled", async () => {
    const body = JSON.stringify({ id: "evt_1" });
    const now = 1_800_000_000;
    expect(await verifyStripeSignature(body, null, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, await signStripePayload(body, secret, now), "", now)).toBe(false);
    expect(await verifyStripeSignature(body, await signStripePayload(body, secret, now + 1000), secret, now)).toBe(false);
    const good = await signStripePayload(body, secret, now);
    // Stripe can send several v1 signatures (secret rotation): one valid one is enough.
    expect(await verifyStripeSignature(body, `${good},v1=deadbeef`, secret, now)).toBe(true);
    expect(await verifyStripeSignature(body, "t=abc,v1=xyz", secret, now)).toBe(false);
  });
  test("events without a user, unknown events and past-due grace", () => {
    expect(planChangeFromEvent({ type: "checkout.session.completed", data: { object: { payment_status: "paid", metadata: { plan: "starter" } } } })).toBeNull();
    expect(planChangeFromEvent({ type: "invoice.paid", data: { object: { metadata: { user_id: "u", plan: "starter" } } } })).toBeNull();
    const now = new Date("2026-12-26T00:00:00Z");
    const pd = planChangeFromEvent({ type: "customer.subscription.updated", data: { object: { id: "sub_1", status: "past_due", metadata: { user_id: "u", plan: "starter" } } } }, now);
    expect(pd?.plan).toBe("starter");
    expect(pd?.proUntil).toBe("2026-12-29T00:00:00.000Z");
    const gone = planChangeFromEvent({ type: "customer.subscription.updated", data: { object: { id: "sub_1", status: "canceled", metadata: { user_id: "u", plan: "starter" } } } });
    expect(gone?.plan).toBe("free");
    const yr = planChangeFromEvent({ type: "checkout.session.completed", data: { object: { payment_status: "paid", client_reference_id: "u", metadata: { plan: "max", interval: "year" } } } });
    expect(yr?.interval).toBe("year");
  });
});
