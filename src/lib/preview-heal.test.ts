import { expect, test } from "bun:test";
import { HEAL_MAX_FAILS, HEAL_SCRIPT, withHeal } from "./preview-heal";

/** Runs the hook in a fake window with a manual frame clock. */
function sandbox() {
  let queue: ((t: number) => void)[] = [];
  const posted: unknown[] = [];
  const win: Record<string, unknown> = {
    requestAnimationFrame: (cb: (t: number) => void) => {
      queue.push(cb);
      return queue.length;
    },
  };
  const parent = { postMessage: (m: unknown) => posted.push(m) };
  new Function("window", "parent", HEAL_SCRIPT)(win, parent);
  const tick = () => {
    const q = queue;
    queue = [];
    q.forEach((cb) => cb(0));
  };
  return {
    win: win as { requestAnimationFrame: (cb: (t: number) => void) => number },
    posted,
    tick,
    pending: () => queue.length,
  };
}

test("a frame that throws keeps its loop alive and reports healing once", () => {
  const s = sandbox();
  let frames = 0;
  const loop = () => {
    frames++;
    if (frames === 3 || frames === 5) throw new Error("boom");
    s.win.requestAnimationFrame(loop);
  };
  s.win.requestAnimationFrame(loop);
  for (let i = 0; i < 10; i++) s.tick();
  expect(frames).toBe(10);
  expect(s.pending()).toBe(1); // one loop, never doubled
  expect(s.posted).toEqual([{ __cravioHealed: 1 }]);
});

test("a loop that throws after scheduling is not doubled", () => {
  const s = sandbox();
  let frames = 0;
  const loop = () => {
    frames++;
    s.win.requestAnimationFrame(loop);
    if (frames === 2) throw new Error("late");
  };
  s.win.requestAnimationFrame(loop);
  for (let i = 0; i < 5; i++) s.tick();
  expect(s.pending()).toBe(1);
  expect(frames).toBe(5);
});

test("a loop that always fails is given up and reported as an error", () => {
  const s = sandbox();
  const loop = () => {
    throw new Error("always");
  };
  s.win.requestAnimationFrame(loop);
  for (let i = 0; i < HEAL_MAX_FAILS + 5; i++) s.tick();
  expect(s.pending()).toBe(0);
  expect(
    s.posted.some((m) => typeof (m as { __cravioError?: string }).__cravioError === "string"),
  ).toBe(true);
});

test("the hook goes after the doctype", () => {
  expect(withHeal("<!DOCTYPE html><html></html>").startsWith("<!DOCTYPE html><script>")).toBe(true);
  expect(withHeal("<div></div>").startsWith("<script>")).toBe(true);
});
