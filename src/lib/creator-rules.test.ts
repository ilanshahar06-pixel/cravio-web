import { describe, expect, test } from "bun:test";
import { achievementTier, canFollow } from "./creator-rules";

describe("creator achievements", () => {
  test("one historical Top 5 week retains its badge after the streak ends", () => {
    expect(achievementTier(1, 0)).toBe(1);
  });
  test("two consecutive weeks award the second tier", () => {
    expect(achievementTier(2, 2)).toBe(2);
  });
  test("three consecutive weeks award the legend tier", () => {
    expect(achievementTier(3, 3)).toBe(3);
  });
  test("no achievement is invented for a new creator", () => {
    expect(achievementTier(0, 0)).toBe(0);
  });
});
describe("following", () => {
  test("a creator cannot follow themselves", () => {
    expect(canFollow("creator", "creator")).toBe(false);
  });
  test("signed-out visitors cannot follow", () => {
    expect(canFollow(null, "creator")).toBe(false);
  });
  test("signed-in users can follow a different creator", () => {
    expect(canFollow("viewer", "creator")).toBe(true);
  });
});