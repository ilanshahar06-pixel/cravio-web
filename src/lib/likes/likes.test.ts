import { describe, expect, test } from "bun:test";
import { LIKES_COPY, LOCAL_LIKES, gameKey, isLikeKey, mergeLikes, projectKey, readLocalLikes, toggleLike, writeLocalLikes } from "./likes";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("arcade hearts", () => {
  test("keys", () => {
    expect(isLikeKey(gameKey("neon-drift"))).toBe(true);
    expect(isLikeKey(projectKey("123e4567-e89b-12d3-a456-426614174000"))).toBe(true);
    expect(isLikeKey("p:not-a-uuid")).toBe(false);
    expect(isLikeKey("x:1")).toBe(false);
  });
  test("toggle moves the count at once and never below zero", () => {
    const k = gameKey("a");
    let s = toggleLike({ mine: new Set(), counts: { [k]: 4 } }, k);
    expect(s.mine.has(k)).toBe(true);
    expect(s.counts[k]).toBe(5);
    s = toggleLike(s, k);
    expect(s.mine.has(k)).toBe(false);
    expect(s.counts[k]).toBe(4);
    expect(toggleLike({ mine: new Set([k]), counts: { [k]: 0 } }, k).counts[k]).toBe(0);
  });
  test("local storage round trip ignores junk", () => {
    const st = mem();
    writeLocalLikes(st, [gameKey("a"), "bad" as never]);
    expect([...readLocalLikes(st)]).toEqual([gameKey("a")]);
    st.m.set(LOCAL_LIKES, "{oops");
    expect(readLocalLikes(st).size).toBe(0);
    expect(readLocalLikes(null).size).toBe(0);
  });
  test("merge server and device hearts", () => {
    expect([...mergeLikes([gameKey("a")], [gameKey("a"), gameKey("b")])].sort()).toEqual([gameKey("a"), gameKey("b")]);
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(LIKES_COPY.en).sort();
    for (const c of Object.values(LIKES_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});
