// Neon Cyber Strike: Cravio's flagship game. This file is the whole game's rules with no DOM:
// a fixed 480×800 field, 20 levels of drones, zig-zag interceptors and stealth bombers, an alien
// mothership with layered shields every fifth level, rare ambush crates, EMP bombs and scoring.
// The renderer draws a World and the audio plays its events; tests drive it with a seeded RNG.

export const FIELD_W = 480;
export const FIELD_H = 800;
export const START_HEARTS = 3;
export const MAX_HEARTS = 3;
export const START_BOMBS = 3;
export const MAX_BOMBS = 5;
export const LEVEL_COUNT = 20;

export type EnemyKind = "drone" | "interceptor" | "bomber" | "minion" | "mothership";
export type CrateKind = "heart" | "bomb" | "power" | "shield" | "ambush";
export type Phase = "play" | "clear" | "over" | "win";

export type FxEvent =
  | "shoot"
  | "hit"
  | "explode"
  | "bigExplode"
  | "playerHit"
  | "emp"
  | "crate"
  | "ambush"
  | "siren"
  | "shieldDown"
  | "laser"
  | "levelClear"
  | "gameOver"
  | "win";

export type Wave = {
  kind: Exclude<EnemyKind, "mothership" | "minion">;
  count: number;
  gap: number;
};

export type LevelPlan = {
  n: number;
  name: string;
  hue: number;
  boss: number; // mothership tier, 0 for none
  waves: Wave[];
  speed: number; // enemy speed multiplier
  fire: number; // enemy fire multiplier
  crateEvery: number; // seconds between surprise crates (on average)
};

export type Player = {
  x: number;
  y: number;
  hearts: number;
  bombs: number;
  inv: number; // seconds of invulnerability left
  fireCd: number;
  power: number; // 1–3 weapon level
  shield: number; // seconds of shield left
};

export type Enemy = {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  max: number;
  t: number;
  fireCd: number;
  /** Bombers: cloaked bombers can't be hit. */
  cloaked: boolean;
};

export type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  from: "p" | "e";
  dmg: number;
  /** Seconds of steering toward the player left (homing lasers). */
  homing: number;
  big: boolean;
};

export type Crate = { id: number; x: number; y: number; vy: number; t: number; kind: CrateKind };

export type Boss = {
  tier: number;
  stage: number; // 1–3; each stage brings a new shield and a new attack
  stages: number;
  shield: number;
  shieldMax: number;
  hullPerStage: number;
  entering: number; // seconds left of the entrance
};

export type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };

export type World = {
  levelIdx: number;
  plan: LevelPlan;
  phase: Phase;
  t: number;
  score: number;
  combo: number;
  comboT: number;
  kills: number;
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  crates: Crate[];
  sparks: Spark[];
  boss: Boss | null;
  queue: { kind: Wave["kind"]; at: number }[];
  crateCd: number;
  shake: number;
  flash: number;
  events: FxEvent[];
  nextId: number;
  rng: () => number;
  /** Total seconds played across levels, for the leaderboard check. */
  played: number;
  /** The kind of the last crate opened in this step, for the on-screen note. */
  lastCrate: CrateKind | null;
};

export type Input = {
  /** Where the ship is steered to (pointer), or null. */
  target: { x: number; y: number } | null;
  /** Keyboard direction, -1..1 on each axis. */
  dx: number;
  dy: number;
  /** True on the frame an EMP is fired. */
  bomb: boolean;
};

export const NO_INPUT: Input = { target: null, dx: 0, dy: 0, bomb: false };

/** A small, fast seeded random generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Levels ----------

const NAMES = [
  "Drone Dawn",
  "Neon Swarm",
  "Zig-Zag Alley",
  "Interceptor Rush",
  "Mothership Mk I",
  "Ghost Bombers",
  "Crossfire",
  "Static Storm",
  "Blackout Run",
  "Mothership Mk II",
  "Cyber Rain",
  "Phantom Wing",
  "Overclock",
  "Red Grid",
  "Mothership Mk III",
  "Void Lancers",
  "Hyperline",
  "Last Signal",
  "Event Horizon",
  "Mothership Omega",
];

const HUES = [
  285, 200, 320, 175, 0, 260, 30, 190, 240, 350, 160, 300, 45, 10, 330, 210, 120, 270, 220, 295,
];

/** The plan of level n (1–20): bosses on 5, 10, 15 and 20, mixed waves growing in between. */
export function levelPlan(n: number): LevelPlan {
  const lvl = Math.max(1, Math.min(LEVEL_COUNT, Math.floor(n)));
  const boss = lvl % 5 === 0 ? lvl / 5 : 0;
  const k = lvl - 1;
  const waves: Wave[] = [];
  if (!boss) {
    waves.push({
      kind: "drone",
      count: 8 + Math.round(k * 0.9),
      gap: Math.max(0.35, 0.9 - k * 0.025),
    });
    if (lvl >= 3)
      waves.push({
        kind: "interceptor",
        count: 3 + Math.round((lvl - 3) * 0.6),
        gap: Math.max(0.5, 1.1 - k * 0.03),
      });
    if (lvl >= 6)
      waves.push({
        kind: "bomber",
        count: 2 + Math.floor((lvl - 6) / 3),
        gap: Math.max(1.4, 2.6 - k * 0.05),
      });
  } else if (boss >= 2) {
    // Later motherships come with an escort.
    waves.push({ kind: "drone", count: 3 + boss, gap: 1.4 });
  }
  return {
    n: lvl,
    name: NAMES[lvl - 1]!,
    hue: HUES[lvl - 1]!,
    boss,
    waves,
    speed: 1 + k * 0.035,
    fire: 1 + k * 0.06,
    crateEvery: 26,
  };
}

export const LEVELS: LevelPlan[] = Array.from({ length: LEVEL_COUNT }, (_, i) => levelPlan(i + 1));

/** Spawn times of a level's waves, interleaved so kinds mix (sorted by time). */
export function spawnQueue(plan: LevelPlan): { kind: Wave["kind"]; at: number }[] {
  const out: { kind: Wave["kind"]; at: number }[] = [];
  plan.waves.forEach((w, wi) => {
    for (let i = 0; i < w.count; i++) out.push({ kind: w.kind, at: 1.2 + wi * 2.5 + i * w.gap });
  });
  return out.sort((a, b) => a.at - b.at);
}

// ---------- Scoring ----------

export const POINTS: Record<EnemyKind, number> = {
  drone: 100,
  interceptor: 150,
  bomber: 250,
  minion: 50,
  mothership: 5000,
};

export const MAX_COMBO = 5;
export const MINION_HOMING_SEC = 4;

/** Points for a kill at a combo level (1–5). */
export function killPoints(kind: EnemyKind, combo: number, tier = 1): number {
  const base = kind === "mothership" ? POINTS.mothership * Math.max(1, tier) : POINTS[kind];
  return base * Math.max(1, Math.min(MAX_COMBO, combo));
}

export function clearBonus(hearts: number, levelN: number): number {
  return 1000 + hearts * 500 + levelN * 100;
}

/**
 * The most a real run could score: every enemy at the top combo, every bonus, every crate.
 * The server refuses leaderboard scores above this, or from impossibly short runs.
 */
export function maxPlausibleScore(levelReached: number, seconds: number): number {
  const lv = Math.max(1, Math.min(LEVEL_COUNT, Math.floor(levelReached)));
  let total = 0;
  for (let n = 1; n <= lv; n++) {
    const p = levelPlan(n);
    for (const w of p.waves) total += w.count * killPoints(w.kind, MAX_COMBO);
    if (p.boss)
      total += killPoints("mothership", MAX_COMBO, p.boss) + 60 * killPoints("minion", MAX_COMBO);
    total += clearBonus(MAX_HEARTS, n);
  }
  // Crates and ambushes: at most one every few seconds of play.
  total += Math.ceil(Math.max(0, seconds) / 4) * (500 + 4 * killPoints("minion", MAX_COMBO));
  return total;
}

/** A level can't be finished faster than this (seconds), used for the leaderboard check. */
export function minSecondsFor(levelReached: number): number {
  let s = 0;
  for (let n = 1; n < Math.max(1, Math.min(LEVEL_COUNT, levelReached)); n++)
    s += levelPlan(n).boss ? 15 : 8;
  return s;
}

export function plausibleRun(score: number, levelReached: number, seconds: number): boolean {
  if (!Number.isFinite(score) || score < 0 || !Number.isInteger(score)) return false;
  if (!Number.isInteger(levelReached) || levelReached < 1 || levelReached > LEVEL_COUNT)
    return false;
  if (!Number.isFinite(seconds) || seconds < minSecondsFor(levelReached) || seconds > 6 * 3600)
    return false;
  return score <= maxPlausibleScore(levelReached, seconds);
}

// ---------- Boss ----------

export function bossStats(tier: number): { stages: number; shield: number; hull: number } {
  const t = Math.max(1, tier);
  return { stages: 3, shield: 30 + t * 22, hull: 40 + t * 30 };
}

/** Which attack the mothership uses in a shield stage. */
export function bossAttack(stage: number): "spread" | "homing" | "frenzy" {
  return stage <= 1 ? "spread" : stage === 2 ? "homing" : "frenzy";
}

// ---------- World ----------

function newPlayer(carry?: Pick<Player, "hearts" | "bombs" | "power">): Player {
  return {
    x: FIELD_W / 2,
    y: FIELD_H - 110,
    hearts: carry?.hearts ?? START_HEARTS,
    bombs: carry?.bombs ?? START_BOMBS,
    inv: 1.2,
    fireCd: 0,
    power: carry?.power ?? 1,
    shield: 0,
  };
}

export function createWorld(
  levelIdx = 0,
  seed = Date.now() & 0xffffffff,
  carry?: { player: Player; score: number; played: number },
): World {
  const plan = levelPlan(levelIdx + 1);
  const rng = seeded(seed);
  const w: World = {
    levelIdx: plan.n - 1,
    plan,
    phase: "play",
    t: 0,
    score: carry?.score ?? 0,
    combo: 1,
    comboT: 0,
    kills: 0,
    player: newPlayer(carry?.player),
    enemies: [],
    bullets: [],
    crates: [],
    sparks: [],
    boss: null,
    queue: spawnQueue(plan),
    crateCd: plan.crateEvery * (0.5 + rng()),
    shake: 0,
    flash: 0,
    events: [],
    nextId: 1,
    rng,
    played: carry?.played ?? 0,
    lastCrate: null,
  };
  if (plan.boss) spawnBoss(w, plan.boss);
  return w;
}

/** The next level's world, keeping hearts, bombs, weapon, score and time. */
export function nextLevel(w: World, seed?: number): World {
  return createWorld(w.levelIdx + 1, seed ?? Math.floor(w.rng() * 2 ** 31), {
    player: w.player,
    score: w.score,
    played: w.played,
  });
}

function spawnBoss(w: World, tier: number) {
  const s = bossStats(tier);
  w.boss = {
    tier,
    stage: 1,
    stages: s.stages,
    shield: s.shield,
    shieldMax: s.shield,
    hullPerStage: s.hull,
    entering: 2.5,
  };
  w.enemies.push({
    id: w.nextId++,
    kind: "mothership",
    x: FIELD_W / 2,
    y: -120,
    vx: 70 + tier * 10,
    vy: 0,
    r: 78,
    hp: s.hull * s.stages,
    max: s.hull * s.stages,
    t: 0,
    fireCd: 2.5,
    cloaked: false,
  });
  w.events.push("siren");
}

export function spawnEnemy(
  w: World,
  kind: Exclude<EnemyKind, "mothership">,
  x?: number,
  y?: number,
): Enemy {
  const sp = w.plan.speed;
  const r = w.rng;
  const base: Record<typeof kind, { r: number; hp: number; vy: number }> = {
    drone: { r: 16, hp: 1 + Math.floor(w.plan.n / 6), vy: 70 },
    interceptor: { r: 15, hp: 2 + Math.floor(w.plan.n / 8), vy: 140 },
    bomber: { r: 24, hp: 5 + Math.floor(w.plan.n / 5), vy: 45 },
    minion: { r: 10, hp: 1, vy: 120 },
  };
  const b = base[kind];
  const e: Enemy = {
    id: w.nextId++,
    kind,
    x: x ?? 40 + r() * (FIELD_W - 80),
    y: y ?? -30,
    vx: kind === "interceptor" ? (r() < 0.5 ? -1 : 1) * 170 * sp : (r() - 0.5) * 60,
    vy: b.vy * sp,
    r: b.r,
    hp: b.hp,
    max: b.hp,
    t: kind === "minion" ? 0 : r() * 3,
    fireCd: 1 + r() * 2,
    cloaked: false,
  };
  w.enemies.push(e);
  return e;
}

function burst(w: World, x: number, y: number, n: number, hue: number) {
  for (let i = 0; i < n; i++) {
    const a = w.rng() * Math.PI * 2;
    const s = 60 + w.rng() * 280;
    w.sparks.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.4 + w.rng() * 0.5,
      hue,
    });
  }
  if (w.sparks.length > 600) w.sparks.splice(0, w.sparks.length - 600);
}

function aimAt(fromX: number, fromY: number, toX: number, toY: number, speed: number) {
  const a = Math.atan2(toY - fromY, toX - fromX);
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
}

function enemyShot(
  w: World,
  x: number,
  y: number,
  vx: number,
  vy: number,
  extra: Partial<Bullet> = {},
) {
  w.bullets.push({ x, y, vx, vy, r: 5, from: "e", dmg: 1, homing: 0, big: false, ...extra });
}

function dist2(ax: number, ay: number, bx: number, by: number) {
  return (ax - bx) ** 2 + (ay - by) ** 2;
}

function hurtPlayer(w: World) {
  const p = w.player;
  if (p.inv > 0 || w.phase !== "play") return;
  if (p.shield > 0) {
    p.shield = 0;
    p.inv = 0.8;
    w.events.push("hit");
    burst(w, p.x, p.y, 16, 190);
    return;
  }
  p.hearts = Math.max(0, p.hearts - 1);
  p.inv = 1.6;
  p.power = Math.max(1, p.power - 1);
  w.shake = 0.45;
  w.combo = 1;
  w.events.push("playerHit");
  burst(w, p.x, p.y, 34, 280);
  if (p.hearts === 0) {
    w.phase = "over";
    w.events.push("gameOver");
  }
}

function addKill(w: World, e: Enemy) {
  w.combo = w.comboT > 0 ? Math.min(MAX_COMBO, w.combo + 1) : 1;
  w.comboT = 1.3;
  w.kills++;
  w.score += killPoints(e.kind, w.combo, w.boss?.tier ?? 1);
  const big = e.kind === "mothership" || e.kind === "bomber";
  w.events.push(big ? "bigExplode" : "explode");
  burst(
    w,
    e.x,
    e.y,
    e.kind === "mothership" ? 140 : big ? 40 : 20,
    e.kind === "mothership" ? 300 : w.plan.hue,
  );
  if (e.kind === "mothership") {
    w.shake = 1;
    w.flash = 0.6;
  }
  // Rarely, a wreck leaves a crate behind.
  if (e.kind !== "minion" && e.kind !== "mothership" && w.rng() < 0.035) dropCrate(w, e.x, e.y);
}

export function dropCrate(
  w: World,
  x = 40 + w.rng() * (FIELD_W - 80),
  y = -20,
  kind?: CrateKind,
): Crate {
  const roll = w.rng();
  const k: CrateKind =
    kind ??
    (roll < 0.25
      ? "ambush"
      : roll < 0.45
        ? "power"
        : roll < 0.65
          ? "shield"
          : roll < 0.83
            ? "bomb"
            : "heart");
  const c: Crate = { id: w.nextId++, x, y, vy: 70, t: 0, kind: k };
  w.crates.push(c);
  return c;
}

/** Opens a crate the player touched. Ambush crates are a trap: minions burst out around the ship. */
export function openCrate(w: World, c: Crate) {
  const p = w.player;
  w.score += 250;
  w.lastCrate = c.kind;
  if (c.kind === "ambush") {
    w.events.push("ambush");
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + w.rng();
      const m = spawnEnemy(
        w,
        "minion",
        p.x + Math.cos(a) * 150,
        Math.max(30, p.y + Math.sin(a) * 150),
      );
      m.fireCd = 0.6;
    }
    return;
  }
  w.events.push("crate");
  if (c.kind === "heart") p.hearts = Math.min(MAX_HEARTS, p.hearts + 1);
  else if (c.kind === "bomb") p.bombs = Math.min(MAX_BOMBS, p.bombs + 1);
  else if (c.kind === "power") p.power = Math.min(3, p.power + 1);
  else p.shield = 8;
}

/** EMP: wipes enemy fire, wrecks small craft, and knocks a chunk off a mothership's shield. */
export function fireEmp(w: World): boolean {
  const p = w.player;
  if (p.bombs <= 0 || w.phase !== "play") return false;
  p.bombs--;
  w.events.push("emp");
  w.shake = 0.6;
  w.flash = 0.5;
  w.bullets = w.bullets.filter((b) => b.from === "p");
  for (const e of w.enemies) {
    if (e.kind === "mothership") {
      if (w.boss && w.boss.entering <= 0) {
        if (w.boss.shield > 0)
          w.boss.shield = Math.max(0, w.boss.shield - Math.ceil(w.boss.shieldMax * 0.5));
        else e.hp -= Math.ceil(w.boss.hullPerStage * 0.25);
      }
    } else {
      e.hp -= 8;
      e.cloaked = false;
    }
  }
  return true;
}

function playerFire(w: World) {
  const p = w.player;
  const lanes = p.power === 1 ? [-7, 7] : p.power === 2 ? [-12, 0, 12] : [-16, -8, 0, 8, 16];
  for (const dx of lanes) {
    const spread = p.power === 3 ? dx * 6 : 0;
    w.bullets.push({
      x: p.x + dx,
      y: p.y - 20,
      vx: spread,
      vy: -720,
      r: 4,
      from: "p",
      dmg: 1,
      homing: 0,
      big: false,
    });
  }
  w.events.push("shoot");
}

function updateBoss(w: World, e: Enemy, dt: number) {
  const b = w.boss!;
  const p = w.player;
  if (b.entering > 0) {
    b.entering -= dt;
    e.y += (110 - e.y) * Math.min(1, dt * 2);
    return;
  }
  e.x += e.vx * dt;
  if (e.x < 90 || e.x > FIELD_W - 90) {
    e.vx = -e.vx;
    e.x = Math.max(90, Math.min(FIELD_W - 90, e.x));
  }
  e.y = 110 + Math.sin(e.t * 0.8) * 18;
  e.fireCd -= dt;
  const attack = bossAttack(b.stage);
  const rate = (attack === "frenzy" ? 0.9 : 1.3) / w.plan.fire;
  if (e.fireCd <= 0) {
    e.fireCd = rate;
    if (attack === "spread" || attack === "frenzy") {
      const n = attack === "frenzy" ? 9 : 7;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.17;
        enemyShot(w, e.x, e.y + 40, Math.cos(a) * 210, Math.sin(a) * 210);
      }
    }
    if (attack === "homing" || attack === "frenzy") {
      for (const side of [-1, 1]) {
        const v = aimAt(e.x + side * 60, e.y + 20, p.x, p.y, 190);
        enemyShot(w, e.x + side * 60, e.y + 20, v.vx, v.vy, { homing: 1.6, r: 6, big: true });
      }
      w.events.push("laser");
    }
    if (attack === "frenzy" || (attack === "homing" && w.rng() < 0.4)) {
      const minions = w.enemies.filter((m) => m.kind === "minion").length;
      if (minions < 6) {
        spawnEnemy(w, "minion", e.x - 50, e.y + 40);
        spawnEnemy(w, "minion", e.x + 50, e.y + 40);
      }
    }
  }
}

function updateEnemy(w: World, e: Enemy, dt: number) {
  const p = w.player;
  e.t += dt;
  if (e.kind === "mothership") return updateBoss(w, e, dt);
  if (e.kind === "drone") {
    e.x += (e.vx + Math.sin(e.t * 2.2) * 80) * dt;
    e.y += e.vy * dt;
  } else if (e.kind === "interceptor") {
    // Zig-zag: sharp turns every 0.55 s while diving.
    if (Math.floor(e.t / 0.55) !== Math.floor((e.t - dt) / 0.55)) e.vx = -e.vx;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  } else if (e.kind === "bomber") {
    // Stealth: cloaked for 1.6 s, then visible (and hittable) for 1.4 s.
    e.cloaked = e.y > 20 && e.t % 3 < 1.6;
    e.x += Math.sin(e.t * 0.7) * 50 * dt;
    e.y += (e.y < FIELD_H * 0.3 ? e.vy : e.vy * 0.25) * dt;
  } else {
    // Minions home in for a few seconds, then commit to a dive and leave the field,
    // so none can circle below the ship (out of reach of its shots) forever.
    if (e.t < MINION_HOMING_SEC) {
      const v = aimAt(e.x, e.y, p.x, p.y, 130 * w.plan.speed);
      e.vx += (v.vx - e.vx) * Math.min(1, dt * 2.5);
      e.vy += (v.vy - e.vy) * Math.min(1, dt * 2.5);
    } else {
      e.vx *= 1 - Math.min(1, dt * 2);
      e.vy = Math.max(e.vy, 0) + (260 - Math.max(e.vy, 0)) * Math.min(1, dt * 3);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
  if (e.x < e.r) {
    e.x = e.r;
    e.vx = Math.abs(e.vx);
  } else if (e.x > FIELD_W - e.r) {
    e.x = FIELD_W - e.r;
    e.vx = -Math.abs(e.vx);
  }
  e.fireCd -= dt;
  if (e.fireCd <= 0 && e.y > 0 && e.y < FIELD_H * 0.7) {
    const f = w.plan.fire;
    if (e.kind === "drone") {
      e.fireCd = (2.4 + w.rng() * 1.6) / f;
      enemyShot(w, e.x, e.y + 12, 0, 230);
    } else if (e.kind === "interceptor") {
      e.fireCd = (1.8 + w.rng()) / f;
      const v = aimAt(e.x, e.y, p.x, p.y, 260);
      enemyShot(w, e.x, e.y + 10, v.vx, v.vy);
    } else if (e.kind === "bomber" && !e.cloaked) {
      e.fireCd = 1.6 / f;
      enemyShot(w, e.x, e.y + 20, 0, 150, { r: 11, big: true });
    } else if (e.kind === "minion") e.fireCd = 99;
  }
  if (dist2(e.x, e.y, p.x, p.y) < (e.r + 14) ** 2 && w.phase === "play") {
    if (p.inv <= 0) {
      e.hp = 0;
      e.max = 0;
      addKill(w, e);
    }
    hurtPlayer(w);
  }
}

function damageEnemy(w: World, e: Enemy, dmg: number) {
  if (e.kind === "mothership" && w.boss) {
    const b = w.boss;
    if (b.entering > 0) return;
    if (b.shield > 0) {
      b.shield -= dmg;
      if (b.shield <= 0) {
        b.shield = 0;
        w.events.push("shieldDown");
        w.flash = 0.25;
      }
      return;
    }
    e.hp -= dmg;
    // Each lost third of the hull raises a new, stronger shield and a new attack.
    const stageNow = Math.min(b.stages, 1 + Math.floor((e.max - e.hp) / b.hullPerStage));
    if (stageNow > b.stage && e.hp > 0) {
      b.stage = stageNow;
      b.shieldMax = Math.round(b.shieldMax * 1.25);
      b.shield = b.shieldMax;
      w.events.push("siren");
      burst(w, e.x, e.y, 50, 190);
    }
    return;
  }
  e.hp -= dmg;
}

/** Advances the world by dt seconds. Events of this step are in w.events (cleared first). */
export function step(w: World, dt: number, input: Input = NO_INPUT): World {
  w.events = [];
  w.lastCrate = null;
  dt = Math.max(0, Math.min(0.05, dt));
  // Sparks and shake keep moving on the end screens.
  for (const s of w.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.96;
    s.vy *= 0.96;
    s.life -= dt;
  }
  w.sparks = w.sparks.filter((s) => s.life > 0);
  w.shake = Math.max(0, w.shake - dt);
  w.flash = Math.max(0, w.flash - dt);
  if (w.phase !== "play") return w;

  w.t += dt;
  w.played += dt;
  const p = w.player;

  // Ship movement: toward the pointer, or by keys.
  const speed = 460;
  if (input.target) {
    const tx = Math.max(18, Math.min(FIELD_W - 18, input.target.x));
    const ty = Math.max(FIELD_H * 0.3, Math.min(FIELD_H - 30, input.target.y));
    const k = Math.min(1, dt * 14);
    p.x += (tx - p.x) * k;
    p.y += (ty - p.y) * k;
  }
  if (input.dx || input.dy) {
    p.x += input.dx * speed * dt;
    p.y += input.dy * speed * dt;
  }
  p.x = Math.max(18, Math.min(FIELD_W - 18, p.x));
  p.y = Math.max(FIELD_H * 0.3, Math.min(FIELD_H - 30, p.y));
  p.inv = Math.max(0, p.inv - dt);
  p.shield = Math.max(0, p.shield - dt);
  w.comboT = Math.max(0, w.comboT - dt);
  if (w.comboT === 0) w.combo = 1;

  if (input.bomb) fireEmp(w);

  // Auto-fire.
  p.fireCd -= dt;
  if (p.fireCd <= 0) {
    p.fireCd = 0.15;
    playerFire(w);
  }

  // Spawning.
  while (w.queue.length && w.queue[0]!.at <= w.t) {
    if (w.enemies.filter((e) => e.kind !== "mothership").length >= 12) {
      // Too crowded: the due enemies wait half a second.
      for (const q of w.queue) if (q.at <= w.t) q.at = w.t + 0.5;
      break;
    }
    spawnEnemy(w, w.queue.shift()!.kind);
  }
  w.crateCd -= dt;
  if (w.crateCd <= 0) {
    w.crateCd = w.plan.crateEvery * (0.6 + w.rng() * 0.8);
    dropCrate(w);
  }

  for (const e of w.enemies) updateEnemy(w, e, dt);

  // Bullets.
  for (const b of w.bullets) {
    if (b.homing > 0) {
      b.homing -= dt;
      const want = aimAt(b.x, b.y, p.x, p.y, Math.hypot(b.vx, b.vy));
      b.vx += (want.vx - b.vx) * Math.min(1, dt * 2.2);
      b.vy += (want.vy - b.vy) * Math.min(1, dt * 2.2);
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.from === "p") {
      for (const e of w.enemies) {
        if (e.hp <= 0 || e.cloaked || b.dmg <= 0) continue;
        const hitR = e.kind === "mothership" ? e.r : e.r + b.r;
        if (dist2(b.x, b.y, e.x, e.y) < hitR * hitR) {
          damageEnemy(w, e, b.dmg);
          b.dmg = 0;
          w.events.push("hit");
          if (w.rng() < 0.3) burst(w, b.x, b.y, 2, 190);
        }
      }
    } else if (b.dmg > 0 && dist2(b.x, b.y, p.x, p.y) < (b.r + 9) ** 2) {
      b.dmg = 0;
      hurtPlayer(w);
    }
  }

  // Kills.
  for (const e of w.enemies)
    if (e.hp <= 0 && e.max > 0) {
      e.max = 0;
      addKill(w, e);
    }

  // Crates.
  for (const c of w.crates) {
    c.t += dt;
    c.y += c.vy * dt;
    c.x += Math.sin(c.t * 2) * 20 * dt;
    if (dist2(c.x, c.y, p.x, p.y) < 30 * 30 && w.phase === "play") {
      c.y = FIELD_H + 999;
      openCrate(w, c);
    }
  }

  const inField = (x: number, y: number, m: number) =>
    x > -m && x < FIELD_W + m && y > -m - 120 && y < FIELD_H + m;
  w.bullets = w.bullets.filter((b) => b.dmg > 0 && inField(b.x, b.y, 30));
  w.enemies = w.enemies.filter((e) => e.max > 0 && (e.kind === "mothership" || e.y < FIELD_H + 40));
  w.crates = w.crates.filter((c) => c.y < FIELD_H + 30);
  if (w.boss && !w.enemies.some((e) => e.kind === "mothership")) w.boss = null;

  // Level end.
  if (
    w.phase === "play" &&
    w.queue.length === 0 &&
    w.enemies.length === 0 &&
    (!w.plan.boss || w.boss === null)
  ) {
    w.score += clearBonus(p.hearts, w.plan.n);
    if (w.levelIdx >= LEVEL_COUNT - 1) {
      w.phase = "win";
      w.events.push("win");
    } else {
      w.phase = "clear";
      w.events.push("levelClear");
    }
  }
  return w;
}

/** Share of the level done, 0–1, for the progress bar. */
export function levelProgress(w: World): number {
  if (w.boss) {
    const e = w.enemies.find((x) => x.kind === "mothership");
    return e ? 1 - Math.max(0, e.hp) / e.max || 0 : 1;
  }
  const total = spawnQueue(w.plan).length;
  if (!total) return 1;
  const left = w.queue.length + w.enemies.filter((e) => e.kind !== "minion").length;
  return Math.max(0, Math.min(1, 1 - left / total));
}
