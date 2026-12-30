import { describe, expect, it } from "vitest";
import { SEASON_COPY, decorEnabled, flakeCount, seasonAt, seasonalHints } from "./season";

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe("holiday seasons", () => {
  it("winter runs Dec 1 00:00 to Jan 6 23:59, every year", () => {
    expect(seasonAt(at(2026, 11, 30, 23, 59)).winter).toBe(false);
    expect(seasonAt(at(2026, 12, 1, 0, 0)).winter).toBe(true);
    expect(seasonAt(at(2026, 12, 25)).winter).toBe(true);
    expect(seasonAt(at(2027, 1, 6, 23, 59)).winter).toBe(true);
    expect(seasonAt(at(2027, 1, 7, 0, 0)).winter).toBe(false);
    expect(seasonAt(at(2031, 12, 15)).winter).toBe(true);
    expect(seasonAt(at(2027, 7, 1)).winter).toBe(false);
  });
  it("New Year runs Dec 31 18:00 to Jan 1 23:59", () => {
    expect(seasonAt(at(2026, 12, 31, 17, 59)).newYear).toBe(false);
    expect(seasonAt(at(2026, 12, 31, 18, 0)).newYear).toBe(true);
    expect(seasonAt(at(2027, 1, 1, 23, 59)).newYear).toBe(true);
    expect(seasonAt(at(2027, 1, 2, 0, 0)).newYear).toBe(false);
    expect(seasonAt(at(2027, 1, 2, 0, 0)).winter).toBe(true);
  });
  it("switch is on by default and off only when turned off", () => {
    expect(decorEnabled(null)).toBe(true);
    expect(decorEnabled("on")).toBe(true);
    expect(decorEnabled("off")).toBe(false);
  });
  it("winter hints join the rotating texts only in winter and when on", () => {
    const base = ["a"];
    expect(seasonalHints(base, { winter: true, newYear: false }, "he", true)).toEqual(["a", ...SEASON_COPY.he.winterHints]);
    expect(seasonalHints(base, { winter: true, newYear: false }, "he", false)).toEqual(base);
    expect(seasonalHints(base, { winter: false, newYear: false }, "he", true)).toEqual(base);
    expect(SEASON_COPY.he.winterHints.join(" ")).toContain("מרוץ מזחלות");
    expect(SEASON_COPY.he.winterHints.join(" ")).toContain("קרב כדורי שלג");
    expect(SEASON_COPY.he.winterHints.join(" ")).toContain("תפוס את המתנות");
  });
  it("at most 25 flakes, 12 on a phone", () => {
    expect(flakeCount(390)).toBe(12);
    expect(flakeCount(1280)).toBe(25);
  });
});
