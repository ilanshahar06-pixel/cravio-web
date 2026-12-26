import { describe, expect, test } from "vitest";
import { SOCIAL_COPY, cleanComment, isGameKey, socialDbError, socialErrorCode, topScores, validScore } from "./social";

describe("arcade social", () => {
  test("game keys", () => {
    expect(isGameKey("neon-snake")).toBe(true);
    expect(isGameKey("3f6c1f2e-0d1a-4c55-9a77-1b2c3d4e5f60")).toBe(true);
    expect(isGameKey("a b")).toBe(false);
    expect(isGameKey("x".repeat(81))).toBe(false);
    expect(isGameKey(5)).toBe(false);
  });
  test("comments are cleaned and length-checked", () => {
    expect(cleanComment("  great   game!  ")).toBe("great game!");
    expect(cleanComment("a\n\n\n\nb")).toBe("a\n\nb");
    expect(cleanComment("   ")).toBeNull();
    expect(cleanComment("x".repeat(501))).toBeNull();
    expect(cleanComment("x".repeat(500))).toHaveLength(500);
    expect(cleanComment("hi\u0000there")).toBe("hithere");
    expect(cleanComment(null)).toBeNull();
  });
  test("score bounds", () => {
    expect(validScore(0)).toBe(true);
    expect(validScore(1_000_000_000)).toBe(true);
    expect(validScore(1_000_000_001)).toBe(false);
    expect(validScore(-1)).toBe(false);
    expect(validScore(1.5)).toBe(false);
  });
  test("top scores: best per player, earliest wins ties", () => {
    const rows = [
      { user_id: "a", score: 50, created_at: "2026-12-01" },
      { user_id: "a", score: 90, created_at: "2026-12-03" },
      { user_id: "b", score: 90, created_at: "2026-12-02" },
      { user_id: "c", score: 10, created_at: "2026-12-01" },
      { user_id: "d", score: -5, created_at: "2026-12-01" },
    ];
    expect(topScores(rows).map((r) => [r.user_id, r.score])).toEqual([["b", 90], ["a", 90], ["c", 10]]);
    expect(topScores(rows, 1)).toHaveLength(1);
  });
  test("errors never leak database text", () => {
    expect(socialDbError({ code: "42P01", message: "relation x" })).toBe("notReady");
    expect(socialDbError({ message: "comment rate limit" })).toBe("limited");
    expect(socialDbError({ message: "new row violates row-level security" })).toBe("failed");
    expect(socialErrorCode("limited")).toBe("limited");
    expect(socialErrorCode("relation arcade_comments does not exist")).toBe("failed");
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      for (const t of Object.values(SOCIAL_COPY[l].errors)) expect(t).not.toMatch(/arcade_|relation|Error/);
      expect(SOCIAL_COPY[l].like).toContain("{name}");
      expect(SOCIAL_COPY[l].remix).toContain("{project}");
    }
  });
});
