import { describe, expect, test } from "bun:test";
import {
  REFERRAL_COPY, clearReferral, inviterReward, loadReferral, makeReferralCode, milestoneProgress,
  normalizeReferralCode, refFromSearch, referralLink, rewardDaysFor, saveReferral,
} from "./referral";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("referral codes", () => {
  test("new codes are 8 readable characters and valid", () => {
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const codes = new Set(Array.from({ length: 500 }, () => makeReferralCode(rand)));
    expect(codes.size).toBeGreaterThan(495);
    for (const c of codes) {
      expect(c).toHaveLength(8);
      expect(c).not.toMatch(/[01OIL]/);
      expect(normalizeReferralCode(c)).toBe(c);
    }
    expect(makeReferralCode(() => 0.999999)).toBe("99999999");
  });
  test("normalizes what people type and rejects junk", () => {
    expect(normalizeReferralCode(" ab3k-7mnp ")).toBe("AB3K7MNP");
    expect(normalizeReferralCode("abc")).toBeNull();
    expect(normalizeReferralCode("ABCDEFG0")).toBeNull();
    expect(normalizeReferralCode("<script>")).toBeNull();
    expect(normalizeReferralCode(42)).toBeNull();
  });
});

describe("rewards", () => {
  test("a week per friend, a month on every 5th", () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(rewardDaysFor)).toEqual([7, 7, 7, 7, 30, 7, 30]);
  });
  const now = new Date("2026-12-22T00:00:00Z");
  test("free inviter gets Pro from now", () => {
    const r = inviterReward({ isPro: false, plan: "free", proUntil: null }, 7, now);
    expect(r).toEqual({ kind: "pro", plan: "creator", until: "2026-12-29T00:00:00.000Z", days: 7 });
  });
  test("a running gift of Pro is extended from its end", () => {
    const r = inviterReward({ isPro: true, plan: "creator", proUntil: "2026-12-25T00:00:00Z" }, 7, now);
    expect(r).toMatchObject({ kind: "pro", plan: "creator", until: "2027-01-01T00:00:00.000Z" });
  });
  test("an expired gift starts again from now", () => {
    const r = inviterReward({ isPro: false, plan: "creator", proUntil: "2026-12-01T00:00:00Z" }, 7, now);
    expect(r).toMatchObject({ kind: "pro", until: "2026-12-29T00:00:00.000Z" });
  });
  test("a paid plan without an end date gets 5 credits a day instead", () => {
    expect(inviterReward({ isPro: true, plan: "studio", proUntil: null }, 7, now)).toEqual({ kind: "credits", credits: 35, days: 7 });
  });
  test("progress to the next month", () => {
    expect(milestoneProgress(0)).toEqual({ toNext: 5, pct: 0 });
    expect(milestoneProgress(3)).toEqual({ toNext: 2, pct: 0.6 });
    expect(milestoneProgress(5)).toEqual({ toNext: 5, pct: 0 });
  });
});

describe("invite link", () => {
  test("link and reading it back", () => {
    const link = referralLink("AB3K7MNP");
    expect(link).toBe("https://cravio-web.lovable.app/join?ref=AB3K7MNP");
    expect(refFromSearch(new URL(link).search)).toBe("AB3K7MNP");
    expect(refFromSearch({ ref: "ab3k7mnp" })).toBe("AB3K7MNP");
    expect(refFromSearch("?ref=bad!")).toBeNull();
  });
  test("kept until sign-up, for 30 days", () => {
    const s = memory();
    const t0 = Date.parse("2026-12-01T00:00:00Z");
    saveReferral("ab3k7mnp", s, t0);
    expect(loadReferral(s, t0 + 86_400_000, "")).toBe("AB3K7MNP");
    expect(loadReferral(s, t0 + 31 * 86_400_000, "")).toBeNull();
    clearReferral(s);
    expect(loadReferral(s, t0, "")).toBeNull();
    expect(loadReferral(s, t0, "a=1; cravio_ref=XY7K9MNP")).toBe("XY7K9MNP");
  });
  test("copy in 5 languages with the link placeholder", () => {
    const keys = Object.keys(REFERRAL_COPY.en).sort();
    for (const c of Object.values(REFERRAL_COPY)) {
      expect(Object.keys(c).sort()).toEqual(keys);
      expect(c.shareText).toContain("{link}");
    }
  });
});

describe("invited friend's Mystery Box", () => {
  test("always a real prize, never the smallest", async () => {
    const { drawGuaranteedPrize } = await import("./tools/mystery");
    for (let r = 0; r < 1; r += 0.01) expect(drawGuaranteedPrize(r).id).not.toBe("credits5");
    expect(drawGuaranteedPrize(0).id).toBe("credits10");
  });
});
