import { describe, expect, it } from "vitest";
import { casGuard } from "./credits.server";

describe("credit charges are compare-and-swap", () => {
  it("guards on every counter the charge rewrites", () => {
    const row = { used_today: 3, last_reset_day: "2026-12-26", plan: "starter", pro_until: null, week_used: 5, week_key: "w", month_used: 9, month_key: "m", overage_used: 0 };
    expect(casGuard(row, true)).toEqual({ used_today: 3, last_reset_day: "2026-12-26", week_used: 5, week_key: "w", month_used: 9, month_key: "m", overage_used: 0 });
  });
  it("before the plan columns exist, guards on the daily count only", () => {
    expect(casGuard({ used_today: 1, last_reset_day: "d" }, false)).toEqual({ used_today: 1, last_reset_day: "d" });
  });
  it("missing values guard as null (matched with IS NULL)", () => {
    expect(casGuard({ used_today: 0, last_reset_day: "d" }, true).week_key).toBeNull();
  });
});
