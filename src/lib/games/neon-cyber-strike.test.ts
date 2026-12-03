import { describe, expect, test } from "bun:test";
import { LEVELS, START_BOMBS, START_HEARTS, bombTap, bossFireRate, canShoot, loseHeart } from "./neon-cyber-strike";

describe("Neon Cyber Strike rules", () => {
  test("20 levels, 3 hearts and 3 bombs for the whole game", () => {
    expect(LEVELS.length).toBe(20);
    expect(START_HEARTS).toBe(3);
    expect(START_BOMBS).toBe(3);
  });
  test("third hit ends the game", () => {
    expect(loseHeart(3)).toEqual({ hearts: 2, gameOver: false });
    expect(loseHeart(1)).toEqual({ hearts: 0, gameOver: true });
  });
  test("level 5: no shooting for 60s, 15 hits, enrage doubles fire", () => {
    const l5 = LEVELS[4]!;
    expect(canShoot(l5, 59.9)).toBe(false);
    expect(canShoot(l5, 60)).toBe(true);
    expect(l5.hp).toBe(15);
    expect(bossFireRate(l5, true)).toBe(l5.fire * 2);
  });
  test("bomb needs two taps and cannot go below zero", () => {
    expect(bombTap(3, false)).toEqual({ bombs: 3, armed: true, fired: false });
    expect(bombTap(3, true)).toEqual({ bombs: 2, armed: false, fired: true });
    expect(bombTap(0, true).fired).toBe(false);
  });
});
