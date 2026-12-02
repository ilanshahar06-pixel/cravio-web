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
