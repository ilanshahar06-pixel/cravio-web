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
