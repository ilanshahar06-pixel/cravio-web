import { describe, expect, test } from "bun:test";
import { ARCADE_GAMES } from "@/lib/arcade-catalog";
import { clearSearchHistory, matchesTag, MAX_HISTORY, pushSearchHistory, readSearchHistory, SEARCH_HISTORY_KEY, SMART_SEARCH_COPY, SMART_TAGS, tagsFor, trendingIds } from "./smart-search";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
const NOW = new Date("2026-12-25T12:00:00Z");

describe("Arcade smart tags", () => {
  test("tags follow difficulty, players, growth and age", () => {
    const trending = new Set(["a"]);
    expect(tagsFor({ id: "a", category: "versus", difficulty: 1, publishedAt: "2026-12-20" }, trending, NOW)).toEqual(["easy", "twoPlayer", "trending", "new"]);
    expect(tagsFor({ id: "b", category: "space", difficulty: 5, publishedAt: "2026-01-01" }, trending, NOW)).toEqual(["hard"]);
    expect(tagsFor({ id: "c", category: "puzzle", difficulty: 3 }, trending, NOW)).toEqual([]);
  });

  test("no tag keeps every game; a tag filters", () => {
    const t = new Set<string>();
    expect(matchesTag({ id: "x", category: "racing", difficulty: 3 }, null, t)).toBe(true);
    expect(matchesTag({ id: "x", category: "racing", difficulty: 3 }, "easy", t)).toBe(false);
    expect(matchesTag({ id: "x", category: "versus" }, "twoPlayer", t)).toBe(true);
  });

  test("trending is the fastest growing games of the catalog", () => {
    const ids = trendingIds(ARCADE_GAMES, 5);
    expect(ids.size).toBe(5);
    const min = Math.min(...ARCADE_GAMES.filter((g) => ids.has(g.id)).map((g) => g.weeklyGrowth));
    expect(ARCADE_GAMES.filter((g) => !ids.has(g.id)).every((g) => g.weeklyGrowth <= min)).toBe(true);
    expect(SMART_TAGS.every((t) => ARCADE_GAMES.some((g) => matchesTag(g, t, trendingIds(ARCADE_GAMES), new Date(g.publishedAt))))).toBe(true);
  });
});

describe("recent searches (device only)", () => {
  test("empty by default and safe without storage", () => {
    expect(readSearchHistory(mem())).toEqual([]);
    expect(readSearchHistory(null)).toEqual([]);
    expect(pushSearchHistory("neon", null)).toEqual(["neon"]); // kept for this visit only
    expect(readSearchHistory(null)).toEqual([]);
  });

  test("newest first, no duplicates in any case, at most six, short terms ignored", () => {
    const s = mem();
    pushSearchHistory("neon", s);
    pushSearchHistory("  racing  ", s);
    pushSearchHistory("NEON", s);
    pushSearchHistory("x", s);
    expect(readSearchHistory(s)).toEqual(["NEON", "racing"]);
    for (let i = 0; i < 10; i++) pushSearchHistory(`game ${i}`, s);
    expect(readSearchHistory(s)).toHaveLength(MAX_HISTORY);
    expect(readSearchHistory(s)[0]).toBe("game 9");
  });

  test("broken data reads as empty; clear empties", () => {
    const s = mem();
    s.setItem(SEARCH_HISTORY_KEY, "{oops");
    expect(readSearchHistory(s)).toEqual([]);
    pushSearchHistory("space", s);
    expect(clearSearchHistory(s)).toEqual([]);
    expect(readSearchHistory(s)).toEqual([]);
  });

  test("copy in 5 languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const t of SMART_TAGS) expect(SMART_SEARCH_COPY[l].names[t].length).toBeGreaterThan(0);
  });
});
