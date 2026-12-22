import { describe, expect, test } from "bun:test";
import { ARCADE_CATEGORIES } from "@/lib/arcade-catalog";
import { TEASER_SECONDS, TEASER_SPRITE, autopilot, newTeaser, stepTeaser, timeLeft } from "./teaser";

const run = (diff: number, steer: (s: ReturnType<typeof newTeaser>) => { to?: number; dir?: -1 | 0 | 1 }) => {
  const s = newTeaser(diff, 42);
  while (!s.over) stepTeaser(s, 1 / 60, steer(s));
  return s;
};

describe("arcade teaser", () => {
  test("ends after 30 seconds", () => {
    const s = run(3, () => ({}));
    expect(s.t).toBeGreaterThanOrEqual(TEASER_SECONDS);
    expect(timeLeft(s)).toBe(0);
  });
  test("the autopilot plays well, standing still does not", () => {
    const pilot = run(3, (s) => ({ to: autopilot(s) }));
    const idle = run(3, () => ({}));
    expect(pilot.score).toBeGreaterThan(idle.score);
    expect(pilot.maxCombo).toBeGreaterThan(3);
  });
  test("the same seed gives the same game", () => {
    expect(run(2, (s) => ({ to: autopilot(s) })).score).toBe(run(2, (s) => ({ to: autopilot(s) })).score);
  });
  test("keys move the player and it stays on screen", () => {
    const s = newTeaser(1);
    for (let i = 0; i < 200; i++) stepTeaser(s, 1 / 60, { dir: 1 });
    expect(s.x).toBeLessThanOrEqual(0.96);
    expect(s.x).toBeGreaterThan(0.9);
  });
  test("every category has a sprite", () => {
    for (const c of ARCADE_CATEGORIES) expect(TEASER_SPRITE[c]).toBeTruthy();
  });
});
