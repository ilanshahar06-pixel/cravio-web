import { describe, expect, test } from "bun:test";
import { ARCADE_GAMES, weeklyTop5 } from "./arcade-catalog";

describe("weekly top 5", () => {
  test("flagship is always #1 even with zero growth", () => {
    expect(weeklyTop5(ARCADE_GAMES)[0]?.id).toBe("neon-cyber-strike");
  });
  test("others ranked by weekly growth, not totals", () => {
    const top = weeklyTop5([
      { ...ARCADE_GAMES[1]!, id: "old", weeklyGrowth: 5 },
      { ...ARCADE_GAMES[1]!, id: "rising", weeklyGrowth: 900 },
    ]);
    expect(top.map((g) => g.id)).toEqual(["rising", "old"]);
  });
});

import { ARCADE_CATEGORIES, ARCADE_COPY, difficultyLabel, remixPromptFor } from "./arcade-catalog";
import { saveHomeSeed, takeHomeSeed } from "./home-seed";

describe("45-game showcase", () => {
  test("45 unique games, 5 in each of the 9 categories", () => {
    expect(ARCADE_GAMES).toHaveLength(45);
    expect(new Set(ARCADE_GAMES.map((g) => g.id)).size).toBe(45);
    expect(ARCADE_CATEGORIES).toHaveLength(9);
    for (const c of ARCADE_CATEGORIES) expect(ARCADE_GAMES.filter((g) => g.category === c)).toHaveLength(5);
  });
  test("trailer stats are sane", () => {
    for (const g of ARCADE_GAMES) {
      expect(g.difficulty).toBeGreaterThanOrEqual(1);
      expect(g.difficulty).toBeLessThanOrEqual(5);
      expect(g.maxCombo).toBeGreaterThan(0);
      expect(g.lines).toBeGreaterThan(100);
      expect(Number.isFinite(Date.parse(g.builtAt))).toBe(true);
    }
  });
  test("every language has every key, including all categories and genres", () => {
    const keys = Object.keys(ARCADE_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) expect(Object.keys(ARCADE_COPY[l]).sort()).toEqual(keys);
    for (const c of ARCADE_CATEGORIES) {
      expect(ARCADE_COPY.en[c]).toBeTruthy();
      expect(ARCADE_COPY.en[`genre_${c}`]).toBeTruthy();
    }
  });
  test("remix prompt names the game and its genre", () => {
    const g = ARCADE_GAMES.find((x) => x.id === "beat-blaster")!;
    expect(remixPromptFor(g, "he")).toContain("Beat Blaster");
    expect(remixPromptFor(g, "he")).toContain(ARCADE_COPY.he.genre_rhythm!);
    expect(difficultyLabel(g, "en")).toBe("Hard");
  });
  test("home seed is taken once", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    saveHomeSeed("hello", store);
    expect(takeHomeSeed(store)).toBe("hello");
    expect(takeHomeSeed(store)).toBeNull();
  });
});
