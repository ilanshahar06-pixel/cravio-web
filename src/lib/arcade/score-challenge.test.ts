import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  CHALLENGE_ALPHABET,
  CHALLENGE_COPY,
  CHALLENGE_TTL_DAYS,
  challengeExpiry,
  challengePlayHref,
  cleanChallengeScore,
  compareChallenge,
  generateChallengeCode,
  isChallengeCode,
  isChallengeExpired,
  marginText,
  normalizeChallengeCode,
} from "./score-challenge";

describe("challenge codes", () => {
  it("are 8 characters from an alphabet without look-alikes", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateChallengeCode();
      expect(code).toHaveLength(8);
      expect(isChallengeCode(code)).toBe(true);
    }
    expect(CHALLENGE_ALPHABET).not.toMatch(/[01ILO]/);
  });

  it("skip random bytes that would bias the alphabet", () => {
    // 248 is the first biased byte for a 31-letter alphabet (256 - 256 % 31).
    let calls = 0;
    const rnd = (n: number) => {
      calls++;
      return new Uint8Array(n).fill(calls === 1 ? 255 : 0);
    };
    expect(generateChallengeCode(rnd)).toBe("22222222");
    expect(calls).toBe(2);
  });

  it("are unique enough across many draws", () => {
    const seen = new Set(Array.from({ length: 2000 }, () => generateChallengeCode()));
    expect(seen.size).toBe(2000);
  });

  it("are read from links and typing, any case, spaces or dashes", () => {
    expect(normalizeChallengeCode("abcd-efgh")).toBe("ABCDEFGH");
    expect(normalizeChallengeCode(" 2345 6789 ")).toBe("23456789");
    expect(normalizeChallengeCode("ABCDEFG0")).toBeNull(); // 0 is not used
    expect(normalizeChallengeCode("ABC")).toBeNull();
    expect(normalizeChallengeCode("<script>")).toBeNull();
    expect(normalizeChallengeCode(12345678)).toBeNull();
  });
});

describe("challenge results", () => {
  it("win, tie or loss, with the margin in points", () => {
    expect(compareChallenge(1500, 1200)).toEqual({ result: "win", margin: 300 });
    expect(compareChallenge(1200, 1200)).toEqual({ result: "tie", margin: 0 });
    expect(compareChallenge(900, 1200)).toEqual({ result: "loss", margin: 300 });
    expect(compareChallenge(0, 0)).toEqual({ result: "tie", margin: 0 });
  });

  it("shows the margin in every core language", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = CHALLENGE_COPY[l];
      expect(marginText(c, { result: "win", margin: 12345 })).toContain("12,345");
      expect(marginText(c, { result: "loss", margin: 7 })).toContain("7");
      expect(marginText(c, { result: "tie", margin: 0 })).toBe(c.tie);
      expect(Object.keys(c).sort()).toEqual(Object.keys(CHALLENGE_COPY.en).sort());
    }
    expect(marginText(CHALLENGE_COPY.en, { result: "win", margin: 120 })).toBe("Won by 120");
    expect(marginText(CHALLENGE_COPY.he, { result: "loss", margin: 35 })).toBe("הפסד ב-35");
  });

  it("cleans scores", () => {
    expect(cleanChallengeScore(12.9)).toBe(12);
    expect(cleanChallengeScore(-1)).toBeNull();
    expect(cleanChallengeScore(Number.NaN)).toBeNull();
    expect(cleanChallengeScore("5")).toBeNull();
    expect(cleanChallengeScore(1e12)).toBe(1_000_000_000);
  });
});

describe("challenge expiry and links", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  it("lasts 7 days", () => {
    const exp = challengeExpiry(now);
    expect(exp).toBe("2027-01-05T12:00:00.000Z");
    expect(CHALLENGE_TTL_DAYS).toBe(7);
    expect(isChallengeExpired(exp, now)).toBe(false);
    expect(isChallengeExpired(exp, new Date("2027-01-05T12:00:00Z"))).toBe(true);
    expect(isChallengeExpired(null, now)).toBe(true);
    expect(isChallengeExpired("not a date", now)).toBe(true);
  });

  it("links to the right game with the code", () => {
    expect(challengePlayHref({ kind: "arcade", id: "neon-dash" }, "ABCDEFGH")).toBe("/arcade?play=neon-dash&challenge=ABCDEFGH");
    expect(challengePlayHref({ kind: "arcade", id: "neon-cyber-strike" }, "ABCDEFGH")).toBe("/arcade/flagship?challenge=ABCDEFGH");
    expect(challengePlayHref({ kind: "published", slug: "my-game" }, "ABCDEFGH")).toBe("/p/my-game?challenge=ABCDEFGH");
    expect(challengePlayHref({ kind: "published", slug: null }, "ABCDEFGH")).toBeNull();
  });
});

describe("score challenges migration", () => {
  const sql = readFileSync(new URL("../../../supabase/migrations/20261229110000_score_challenges.sql", import.meta.url), "utf8");
  it("enables RLS, grants reads without user ids, and writes only for the server", () => {
    expect(sql).toMatch(/ALTER TABLE public\.score_challenges ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/ALTER TABLE public\.score_challenge_attempts ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/REVOKE ALL ON public\.score_challenges FROM PUBLIC, anon, authenticated/);
    const grants = sql.match(/GRANT SELECT \(([^)]*)\) ON public\.score_challenge(s|_attempts)/g) ?? [];
    expect(grants).toHaveLength(2);
    for (const g of grants) expect(g).not.toMatch(/user_id/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
  });
  it("accepts exactly the codes the app makes", () => {
    const re = new RegExp(sql.match(/code ~ '([^']+)'/)![1]);
    for (let i = 0; i < 200; i++) expect(re.test(generateChallengeCode())).toBe(true);
    for (const ch of "01ILO") expect(re.test(`${ch}2345678`)).toBe(false);
  });
});
