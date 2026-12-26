import { describe, expect, it } from "vitest";
import { AI_LIMITS, MemoryLimiter, checkDailyCount, checkWindow, limitErrorMessage, limitText, readLimitError, secondsToUtcMidnight } from "./ai-limits";

describe("AI limits", () => {
  const limit = { perMinute: 3, perDay: 5 };

  it("allows up to the per-minute limit, then asks to wait until the oldest drops out", () => {
    const now = 1_000_000;
    expect(checkWindow([now - 1000, now - 2000], now, limit)).toEqual({ ok: true });
    const r = checkWindow([now - 10_000, now - 2000, now - 1000], now, limit);
    expect(r).toEqual({ ok: false, reason: "minute", retryAfterSec: 50 });
  });

  it("enforces the daily cap over 24 hours", () => {
    const now = 100_000_000;
    const hits = [1, 2, 3, 4, 5].map((h) => now - h * 3_600_000);
    const r = checkWindow(hits, now, limit);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("day");
    expect(checkWindow(hits.map((t) => t - 86_400_000), now, limit)).toEqual({ ok: true });
  });

  it("the memory limiter counts per person and per feature", () => {
    const m = new MemoryLimiter();
    const now = 5_000_000;
    for (let i = 0; i < 3; i++) expect(m.take("u1", "advisory", now + i, limit).ok).toBe(true);
    expect(m.take("u1", "advisory", now + 10, limit).ok).toBe(false);
    expect(m.take("u2", "advisory", now + 10, limit).ok).toBe(true);
    expect(m.take("u1", "live", now + 10, limit).ok).toBe(true);
    expect(m.take("u1", "advisory", now + 61_000, limit).ok).toBe(true);
  });

  it("the memory limiter stays bounded", () => {
    const m = new MemoryLimiter(10);
    for (let i = 0; i < 50; i++) m.take(`u${i}`, "speech", 1000);
    expect((m as unknown as { hits: Map<string, number[]> }).hits.size).toBeLessThanOrEqual(10);
  });

  it("the shared daily count blocks past the cap and lets requests through when unknown", () => {
    expect(checkDailyCount(null, AI_LIMITS.advisory)).toEqual({ ok: true });
    expect(checkDailyCount(AI_LIMITS.advisory.perDay, AI_LIMITS.advisory)).toEqual({ ok: true });
    expect(checkDailyCount(AI_LIMITS.advisory.perDay + 1, AI_LIMITS.advisory).ok).toBe(false);
  });

  it("limit errors are tagged and shown in the person's language, never as raw text", () => {
    const msg = limitErrorMessage("minute");
    expect(readLimitError(msg)).toBe("minute");
    expect(readLimitError("something else")).toBeNull();
    expect(limitText(limitErrorMessage("day"), "he")).toContain("חצות");
    expect(limitText(msg, "es")).toContain("Espera");
    expect(limitText(msg, "fr")).toBeTruthy();
    expect(limitText("other error", "en")).toBeNull();
  });

  it("seconds to the next UTC midnight", () => {
    expect(secondsToUtcMidnight(new Date("2026-12-26T23:59:30Z"))).toBe(30);
  });
});
