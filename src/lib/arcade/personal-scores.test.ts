import { describe, expect, test } from "vitest";
import { MAX_ATTEMPTS, SCORES_KEY, SCORE_COPY, addAttempt, adoptLegacyBest, readLiveScoreMessage, readScoreMessage, readScores, saveAttempt, saveLiveBest } from "./personal-scores";

function mem(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("personal scores", () => {
  test("a first score above 0 is a new best; equal or lower is not", () => {
    let r = addAttempt({}, "snake", 0, 1);
    expect(r.newBest).toBe(false);
    r = addAttempt(r.book, "snake", 120, 2);
    expect(r.newBest).toBe(true);
    expect(r.previousBest).toBe(0);
    r = addAttempt(r.book, "snake", 120, 3);
    expect(r.newBest).toBe(false);
    r = addAttempt(r.book, "snake", 90, 4);
    expect(r.record.best).toBe(120);
    expect(r.record.bestAt).toBe(2);
    expect(r.record.attempts.map((a) => a.score)).toEqual([90, 120, 120, 0]);
  });
  test("only the last 10 attempts are kept, newest first", () => {
    let book = {};
    for (let i = 1; i <= 15; i++) book = addAttempt(book, "g", i, i).book;
    const rec = readScores(mem({ [SCORES_KEY]: JSON.stringify(book) })).g!;
    expect(rec.attempts).toHaveLength(MAX_ATTEMPTS);
    expect(rec.attempts[0]!.score).toBe(15);
    expect(rec.best).toBe(15);
  });
  test("bad input never breaks the book", () => {
    expect(readScores(mem({ [SCORES_KEY]: "not json" }))).toEqual({});
    expect(readScores(mem({ [SCORES_KEY]: "[1,2]" }))).toEqual({});
    expect(readScores(mem({ [SCORES_KEY]: JSON.stringify({ "bad id!": { best: 5 }, ok: { best: -3, attempts: [{ score: "x" }] } }) }))).toEqual({ ok: { best: 0, bestAt: null, attempts: [] } });
    expect(addAttempt({}, "g", Number.NaN).newBest).toBe(false);
    expect(addAttempt({}, "g", 12.9).record.best).toBe(12);
    expect(readScores(null)).toEqual({});
  });
  test("save, legacy best and frame messages", () => {
    const s = mem();
    expect(saveAttempt(s, "nsc", 500, 10).newBest).toBe(true);
    expect(readScores(s).nsc!.best).toBe(500);
    expect(adoptLegacyBest(s, "nsc", 900).best).toBe(900);
    expect(adoptLegacyBest(s, "nsc", 100).best).toBe(900);
    expect(readScoreMessage({ type: "cravio:score", score: 42 })).toBe(42);
    expect(readScoreMessage({ type: "other", score: 42 })).toBeNull();
    expect(readScoreMessage("cravio:score")).toBeNull();
    // A mid-run message is not a finished run, and the other way round.
    expect(readScoreMessage({ type: "cravio:score", score: 42, live: true })).toBeNull();
    expect(readLiveScoreMessage({ type: "cravio:score", score: 42, live: true })).toBe(42);
    expect(readLiveScoreMessage({ type: "cravio:score", score: 42 })).toBeNull();
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(SCORE_COPY[l].beat).toContain("{n}");
  });
  test("a best broken mid-run is saved at once, only when it beats the stored best", () => {
    const writes: string[] = [];
    const base = mem();
    const s = { getItem: base.getItem.bind(base), setItem: (k: string, v: string) => { writes.push(k); base.setItem(k, v); } };
    saveAttempt(s, "g", 100, 1);
    saveAttempt(s, "g", 40, 2);
    const before = writes.length;
    // Points below the best: nothing is written.
    for (const n of [10, 50, 99, 100]) expect(saveLiveBest(s, "g", n, 3).saved).toBe(false);
    expect(writes.length).toBe(before);
    // Each new best: one write to the same score book, best raised, attempts untouched.
    expect(saveLiveBest(s, "g", 120, 4)).toEqual({ saved: true, best: 120 });
    expect(saveLiveBest(s, "g", 130, 5)).toEqual({ saved: true, best: 130 });
    expect(writes.slice(before)).toEqual([SCORES_KEY, SCORES_KEY]);
    expect(readScores(s).g).toEqual({ best: 130, bestAt: 5, attempts: [{ score: 40, at: 2 }, { score: 100, at: 1 }] });
    // The run's end still records its attempt and keeps the best.
    const end = saveAttempt(s, "g", 130, 6);
    expect(end.record.best).toBe(130);
    expect(end.record.attempts.map((a) => a.score)).toEqual([130, 40, 100]);
    expect(saveLiveBest(s, "bad id!", 999).saved).toBe(false);
  });
});
