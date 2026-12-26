import { describe, expect, test } from "bun:test";
import {
  ACTION_COSTS,
  CREDIT_PLANS,
  FEATURED_PLAN,
  actionsPerMonth,
  costLabel,
  creditPlansCopy,
  fill,
  formatNumber,
  formatPrice,
  planById,
  savingsPercent,
} from "./credit-plans";

const LANGS = ["he", "en", "ar", "ru", "es"] as const;

describe("credit plans", () => {
  test("the four tiers", () => {
    expect(CREDIT_PLANS.map((p) => [p.price, p.weekly, p.monthly])).toEqual([
      [10, 200, 1000],
      [25, 500, 2500],
      [50, null, 10000],
      [100, null, 25000],
    ]);
    expect(planById(FEATURED_PLAN)).toMatchObject({ price: 25, featured: true });
    expect(CREDIT_PLANS.filter((p) => p.featured)).toHaveLength(1);
  });

  test("action costs and what a plan pays for", () => {
    expect(ACTION_COSTS).toEqual({
      light: { min: 1, max: 1 },
      medium: { min: 2, max: 3 },
      heavy: { min: 5, max: 5 },
      advisory: { min: 0, max: 0 },
    });
    const starter = planById("starter");
    expect(actionsPerMonth(starter, "light")).toBe(1000);
    expect(actionsPerMonth(starter, "medium")).toBe(333);
    expect(actionsPerMonth(starter, "heavy")).toBe(200);
    expect(actionsPerMonth(starter, "advisory")).toBeNull();
    expect(savingsPercent(starter)).toBe(0);
    expect(savingsPercent(planById("max"))).toBe(60);
  });

  test("labels and numbers in every language", () => {
    expect(costLabel("light", "en")).toBe("1 credit");
    expect(costLabel("medium", "en")).toBe("2–3 credits");
    expect(costLabel("advisory", "en")).toBe("Free");
    expect(formatNumber(25000, "en")).toBe("25,000");
    expect(formatPrice(25, "en")).toBe("$25");
    for (const l of LANGS) {
      const c = creditPlansCopy(l);
      expect(formatNumber(1000, l)).toMatch(/1.?000/);
      expect(formatPrice(10, l)).toBe("$10");
      expect(c.depletedTitle).toContain("⚡");
      expect(c.waitTitle.length).toBeGreaterThan(0);
      expect(c.paygTitle).toContain("Pro");
      expect(fill(c.monthly, { n: 5 })).not.toContain("{n}");
    }
  });
});

import {
  FREE_DAILY_CREDITS,
  actionCost,
  creditsErrorMessage,
  decideCharge,
  PAYG_LIVE,
  nextResets,
  periodKeys,
  readCreditsError,
  stripCreditsTag,
  tierOf,
  type Usage,
} from "./credit-plans";

const KEYS = { day: "2026-12-15", week: "w:2026-12-13", month: "m:2026-12" };
const usage = (u: Partial<Usage>): Usage => ({
  tier: "starter",
  dayUsed: 0,
  weekUsed: 0,
  monthUsed: 0,
  overage: null,
  overageKey: null,
  keys: KEYS,
  ...u,
});

describe("charging credits", () => {
  test("plan of a stored row", () => {
    expect(tierOf("creator", null)).toBe("creator");
    expect(tierOf("free", null)).toBe("free");
    expect(tierOf("pro", null)).toBe("studio");
    expect(tierOf("pro", "2000-01-01")).toBe("free");
    expect(tierOf("nonsense", null)).toBe("free");
  });

  test("what a request costs", () => {
    const base = { isNew: false, audio: false, isFix: false, promptLength: 50, attachments: 0 };
    expect(actionCost(base)).toBe(1);
    expect(actionCost({ ...base, promptLength: 300 })).toBe(2);
    expect(actionCost({ ...base, promptLength: 900 })).toBe(3);
    expect(actionCost({ ...base, attachments: 1 })).toBe(3);
    expect(actionCost({ ...base, isNew: true })).toBe(5);
    expect(actionCost({ ...base, audio: true })).toBe(5);
    expect(actionCost({ ...base, isFix: true, isNew: true })).toBe(1);
  });

  test("periods in Jerusalem time", () => {
    // 23:30 UTC on Saturday 12 Dec 2026 is already Sunday 13 Dec in Jerusalem.
    expect(periodKeys(new Date("2026-12-12T23:30:00Z"))).toEqual({
      day: "2026-12-13",
      week: "w:2026-12-13",
      month: "m:2026-12",
    });
    const r = nextResets(new Date("2026-12-15T10:00:00Z"));
    expect(r.day).toBe("2026-12-15T22:00:00.000Z");
    expect(r.week).toBe("2026-12-19T22:00:00.000Z");
    expect(r.month).toBe("2026-12-31T22:00:00.000Z");
  });

  test("free accounts use the daily credits", () => {
    expect(decideCharge(usage({ tier: "free" }), 5)).toEqual({ ok: true, bucket: "free" });
    expect(decideCharge(usage({ tier: "free", dayUsed: FREE_DAILY_CREDITS - 1 }), 5)).toEqual({
      ok: false,
      reason: "day",
    });
  });

  test("plans stop at the weekly cap and the monthly credits", () => {
    expect(decideCharge(usage({ weekUsed: 195, monthUsed: 195 }), 5)).toEqual({
      ok: true,
      bucket: "plan",
    });
    expect(decideCharge(usage({ weekUsed: 198, monthUsed: 198 }), 5)).toEqual({
      ok: false,
      reason: "week",
    });
    expect(decideCharge(usage({ weekUsed: 10, monthUsed: 998 }), 5)).toEqual({
      ok: false,
      reason: "month",
    });
    // No weekly cap on the bigger plans.
    expect(decideCharge(usage({ tier: "studio", weekUsed: 5000, monthUsed: 5000 }), 5)).toEqual({
      ok: true,
      bucket: "plan",
    });
  });

  test("past the plan: pay-as-you-go, or wait on the daily free credits", () => {
    const out = { weekUsed: 10, monthUsed: 1000 };
    expect(decideCharge(usage({ ...out, overage: "payg" }), 5, { paygLive: true })).toEqual({
      ok: true,
      bucket: "overage",
    });
    // Until usage billing is connected, pay-as-you-go never counts: the request stops instead.
    expect(PAYG_LIVE).toBe(false);
    expect(decideCharge(usage({ ...out, overage: "payg" }), 5)).toEqual({ ok: false, reason: "month" });
    expect(decideCharge(usage({ ...out, overage: "wait", overageKey: "m:2026-12" }), 5)).toEqual({
      ok: true,
      bucket: "free",
    });
    // "Wait" chosen last month doesn't count for this month.
    expect(decideCharge(usage({ ...out, overage: "wait", overageKey: "m:2026-11" }), 5)).toEqual({
      ok: false,
      reason: "month",
    });
    expect(
      decideCharge(usage({ ...out, overage: "wait", overageKey: "m:2026-12", dayUsed: 18 }), 5),
    ).toEqual({ ok: false, reason: "day" });
  });

  test("credits errors carry their reason", () => {
    for (const r of ["day", "week", "month"] as const) {
      const m = creditsErrorMessage(r);
      expect(readCreditsError(m)).toBe(r);
      expect(stripCreditsTag(m)).not.toContain("[cravio-credits");
    }
    expect(readCreditsError("Something else")).toBeNull();
  });
});
