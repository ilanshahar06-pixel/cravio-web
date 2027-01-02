import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ balance: 10, writes: 0, revoked: false }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let gates: any[] = [];
    const chain: any = {
      middleware: (m: any[]) => { gates = m; return chain; },
      inputValidator: () => chain,
      handler: (handler: any) => async (args: any = {}) => {
        for (const gate of gates) if (gate?.active && state.revoked) throw new Error("DEVICE_REVOKED");
        return handler(args);
      },
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/auth/creation-device-middleware", () => ({ requireActiveCreationDevice: { active: true } }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => {
    if (table === "user_credits") return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { used_today: 0, last_reset_day: "2027-01-02", plan: "free", pro_until: null }, error: null }) }) }) };
    if (table === "arcade_comments") return { select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) };
    state.writes++;
    throw new Error("unexpected database access: " + table);
  },
  rpc: async (name: string, args: any) => {
    expect(name).toBe("add_bonus_credits");
    state.balance += args.p_amount;
    return { data: state.balance, error: null };
  },
} }));
import { submitGameScore, getGameSocial } from "./arcade/social.functions";
import { submitFlagshipScore, flagshipLeaderboard } from "./games/flagship.functions";
import { createScoreChallenge, getScoreChallenge, submitChallengeAttempt } from "./arcade/score-challenge.functions";
import { completeRun } from "./arcade/game-runs.server";
import { grantCredits } from "./credits.server";
import { getCollabInvite, acceptCollabInvite, getCollabProject } from "./collab/collab.functions";
import { cloudStateOp, getCloudSettings, setCloudSettings } from "./cloud-state.functions";
import { updateDisplayName } from "./account.functions";
const call = (fn: any, data: any = {}) => fn({ data, context: { userId: "test-user" } });

describe("public score certification is paused without changing play", () => {
  it("refuses arcade scores without writes", async () => {
    expect(await call(submitGameScore, { game: "test", score: 999999, runId: "test" })).toMatchObject({ saved: false });
    expect(state.writes).toBe(0);
  });
  it("refuses flagship scores and returns no public rankings", async () => {
    expect(await call(submitFlagshipScore, { score: 999999 })).toMatchObject({ ok: false });
    expect(await call(flagshipLeaderboard)).toMatchObject({ rows: [], paused: true });
    expect(state.writes).toBe(0);
  });
  it("does not expose old arcade rankings while keeping comments", async () => {
    expect(await call(getGameSocial, { game: "test" })).toEqual({ ready: true, comments: [], scores: [] });
  });
  it("does not create or record friend challenges or expose targets", async () => {
    expect(await call(createScoreChallenge)).toMatchObject({ ok: false });
    expect(await call(submitChallengeAttempt)).toMatchObject({ ok: false });
    expect(await call(getScoreChallenge)).toEqual({ ready: false });
    expect(state.writes).toBe(0);
  });
  it("does not certify a browser-selected score in game_runs", async () => {
    expect(await completeRun("user", "run", "game", 999999)).toBeNull();
    expect(state.writes).toBe(0);
  });
});

describe("all selected private paths reject revoked devices before data access", () => {
  for (const [name, fn] of Object.entries({ getCollabInvite, acceptCollabInvite, getCollabProject, cloudStateOp, getCloudSettings, setCloudSettings, updateDisplayName })) {
    it(name, async () => {
      state.revoked = true;
      await expect(call(fn)).rejects.toThrow("DEVICE_REVOKED");
      state.revoked = false;
      expect(state.writes).toBe(0);
    });
  }
});

it("two simultaneous credit gifts accumulate instead of overwriting", async () => {
  state.balance = 10;
  await Promise.all([grantCredits("user", 4), grantCredits("user", 7)]);
  expect(state.balance).toBe(21);
});
it("invalid credit grants never reach the increment", async () => {
  await expect(grantCredits("user", -1)).rejects.toThrow("INVALID_CREDIT_AMOUNT");
  expect(state.balance).toBe(21);
});
