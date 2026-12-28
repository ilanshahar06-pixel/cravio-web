import { describe, expect, it } from "vitest";
import { BRIEF_MAX, TITLE_MAX, isSundayKey, schedulableWeeks, validateChallengeEdit, weekBounds } from "./community-rules";
import { OPS_COPY } from "./ops-copy";

// Wednesday 30 Dec 2026, 15:00 UTC: this week started Sunday 27 Dec.
const NOW = new Date("2026-12-30T15:00:00Z");

describe("weekly challenge scheduling", () => {
  it("offers this week and the next 12, all Sundays", () => {
    const weeks = schedulableWeeks(NOW);
    expect(weeks).toHaveLength(13);
    expect(weeks[0]).toBe("2026-12-27");
    expect(weeks[1]).toBe("2027-01-03");
    expect(weeks.every(isSundayKey)).toBe(true);
  });

  it("keeps the Sunday 00:00 UTC reset for start and end", () => {
    expect(weekBounds("2026-12-27")).toEqual({ startsAt: "2026-12-27T00:00:00.000Z", endsAt: "2027-01-03T00:00:00.000Z" });
  });

  it("accepts a valid edit and cleans the text", () => {
    const r = validateChallengeEdit({ weekKey: "2027-01-03", theme: "space", title: "  Space   race ", brief: "", votingOpen: undefined }, NOW);
    expect(r).toEqual({ ok: true, value: { weekKey: "2027-01-03", theme: "space", title: "Space race", brief: null, votingOpen: true } });
  });

  it("rejects past weeks, non-Sundays, weeks too far ahead, unknown themes and long text", () => {
    const bad = (e: Parameters<typeof validateChallengeEdit>[0]) => {
      const r = validateChallengeEdit(e, NOW);
      return r.ok ? [] : r.problems;
    };
    expect(bad({ weekKey: "2026-12-20", theme: "space" })).toEqual(["week"]);
    expect(bad({ weekKey: "2026-12-29", theme: "space" })).toEqual(["week"]);
    expect(bad({ weekKey: "2027-04-04", theme: "space" })).toEqual(["week"]);
    expect(bad({ weekKey: "2027-02-30", theme: "space" })).toEqual(["week"]);
    expect(bad({ weekKey: "2027-01-03", theme: "<script>" })).toEqual(["theme"]);
    expect(bad({ weekKey: "2027-01-03", theme: "space", title: "x".repeat(TITLE_MAX + 1), brief: "y".repeat(BRIEF_MAX + 1) })).toEqual(["title", "brief"]);
  });
});

describe("ops copy", () => {
  it("has every label and error in the five core languages", () => {
    const en = OPS_COPY.en;
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = OPS_COPY[l];
      expect(Object.keys(c).sort()).toEqual(Object.keys(en).sort());
      expect(Object.keys(c.errors).sort()).toEqual(Object.keys(en.errors).sort());
      for (const v of Object.values(c.errors)) expect(v.length).toBeGreaterThan(3);
      if (l !== "en") expect(c.disableNow).not.toBe(en.disableNow);
    }
  });
});
