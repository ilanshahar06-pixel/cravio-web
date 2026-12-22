// The arcade's playable teaser: a 30-second neon mini game (catch the lights, dodge the red) that
// runs by itself as a trailer and hands control to the player on "Play teaser". Pure logic only.

import type { ArcadeCategory } from "@/lib/arcade-catalog";

export const TEASER_SECONDS = 30;
export const PLAYER_Y = 0.86;
const HIT_X = 0.07;
const HIT_Y = 0.05;

export type TeaserItem = { x: number; y: number; v: number; kind: "orb" | "hazard" };
export type TeaserState = {
  t: number;
  x: number;
  items: TeaserItem[];
  score: number;
  combo: number;
  maxCombo: number;
  hits: number;
  over: boolean;
  seed: number;
  spawnIn: number;
  difficulty: number;
  /** Seconds since the last catch or hit, for flashes. */
  flash: { kind: "orb" | "hazard"; at: number } | null;
};

/** What the player sprite looks like for each kind of game. */
export type TeaserSprite = "ship" | "car" | "blade" | "paddle" | "block" | "runner" | "tower" | "note";
export const TEASER_SPRITE: Record<ArcadeCategory, TeaserSprite> = {
  space: "ship",
  racing: "car",
  action: "blade",
  arcade: "paddle",
  puzzle: "block",
  reflex: "runner",
  strategy: "tower",
  versus: "paddle",
  rhythm: "note",
};

function rand(s: TeaserState): number {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

export function newTeaser(difficulty: number, seed = 7): TeaserState {
  return {
    t: 0,
    x: 0.5,
    items: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    over: false,
    seed: seed >>> 0 || 7,
    spawnIn: 0.3,
    difficulty: Math.min(5, Math.max(1, difficulty)),
    flash: null,
  };
}

/** Where the autopilot steers: towards the nearest light, away from red close above it. */
export function autopilot(s: TeaserState): number {
  const near = s.items.filter((i) => i.y < PLAYER_Y + 0.02 && i.y > 0.25);
  const danger = near.filter((i) => i.kind === "hazard" && i.y > 0.6 && Math.abs(i.x - s.x) < 0.14);
  if (danger.length) {
    const d = danger[0]!;
    return Math.min(0.95, Math.max(0.05, d.x > s.x ? d.x - 0.22 : d.x + 0.22));
  }
  const orb = near.filter((i) => i.kind === "orb").sort((a, b) => b.y - a.y)[0];
  return orb ? orb.x : 0.5 + Math.sin(s.t * 0.9) * 0.25;
}

/**
 * Moves the game on by `dt` seconds. `steer` is where the player wants to be (0..1), or a
 * direction from the keys (-1, 0, 1) when `keys` is set.
 */
export function stepTeaser(s: TeaserState, dt: number, steer: { to?: number; dir?: -1 | 0 | 1 }): TeaserState {
  if (s.over) return s;
  const d = Math.min(dt, 0.05);
  s.t += d;
  const speed = 1.4 + s.difficulty * 0.12;
  if (steer.dir) s.x += steer.dir * speed * d;
  else if (steer.to !== undefined) s.x += Math.max(-speed * d, Math.min(speed * d, steer.to - s.x));
  s.x = Math.min(0.96, Math.max(0.04, s.x));

  s.spawnIn -= d;
  if (s.spawnIn <= 0) {
    const ramp = Math.min(1, s.t / TEASER_SECONDS);
    const hazardChance = 0.22 + s.difficulty * 0.05 + ramp * 0.12;
    s.items.push({
      x: 0.06 + rand(s) * 0.88,
      y: -0.05,
      v: 0.32 + s.difficulty * 0.05 + ramp * 0.25 + rand(s) * 0.12,
      kind: rand(s) < hazardChance ? "hazard" : "orb",
    });
    s.spawnIn = Math.max(0.22, 0.62 - s.difficulty * 0.05 - ramp * 0.2);
  }

  const keep: TeaserItem[] = [];
  for (const it of s.items) {
    it.y += it.v * d;
    if (Math.abs(it.y - PLAYER_Y) < HIT_Y && Math.abs(it.x - s.x) < HIT_X) {
      if (it.kind === "orb") {
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.score += 10 * Math.min(8, 1 + Math.floor(s.combo / 5));
      } else {
        s.combo = 0;
        s.hits += 1;
      }
      s.flash = { kind: it.kind, at: s.t };
      continue;
    }
    if (it.y > 1.08) {
      if (it.kind === "orb") s.combo = 0;
      continue;
    }
    keep.push(it);
  }
  s.items = keep;
  if (s.t >= TEASER_SECONDS) s.over = true;
  return s;
}

export const timeLeft = (s: TeaserState) => Math.max(0, Math.ceil(TEASER_SECONDS - s.t));
