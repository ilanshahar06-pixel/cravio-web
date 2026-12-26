import { describe, expect, test } from "vitest";
import { MAX_ATTEMPTS, SCORES_KEY, SCORE_COPY, addAttempt, adoptLegacyBest, readScoreMessage, readScores, saveAttempt } from "./personal-scores";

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
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(SCORE_COPY[l].beat).toContain("{n}");
  });
});
