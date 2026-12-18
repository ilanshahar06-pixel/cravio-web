import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  addWeeks,
  badgesFor,
  countdown,
  growthPct,
  linesOfCode,
  nextReset,
  rankWeek,
  streaks,
  weekStart,
} from "./hall";
import { PRESTIGE_COPY } from "./copy";

describe("weeks", () => {
  test("a week starts on Sunday 00:00 UTC", () => {
    expect(weekStart(Date.parse("2026-12-18T12:00:00Z"))).toBe("2026-12-13"); // Friday
    expect(weekStart(Date.parse("2026-12-20T00:00:00Z"))).toBe("2026-12-20"); // Sunday, at the reset
    expect(weekStart(Date.parse("2026-12-19T23:59:59Z"))).toBe("2026-12-13"); // Saturday night
  });
  test("next reset is the coming Sunday midnight UTC", () => {
    expect(new Date(nextReset(Date.parse("2026-12-18T12:00:00Z"))).toISOString()).toBe(
      "2026-12-20T00:00:00.000Z",
    );
    expect(addWeeks("2026-12-27", 1)).toBe("2027-01-03");
  });
  test("countdown", () => {
    expect(countdown(((2 * 24 + 3) * 60 + 7) * 60_000 + 5000)).toEqual({ d: 2, h: 3, m: 7 });
    expect(countdown(-5)).toEqual({ d: 0, h: 0, m: 0 });
  });
});

describe("ranking", () => {
  const pub = (id: string) => ({ a: "2026-01-01", b: "2026-02-01", c: "2026-03-01" })[id];
  test("velocity = plays + likes; ties go to likes, then earlier publish", () => {
    const r = rankWeek(
      [
        { project_id: "a", plays: 5, likes: 0 },
        { project_id: "b", plays: 3, likes: 2 },
        { project_id: "c", plays: 9, likes: 1 },
        { project_id: "d", plays: 0, likes: 0 },
      ],
      pub,
    );
    expect(r.map((x) => [x.project_id, x.rank, x.velocity])).toEqual([
      ["c", 1, 10],
      ["b", 2, 5],
      ["a", 3, 5],
    ]);
  });
  test("only the top 5", () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({
      project_id: `p${i}`,
      plays: i + 1,
      likes: 0,
    }));
    expect(rankWeek(rows, () => null)).toHaveLength(5);
  });
  test("growth", () => {
    expect(growthPct(15, 10)).toBe(50);
    expect(growthPct(5, 10)).toBe(-50);
    expect(growthPct(4, 0)).toBeNull();
    expect(growthPct(0, 0)).toBe(0);
  });
});

describe("streak badges", () => {
  const cur = "2026-12-13";
  test("finalist, two, three weeks and legend follow the best run", () => {
    expect(badgesFor([], cur)).toEqual([]);
    expect(badgesFor(["2026-11-01"], cur)).toEqual(["finalist"]);
    expect(badgesFor(["2026-11-01", "2026-11-08"], cur)).toEqual(["finalist", "twoWeeks"]);
    expect(badgesFor(["2026-11-01", "2026-11-08", "2026-11-15"], cur)).toEqual([
      "finalist",
      "twoWeeks",
      "threeWeeks",
    ]);
    expect(badgesFor(["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22"], cur)).toEqual([
      "finalist",
      "twoWeeks",
      "threeWeeks",
      "legend",
    ]);
  });
  test("badges stay after the run ends; the current run resets", () => {
    const s = streaks(["2026-10-04", "2026-10-11", "2026-10-18", "2026-12-06"], cur);
    expect(s).toEqual({ total: 4, best: 3, current: 1 });
    expect(streaks(["2026-10-04"], cur).current).toBe(0);
  });
});

test("lines of code ignore blank lines", () => {
  expect(linesOfCode("a\n\n  \nb\nc")).toBe(3);
  expect(linesOfCode(null)).toBe(0);
});

test("prestige copy is complete in 5 languages", () => {
  const keys = Object.keys(PRESTIGE_COPY.en).sort();
  for (const [lang, c] of Object.entries(PRESTIGE_COPY)) {
    expect(Object.keys(c).sort()).toEqual(keys);
    for (const [k, v] of Object.entries(c)) {
      if (typeof v === "string") expect(v.length, `${lang}.${k}`).toBeGreaterThan(0);
    }
    expect(c.resetIn(1, 2, 3)).toContain("2");
    expect(Object.keys(c.badges)).toHaveLength(4);
  }
  expect(PRESTIGE_COPY.he.badges.twoWeeks).toContain("🔥 שבועיים ברצף");
  expect(PRESTIGE_COPY.he.badges.legend).toContain("👑 אגדת טופ 5");
});

test("migration keeps plays private and the velocity function server-only", () => {
  const sql = readFileSync("supabase/migrations/20261219140000_hall_of_fame.sql", "utf8");
  expect(sql).toMatch(/creation_plays[\s\S]*ENABLE ROW LEVEL SECURITY/);
  expect(sql).toContain(
    "REVOKE EXECUTE ON FUNCTION public.weekly_velocity(date) FROM PUBLIC, anon, authenticated",
  );
  expect(sql).not.toMatch(/CREATE POLICY[^;]*creation_plays/);
});

test("arcade reset text says Sunday 00:00 UTC", async () => {
  const { ARCADE_COPY } = await import("../arcade-catalog");
  for (const c of Object.values(ARCADE_COPY)) expect(c.reset).toContain("00:00 UTC");
});
