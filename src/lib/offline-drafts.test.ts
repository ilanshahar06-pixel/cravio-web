import { describe, expect, test } from "vitest";
import { DRAFT_COPY, MAX_DRAFT_COUNT, draftScope, draftToOffer, dropDraft, isOnline, keepDraft, pruneDrafts } from "./offline-drafts";
import { readDraft } from "@/lib/time-machine/offline";

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
  };
}

describe("offline drafts", () => {
  test("one scope per page", () => {
    expect(draftScope("home")).toBe("/");
    expect(draftScope("advisory")).toBe("/advisory");
    expect(draftScope("build", "abc-123")).toBe("/build/abc-123");
    expect(draftScope("build", "../x?y")).toBe("/build/xy");
  });
  test("online detection defaults to online", () => {
    expect(isOnline({ onLine: false })).toBe(false);
    expect(isOnline({ onLine: true })).toBe(true);
    expect(isOnline(undefined)).toBe(true);
  });
  test("offered only when different, cleared after send", () => {
    const s = mem();
    keepDraft(s, "/", "make a snake game", 1000);
    expect(draftToOffer(s, "/", "", 2000)).toBe("make a snake game");
    expect(draftToOffer(s, "/", " make a snake game ", 2000)).toBeNull();
    dropDraft(s, "/");
    expect(draftToOffer(s, "/", "", 2000)).toBeNull();
    keepDraft(s, "/advisory", "   ");
    expect(s.length).toBe(0);
  });
  test("size caps: one draft, count and total", () => {
    const s = mem();
    keepDraft(s, "/", "x".repeat(50_000), 1);
    expect(readDraft(s, "/", 2).length).toBe(20_000);
    for (let i = 0; i < 30; i++) keepDraft(s, `/build/p${i}`, `idea ${i}`, 100 + i);
    expect(s.length).toBeLessThanOrEqual(MAX_DRAFT_COUNT);
    expect(readDraft(s, "/build/p29", 200)).toBe("idea 29");
    expect(readDraft(s, "/build/p0", 200)).toBe("");
    const big = mem();
    for (let i = 0; i < 8; i++) keepDraft(big, `/build/b${i}`, "y".repeat(19_000), i + 1);
    pruneDrafts(big);
    let total = 0;
    for (let i = 0; i < big.length; i++) total += (big.getItem(big.key(i)!) ?? "").length;
    expect(total).toBeLessThanOrEqual(100_000);
    expect(readDraft(big, "/build/b7", 10)).not.toBe("");
  });
  test("copy in five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(DRAFT_COPY[l].restore).toBeTruthy();
  });
});
