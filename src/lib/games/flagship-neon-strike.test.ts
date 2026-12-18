import { describe, expect, test } from "bun:test";
import {
  FIELD_H,
  FIELD_W,
  LEVELS,
  LEVEL_COUNT,
  MAX_BOMBS,
  MAX_HEARTS,
  START_BOMBS,
  START_HEARTS,
  bossAttack,
  bossStats,
  clearBonus,
  createWorld,
  dropCrate,
  fireEmp,
  killPoints,
  levelPlan,
  levelProgress,
  maxPlausibleScore,
  minSecondsFor,
  nextLevel,
  openCrate,
  plausibleRun,
  seeded,
  spawnEnemy,
  spawnQueue,
  step,
  type World,
} from "./flagship-neon-strike";
import { FLAG_COPY } from "./flagship-copy";

/** Runs the world with an invulnerable pilot until the phase changes or time runs out. */
function runGod(w: World, maxSeconds: number, input = { target: null, dx: 0, dy: 0, bomb: false }) {
  for (let t = 0; t < maxSeconds && w.phase === "play"; t += 1 / 30) {
    w.player.inv = 5;
    // Follow the nearest enemy so shots land.
    const e = w.enemies.find((x) => !x.cloaked);
    step(w, 1 / 30, e ? { ...input, target: { x: e.x, y: FIELD_H - 120 } } : input);
  }
  return w;
}

describe("levels", () => {
  test("20 levels with motherships on 5, 10, 15, 20", () => {
    expect(LEVELS).toHaveLength(LEVEL_COUNT);
    expect(LEVELS.filter((l) => l.boss).map((l) => l.n)).toEqual([5, 10, 15, 20]);
    expect(levelPlan(5).boss).toBe(1);
    expect(levelPlan(20).boss).toBe(4);
    expect(levelPlan(99).n).toBe(20);
    expect(levelPlan(0).n).toBe(1);
  });
  test("enemy types arrive in order: drones, then interceptors, then stealth bombers", () => {
    expect(levelPlan(1).waves.map((w) => w.kind)).toEqual(["drone"]);
    expect(levelPlan(3).waves.map((w) => w.kind)).toEqual(["drone", "interceptor"]);
    expect(levelPlan(6).waves.map((w) => w.kind)).toEqual(["drone", "interceptor", "bomber"]);
  });
  test("difficulty grows", () => {
    const count = (n: number) => spawnQueue(levelPlan(n)).length;
    expect(count(19)).toBeGreaterThan(count(1));
    expect(levelPlan(19).speed).toBeGreaterThan(levelPlan(1).speed);
    expect(levelPlan(19).fire).toBeGreaterThan(levelPlan(1).fire);
  });
  test("spawn queue is sorted by time", () => {
    const q = spawnQueue(levelPlan(12));
    for (let i = 1; i < q.length; i++) expect(q[i]!.at).toBeGreaterThanOrEqual(q[i - 1]!.at);
  });
});

describe("world", () => {
  test("starts with 3 hearts and 3 EMP bombs", () => {
    const w = createWorld(0, 1);
    expect(w.player.hearts).toBe(START_HEARTS);
    expect(w.player.bombs).toBe(START_BOMBS);
    expect(START_HEARTS).toBe(3);
    expect(START_BOMBS).toBe(3);
  });
  test("same seed, same game", () => {
    const a = runGod(createWorld(2, 42), 8);
    const b = runGod(createWorld(2, 42), 8);
    expect(a.score).toBe(b.score);
    expect(a.enemies.length).toBe(b.enemies.length);
  });
  test("a level can be cleared, and the next keeps score, hearts and bombs", () => {
    const w = runGod(createWorld(0, 7), 120);
    expect(w.phase).toBe("clear");
    expect(w.score).toBeGreaterThan(clearBonus(0, 1));
    expect(levelProgress(w)).toBe(1);
    w.player.bombs = 2;
    const n = nextLevel(w, 3);
    expect(n.plan.n).toBe(2);
    expect(n.score).toBe(w.score);
    expect(n.player.bombs).toBe(2);
    expect(n.phase).toBe("play");
  });
  test("losing three hearts ends the game", () => {
    const w = createWorld(0, 9);
    for (let i = 0; i < 3; i++) {
      w.player.inv = 0;
      w.player.shield = 0;
      w.bullets.push({
        x: w.player.x,
        y: w.player.y,
        vx: 0,
        vy: 0,
        r: 5,
        from: "e",
        dmg: 1,
        homing: 0,
        big: false,
      });
      step(w, 1 / 60);
    }
    expect(w.player.hearts).toBe(0);
    expect(w.phase).toBe("over");
    expect(w.events).toContain("gameOver");
  });
  test("interceptors zig-zag", () => {
    const w = createWorld(3, 5);
    w.queue = [];
    const e = spawnEnemy(w, "interceptor", 240, 100);
    const vx0 = Math.sign(e.vx);
    let flipped = false;
    for (let i = 0; i < 40; i++) {
      w.player.inv = 5;
      step(w, 1 / 30);
      if (Math.sign(e.vx) !== vx0) flipped = true;
    }
    expect(flipped).toBe(true);
  });
  test("stealth bombers cloak and can't be hit while cloaked", () => {
    const w = createWorld(5, 5);
    w.queue = [];
    const e = spawnEnemy(w, "bomber", 240, 100);
    e.t = 0.2;
    w.player.inv = 5;
    step(w, 1 / 60);
    expect(e.cloaked).toBe(true);
    const hp = e.hp;
    w.bullets.push({
      x: e.x,
      y: e.y,
      vx: 0,
      vy: 0,
      r: 4,
      from: "p",
      dmg: 1,
      homing: 0,
      big: false,
    });
    step(w, 1 / 60);
    expect(e.hp).toBe(hp);
    e.t = 2;
    step(w, 1 / 60);
    expect(e.cloaked).toBe(false);
  });
});

describe("mothership", () => {
  test("arrives with a siren and a shield that must fall before the hull takes damage", () => {
    const w = createWorld(4, 11);
    expect(w.boss?.tier).toBe(1);
    expect(w.events).toContain("siren");
    const boss = w.enemies.find((e) => e.kind === "mothership")!;
    for (let i = 0; i < 90; i++) step(w, 1 / 30, { target: null, dx: 0, dy: 0, bomb: false });
    expect(w.boss!.entering).toBeLessThanOrEqual(0);
    const hp = boss.hp;
    w.bullets.push({
      x: boss.x,
      y: boss.y,
      vx: 0,
      vy: 0,
      r: 4,
      from: "p",
      dmg: 5,
      homing: 0,
      big: false,
    });
    step(w, 1 / 60);
    expect(boss.hp).toBe(hp);
    expect(w.boss!.shield).toBeLessThan(w.boss!.shieldMax);
  });
  test("three shield stages with new attacks: spread, homing lasers, frenzy with minions", () => {
    expect([1, 2, 3].map(bossAttack)).toEqual(["spread", "homing", "frenzy"]);
    expect(bossStats(1).stages).toBe(3);
    const w = createWorld(4, 3);
    const boss = w.enemies.find((e) => e.kind === "mothership")!;
    w.boss!.entering = 0;
    w.boss!.shield = 0;
    boss.y = 110;
    // Take a third of the hull: a new, stronger shield comes up.
    w.bullets.push({
      x: boss.x,
      y: boss.y,
      vx: 0,
      vy: 0,
      r: 4,
      from: "p",
      dmg: w.boss!.hullPerStage,
      homing: 0,
      big: false,
    });
    const before = w.boss!.shieldMax;
    step(w, 1 / 60);
    expect(w.boss!.stage).toBe(2);
    expect(w.boss!.shield).toBeGreaterThan(before);
    expect(w.events).toContain("siren");
    // Stage 2 fires homing lasers.
    boss.fireCd = 0;
    w.player.inv = 5;
    step(w, 1 / 60);
    expect(w.bullets.some((b) => b.from === "e" && b.homing > 0)).toBe(true);
    // Stage 3 brings minions.
    w.boss!.stage = 3;
    boss.fireCd = 0;
    step(w, 1 / 60);
    expect(w.enemies.some((e) => e.kind === "minion")).toBe(true);
  });
  test("homing lasers steer toward the ship", () => {
    const w = createWorld(0, 1);
    w.queue = [];
    w.player.x = 400;
    w.bullets.push({
      x: 100,
      y: 300,
      vx: 0,
      vy: 190,
      r: 6,
      from: "e",
      dmg: 1,
      homing: 1.5,
      big: true,
    });
    for (let i = 0; i < 10; i++) step(w, 1 / 30);
    expect(w.bullets[0]?.vx ?? 1).toBeGreaterThan(0);
  });
  test("can be beaten, worth a big bonus", () => {
    const w = createWorld(4, 21);
    const start = w.score;
    runGod(w, 400);
    expect(w.phase).toBe("clear");
    expect(w.boss).toBeNull();
    expect(w.score - start).toBeGreaterThanOrEqual(killPoints("mothership", 1, 1));
  });
});

describe("EMP and crates", () => {
  test("EMP clears enemy fire, wrecks small craft, costs a bomb", () => {
    const w = createWorld(0, 2);
    w.queue = [];
    spawnEnemy(w, "drone", 200, 200);
    w.bullets.push({ x: 10, y: 10, vx: 0, vy: 0, r: 5, from: "e", dmg: 1, homing: 0, big: false });
    expect(fireEmp(w)).toBe(true);
    expect(w.player.bombs).toBe(START_BOMBS - 1);
    expect(w.bullets.filter((b) => b.from === "e")).toHaveLength(0);
    step(w, 1 / 60);
    expect(w.enemies).toHaveLength(0);
    expect(w.events).toContain("explode");
  });
  test("no EMP without bombs", () => {
    const w = createWorld(0, 2);
    w.player.bombs = 0;
    expect(fireEmp(w)).toBe(false);
  });
  test("EMP knocks half off a mothership shield", () => {
    const w = createWorld(9, 2);
    w.boss!.entering = 0;
    const max = w.boss!.shieldMax;
    fireEmp(w);
    expect(w.boss!.shield).toBe(max - Math.ceil(max * 0.5));
  });
  test("crates give hearts, bombs, power and shields, within limits", () => {
    const w = createWorld(0, 4);
    w.player.hearts = 2;
    openCrate(w, dropCrate(w, 0, 0, "heart"));
    expect(w.player.hearts).toBe(3);
    openCrate(w, dropCrate(w, 0, 0, "heart"));
    expect(w.player.hearts).toBe(MAX_HEARTS);
    for (let i = 0; i < 5; i++) openCrate(w, dropCrate(w, 0, 0, "bomb"));
    expect(w.player.bombs).toBe(MAX_BOMBS);
    for (let i = 0; i < 5; i++) openCrate(w, dropCrate(w, 0, 0, "power"));
    expect(w.player.power).toBe(3);
    openCrate(w, dropCrate(w, 0, 0, "shield"));
    expect(w.player.shield).toBeGreaterThan(0);
    expect(w.lastCrate).toBe("shield");
  });
  test("an ambush crate springs minions around the ship", () => {
    const w = createWorld(0, 4);
    w.queue = [];
    openCrate(w, dropCrate(w, 0, 0, "ambush"));
    expect(w.events).toContain("ambush");
    expect(w.enemies.filter((e) => e.kind === "minion")).toHaveLength(4);
  });
  test("a shield takes one hit instead of a heart", () => {
    const w = createWorld(0, 4);
    w.player.inv = 0;
    w.player.shield = 5;
    w.bullets.push({
      x: w.player.x,
      y: w.player.y,
      vx: 0,
      vy: 0,
      r: 5,
      from: "e",
      dmg: 1,
      homing: 0,
      big: false,
    });
    step(w, 1 / 60);
    expect(w.player.hearts).toBe(START_HEARTS);
    expect(w.player.shield).toBe(0);
  });
  test("crates show up now and then, and are rare", () => {
    const w = createWorld(1, 8);
    let seen = 0;
    const ids = new Set<number>();
    for (let t = 0; t < 120; t += 1 / 30) {
      w.player.inv = 5;
      w.phase = "play";
      step(w, 1 / 30);
      for (const c of w.crates)
        if (!ids.has(c.id)) {
          ids.add(c.id);
          seen++;
        }
    }
    expect(seen).toBeGreaterThan(0);
    expect(seen).toBeLessThan(15);
  });
});

describe("scoring and leaderboard check", () => {
  test("combo multiplies, capped at 5", () => {
    expect(killPoints("drone", 1)).toBe(100);
    expect(killPoints("drone", 3)).toBe(300);
    expect(killPoints("drone", 9)).toBe(500);
    expect(killPoints("mothership", 1, 2)).toBe(10000);
  });
  test("a real run passes; impossible ones fail", () => {
    const w = runGod(createWorld(0, 13), 120);
    expect(plausibleRun(w.score, 1, Math.max(w.played, minSecondsFor(1)))).toBe(true);
    expect(plausibleRun(maxPlausibleScore(3, 200) + 1, 3, 200)).toBe(false);
    expect(plausibleRun(5000, 20, 30)).toBe(false); // level 20 in 30 seconds
    expect(plausibleRun(-1, 1, 10)).toBe(false);
    expect(plausibleRun(10.5, 1, 10)).toBe(false);
    expect(plausibleRun(100, 21, 9999)).toBe(false);
    expect(maxPlausibleScore(20, 3600)).toBeGreaterThan(maxPlausibleScore(5, 600));
  });
});

describe("misc", () => {
  test("seeded random is deterministic and in range", () => {
    const a = seeded(5);
    const b = seeded(5);
    for (let i = 0; i < 50; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  test("the ship stays on the field", () => {
    const w = createWorld(0, 1);
    for (let i = 0; i < 120; i++) step(w, 1 / 30, { target: null, dx: 1, dy: -1, bomb: false });
    expect(w.player.x).toBeLessThanOrEqual(FIELD_W);
    expect(w.player.y).toBeGreaterThanOrEqual(FIELD_H * 0.3);
  });
  test("copy in five languages", () => {
    const keys = Object.keys(FLAG_COPY.he).sort();
    for (const l of ["en", "ar", "ru", "es"] as const)
      expect(Object.keys(FLAG_COPY[l]).sort()).toEqual(keys);
    for (const l of Object.values(FLAG_COPY))
      for (const v of Object.values(l))
        expect(typeof v === "string" ? v.length : Object.keys(v).length).toBeGreaterThan(0);
  });
});
