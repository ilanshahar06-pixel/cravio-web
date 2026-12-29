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

import { CREATOR_PAGE, cleanCreatorQuery, ilikePattern, mergeCreators } from "./community-rules";

describe("creator search", () => {
  const A = "11111111-1111-4111-8111-111111111111";
  const B = "22222222-2222-4222-8222-222222222222";
  const C = "33333333-3333-4333-8333-333333333333";
  const D = "44444444-4444-4444-8444-444444444444";
  const rows = {
    profiles: [
      { user_id: A, display_name: "Dana Games", verified: true },
      { user_id: B, display_name: "Neon Noa", verified: false },
      { user_id: D, display_name: "Quiet Profile", verified: false },
    ],
    // C has published Arcade creations but no profile yet.
    publishedOwners: [B, B, C],
    listings: [
      { seller_id: A, price_cents: 500 },
      { seller_id: A, price_cents: 0 },
    ],
  };

  it("includes every profile, every Arcade creator and every seller, with counts", () => {
    const r = mergeCreators(rows);
    expect(r.total).toBe(4);
    const byId = Object.fromEntries(r.creators.map((c) => [c.userId, c]));
    expect(byId[A]).toMatchObject({ name: "Dana Games", verified: true, listings: 2, paidListings: 1, publishedArcadeCount: 0 });
    expect(byId[B]).toMatchObject({ publishedArcadeCount: 2, listings: 0 });
    expect(byId[C]).toMatchObject({ name: "Cravio Creator", verified: false, publishedArcadeCount: 1 });
    expect(Object.keys(byId[A]!).sort()).toEqual(["listings", "name", "paidListings", "publishedArcadeCount", "userId", "verified"]);
  });

  it("filters by Arcade, Marketplace or verified", () => {
    expect(mergeCreators(rows, { filter: "arcade" }).creators.map((c) => c.userId).sort()).toEqual([B, C].sort());
    expect(mergeCreators(rows, { filter: "marketplace" }).creators.map((c) => c.userId)).toEqual([A]);
    expect(mergeCreators(rows, { filter: "verified" }).creators.map((c) => c.userId)).toEqual([A]);
  });

  it("searches names (any case) or an exact user id", () => {
    expect(mergeCreators(rows, { q: "neon" }).creators.map((c) => c.userId)).toEqual([B]);
    expect(mergeCreators(rows, { q: C }).creators.map((c) => c.userId)).toEqual([C]);
    expect(mergeCreators(rows, { q: "nobody" }).total).toBe(0);
  });

  it("sorts the most active first and pages", () => {
    const r = mergeCreators(rows, { limit: 2 });
    expect(r.creators.map((c) => c.userId)).toEqual([A, B]);
    expect(mergeCreators(rows, { limit: 2, offset: 2 }).creators.map((c) => c.userId)).toEqual([C, D]);
    expect(CREATOR_PAGE).toBeGreaterThan(0);
  });

  it("cleans search text and escapes LIKE wildcards", () => {
    expect(cleanCreatorQuery("  a\u0000b   c ")).toBe("ab c");
    expect(cleanCreatorQuery("x".repeat(200))).toHaveLength(80);
    expect(cleanCreatorQuery(42)).toBe("");
    expect(ilikePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});
