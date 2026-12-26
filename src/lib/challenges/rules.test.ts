import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { nextReset as hallReset } from "@/lib/prestige/hall";
import { canEnter, canVote, CHALLENGE_COPY, CHALLENGE_THEMES, championId, countdownParts, nextReset, rankEntries, themeForWeek, weekKey } from "./rules";

describe("challenge week", () => {
  test("weeks start Sunday 00:00 UTC", () => {
    expect(weekKey(new Date("2026-12-25T12:00:00Z"))).toBe("2026-12-20"); // Friday → Sunday before
    expect(weekKey(new Date("2026-12-20T00:00:00Z"))).toBe("2026-12-20");
    expect(weekKey(new Date("2026-12-19T23:59:59Z"))).toBe("2026-12-13");
    expect(nextReset(new Date("2026-12-25T12:00:00Z")).toISOString()).toBe("2026-12-27T00:00:00.000Z");
  });
  test("the same reset as the Arcade's Top 5", () => {
    for (const iso of ["2026-12-25T12:00:00Z", "2026-12-20T00:00:01Z", "2027-01-02T23:00:00Z"]) {
      const now = new Date(iso);
      expect(nextReset(now).getTime()).toBe(hallReset(now.getTime()));
    }
  });
  test("countdown parts", () => {
    expect(countdownParts(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toEqual({ d: 2, h: 3, m: 4, s: 5 });
    expect(countdownParts(-5000)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });
  test("a built-in theme every week, rotating", () => {
    const a = themeForWeek("2026-12-20");
    const b = themeForWeek("2026-12-27");
    expect(CHALLENGE_THEMES).toContain(a);
    expect(a).not.toBe(b);
    expect(themeForWeek("2026-12-20")).toBe(a);
  });
});

describe("entering", () => {
  const base = { userId: "u1", ownerId: "u1", published: true, alreadyEntered: false, endsAt: new Date("2026-12-27T00:00:00Z"), now: new Date("2026-12-25T00:00:00Z") };
  test("your own published creation, once, while it runs", () => {
    expect(canEnter(base)).toBe("ok");
    expect(canEnter({ ...base, userId: null })).toBe("signIn");
    expect(canEnter({ ...base, ownerId: "u2" })).toBe("notOwner");
    expect(canEnter({ ...base, published: false })).toBe("notPublished");
    expect(canEnter({ ...base, alreadyEntered: true })).toBe("alreadyEntered");
    expect(canEnter({ ...base, now: new Date("2026-12-27T00:00:00Z") })).toBe("closed");
  });
});

describe("voting", () => {
  const base = { voterId: "v", entryOwnerId: "o", alreadyVoted: false, votingOpen: true };
  test("no self votes, no duplicates, only while open", () => {
    expect(canVote(base)).toBe("ok");
    expect(canVote({ ...base, voterId: null })).toBe("signIn");
    expect(canVote({ ...base, voterId: "o" })).toBe("self");
    expect(canVote({ ...base, alreadyVoted: true })).toBe("duplicate");
    expect(canVote({ ...base, votingOpen: false })).toBe("votingClosed");
  });
  test("ranking and the Champion Crown", () => {
    const e = [
      { id: "a", votes: 3, createdAt: "2026-12-21T10:00:00Z" },
      { id: "b", votes: 5, createdAt: "2026-12-22T10:00:00Z" },
      { id: "c", votes: 5, createdAt: "2026-12-21T09:00:00Z" },
    ];
    expect(rankEntries(e).map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(championId(e)).toBe("c");
    expect(championId([{ id: "z", votes: 0, createdAt: "2026-12-21T00:00:00Z" }])).toBeNull();
    expect(championId([])).toBeNull();
  });
  test("copy in 5 languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const t of CHALLENGE_THEMES) expect(CHALLENGE_COPY[l].themes[t].title.length).toBeGreaterThan(2);
  });
});

describe("challenge migration", () => {
  const sql = readFileSync(new URL("../../../supabase/migrations/20261225090000_weekly_challenges.sql", import.meta.url), "utf8");
  test("tables, RLS, unique constraints, guards and grants", () => {
    for (const t of ["arcade_challenges", "challenge_entries", "challenge_votes"]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS public.${t}`);
      expect(sql).toContain(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY`);
    }
    expect(sql).toContain("UNIQUE (challenge_id, project_id)");
    expect(sql).toContain("PRIMARY KEY (entry_id, voter_id)");
    expect(sql).toContain("cannot vote for your own entry");
    expect(sql).toMatch(/WITH CHECK \(voter_id = auth\.uid\(\)\)/);
    expect(sql).toMatch(/GRANT SELECT, INSERT, DELETE ON public\.challenge_entries, public\.challenge_votes TO authenticated/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*arcade_challenges[^;]*TO (anon|authenticated)/);
    // Who voted for whom stays private: votes are readable only by the voter, never by anon.
    expect(sql).toContain('CREATE POLICY "read own votes" ON public.challenge_votes FOR SELECT TO authenticated USING (voter_id = auth.uid())');
    expect(sql).not.toMatch(/GRANT SELECT[^;]*challenge_votes[^;]*TO anon/);
    expect(sql).toMatch(/"remove own vote"[\s\S]*c\.voting_open AND now\(\) < c\.ends_at/);
  });
});

describe("challenges: hardening", () => {
  test("errors are typed codes; anything unknown is a friendly failure", async () => {
    const { challengeErrorCode, challengeDbError, challengeErrorText, CHALLENGE_COPY } = await import("./rules");
    expect(challengeErrorCode("self")).toBe("self");
    expect(challengeErrorCode("CHALLENGES_NOT_READY")).toBe("notReady");
    expect(challengeErrorCode('relation "challenge_votes" violates…')).toBe("failed");
    expect(challengeDbError({ code: "42P01", message: "x" })).toBe("notReady");
    expect(challengeDbError({ message: 'relation "public.arcade_challenges" does not exist' })).toBe("notReady");
    expect(challengeDbError({ message: "cannot vote for your own entry" })).toBe("self");
    expect(challengeDbError({ message: "duplicate key value" })).toBe("duplicate");
    expect(challengeDbError({ message: "duplicate key value" }, "alreadyEntered")).toBe("alreadyEntered");
    expect(challengeDbError({ message: "challenge has ended" })).toBe("closed");
    for (const lang of ["he", "en", "ar", "ru", "es"] as const)
      for (const code of ["self", "duplicate", "notReady", "notFound", "failed", "closed"] as const) {
        const t = challengeErrorText(code, CHALLENGE_COPY[lang]);
        expect(t).toBeTruthy();
        expect(t).not.toMatch(/relation|challenge_|duplicate key|Error/);
      }
  });
  test("self-votes are refused even when voting is open; votes count in full", async () => {
    const { canVote, rankEntries, championId } = await import("./rules");
    expect(canVote({ voterId: "a", entryOwnerId: "a", alreadyVoted: false, votingOpen: true })).toBe("self");
    const many = Array.from({ length: 2500 }, (_, i) => ({ id: `e${i % 3}`, votes: 0, createdAt: "2026-12-20T00:00:00Z" }));
    const counts = new Map<string, number>();
    for (const v of many) counts.set(v.id, (counts.get(v.id) ?? 0) + 1);
    const ranked = rankEntries([...counts].map(([id, votes]) => ({ id, votes, createdAt: "2026-12-20T00:00:00Z" })));
    expect(ranked.reduce((n, e) => n + e.votes, 0)).toBe(2500);
    expect(championId(ranked)).toBe("e0");
  });
  test("the week rolls over exactly at Sunday 00:00 UTC", async () => {
    const { weekKey, nextReset } = await import("./rules");
    expect(weekKey(new Date("2026-12-26T23:59:59Z"))).toBe("2026-12-20");
    expect(weekKey(new Date("2026-12-27T00:00:00Z"))).toBe("2026-12-27");
    expect(nextReset(new Date("2026-12-26T12:00:00Z")).toISOString()).toBe("2026-12-27T00:00:00.000Z");
  });
});
