// Pure rules + level map for the flagship game (browser-safe, no DOM).
export const START_HEARTS = 3;
export const START_BOMBS = 3;

export type LevelKind = "wave" | "boss" | "survive" | "asteroids";
export type Level = {
  n: number;
  name: string;
  kind: LevelKind;
  enemies: number; // wave enemies or boss count
  hp: number; // hp per enemy (boss: hits needed)
  fire: number; // enemy shots per second (per enemy)
  duration?: number; // seconds, for survive/asteroids
  weaponLockSec?: number; // seconds before player may shoot
  enrage?: boolean; // boss doubles fire after being hit
  intercept?: number; // chance boss shots destroy player bullets
  hue: number;
};

export const LEVELS: Level[] = [
  { n: 1, name: "Five Alien Mothership", kind: "wave", enemies: 5, hp: 3, fire: 0.4, hue: 295 },
  { n: 2, name: "Alien Counter-Attack", kind: "wave", enemies: 10, hp: 5, fire: 0.35, hue: 200 },
  { n: 3, name: "Giant Yellow Tank", kind: "boss", enemies: 1, hp: 30, fire: 1.2, hue: 60 },
  { n: 4, name: "Asteroid Chase", kind: "asteroids", enemies: 0, hp: 2, fire: 0, duration: 40, hue: 30 },
  { n: 5, name: "The Hardcore Dreadnought", kind: "boss", enemies: 1, hp: 15, fire: 1.6, weaponLockSec: 60, enrage: true, intercept: 0.25, hue: 0 },
  { n: 6, name: "Neon Cyber Tunnel", kind: "survive", enemies: 0, hp: 0, fire: 0, duration: 40, hue: 160 },
  { n: 7, name: "Swarm Carrier", kind: "boss", enemies: 1, hp: 40, fire: 1.4, hue: 320 },
  { n: 8, name: "Strange Alien Ambush", kind: "wave", enemies: 12, hp: 6, fire: 0.45, hue: 120 },
  { n: 9, name: "Hunt for the Fuel", kind: "asteroids", enemies: 0, hp: 3, fire: 0, duration: 35, hue: 45 },
  { n: 10, name: "Launch to the Moon", kind: "survive", enemies: 0, hp: 0, fire: 0, duration: 35, hue: 220 },
  { n: 11, name: "Hundred Alien Colony", kind: "wave", enemies: 20, hp: 4, fire: 0.4, hue: 140 },
  { n: 12, name: "Robot Army Trap", kind: "wave", enemies: 16, hp: 7, fire: 0.5, hue: 190 },
  { n: 13, name: "The Road Ambush", kind: "wave", enemies: 14, hp: 6, fire: 0.55, hue: 100 },
  { n: 14, name: "Battle for the Last Liter", kind: "boss", enemies: 1, hp: 45, fire: 1.8, enrage: true, hue: 50 },
  { n: 15, name: "Stolen! The Chase", kind: "asteroids", enemies: 0, hp: 3, fire: 0, duration: 40, hue: 10 },
  { n: 16, name: "Return to the Pad", kind: "wave", enemies: 18, hp: 6, fire: 0.6, hue: 260 },
  { n: 17, name: "Assemble the Fuel", kind: "survive", enemies: 0, hp: 0, fire: 0, duration: 45, hue: 175 },
  { n: 18, name: "Blockade Fleet", kind: "wave", enemies: 22, hp: 7, fire: 0.65, hue: 230 },
  { n: 19, name: "Invasion Inside the Ship", kind: "wave", enemies: 24, hp: 8, fire: 0.7, hue: 340 },
  { n: 20, name: "Shadow of the Abyss", kind: "boss", enemies: 1, hp: 80, fire: 2.4, enrage: true, intercept: 0.35, hue: 280 },
];

export function canShoot(level: Level, elapsedSec: number) {
  return elapsedSec >= (level.weaponLockSec ?? 0);
}

export function loseHeart(hearts: number) {
  const left = Math.max(0, hearts - 1);
  return { hearts: left, gameOver: left === 0 };
}

/** Bombs need a confirming second tap so players don't waste the 3 they get for the whole game. */
export function bombTap(bombs: number, armed: boolean) {
  if (bombs <= 0) return { bombs, armed: false, fired: false };
  if (!armed) return { bombs, armed: true, fired: false };
  return { bombs: bombs - 1, armed: false, fired: true };
}

export function bossFireRate(level: Level, enraged: boolean) {
  return enraged && level.enrage ? level.fire * 2 : level.fire;
}
