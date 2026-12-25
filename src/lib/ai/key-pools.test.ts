import { beforeEach, describe, expect, test } from "bun:test";
import {
  coolDown,
  failureKind,
  parsePool,
  planAttempts,
  readPools,
  resetPools,
  rotate,
} from "./key-pools";

beforeEach(() => resetPools());

describe("key pools", () => {
  test("a single key and a pool merge without blanks or repeats", () => {
    expect(parsePool("a", "b, c ,a,,\nd")).toEqual(["a", "b", "c", "d"]);
    expect(parsePool(undefined, undefined)).toEqual([]);
  });

  test("reads every provider from the server's secrets", () => {
    const p = readPools({
      GEMINI_API_KEY: "g1",
      GEMINI_API_KEY_POOL: "g2,g3",
      GROQ_API_KEY_POOL: "q1",
      OPENAI_API_KEY: "o1",
      LOVABLE_API_KEY: "lv",
    });
    expect(p).toEqual({ gemini: ["g1", "g2", "g3"], groq: ["q1"], openai: ["o1"], gateway: "lv" });
  });

  test("round robin starts one key further each time", () => {
    const keys = ["a", "b", "c"];
    expect(rotate("x", keys)[0]).toBe("a");
    expect(rotate("x", keys)[0]).toBe("b");
    expect(rotate("x", keys)[0]).toBe("c");
    expect(rotate("x", keys)[0]).toBe("a");
  });

  test("traffic spreads evenly over many requests", () => {
    const count: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 400; i++) count[rotate("y", Object.keys(count))[0]!]++;
    expect(Object.values(count)).toEqual([100, 100, 100, 100]);
  });

  test("a rate-limited key rests and goes last", () => {
    coolDown("a", 1000);
    expect(rotate("z", ["a", "b"], 2000)).toEqual(["b", "a"]);
    expect(rotate("z", ["a", "b"], 1000 + 61_000)).toEqual(["b", "a"]);
  });

  test("errors are told apart", () => {
    expect(failureKind({ statusCode: 429, message: "x" })).toBe("limit");
    expect(failureKind(new Error("Resource has been exhausted (e.g. check quota)."))).toBe("limit");
    expect(failureKind(new Error("503 The model is overloaded"))).toBe("busy");
    expect(failureKind(new Error("no first words in time"))).toBe("busy");
    expect(failureKind({ status: 401, message: "bad" })).toBe("key");
    expect(failureKind(new Error("models/x is not found"))).toBe("model");
  });
});

describe("attempt plan", () => {
  const pools = { gemini: ["g1", "g2"], groq: ["q1"], openai: ["o1"], gateway: "lv" };

  test("chat: Groq, then Gemini, OpenAI, and the gateway last", () => {
    const plan = planAttempts(pools, { purpose: "chat", gatewayModel: "gw" });
    expect([...new Set(plan.map((p) => p.provider))]).toEqual([
      "groq",
      "gemini",
      "openai",
      "gateway",
    ]);
    expect(plan.at(-1)).toEqual({ provider: "gateway", model: "gw", key: null });
  });

  test("a rate-limited key hands over to the next key on the same model", () => {
    const plan = planAttempts(pools, { purpose: "build", gatewayModel: "gw" });
    expect(plan[0]).toMatchObject({ provider: "gemini", model: "gemini-3.6-flash" });
    expect(plan[1]).toMatchObject({ provider: "gemini", model: "gemini-3.6-flash" });
    expect(plan[0]!.key).not.toBe(plan[1]!.key);
  });

  test("images: models that see go first, Groq last", () => {
    const plan = planAttempts(pools, { purpose: "chat", gatewayModel: "gw", vision: true });
    expect([...new Set(plan.map((p) => p.provider))]).toEqual([
      "gemini",
      "openai",
      "gateway",
      "groq",
    ]);
  });

  test("a cut list keeps every provider's first try", () => {
    const big = { gemini: ["a", "b", "c", "d", "e"], groq: ["q"], openai: ["o"], gateway: "lv" };
    const plan = planAttempts(big, { purpose: "build", gatewayModel: "gw", max: 6 });
    expect(plan.length).toBe(6);
    expect(new Set(plan.map((p) => p.provider))).toEqual(
      new Set(["gemini", "openai", "groq", "gateway"]),
    );
  });

  test("missing providers are skipped; no keys at all means no plan", () => {
    expect(
      planAttempts(
        { gemini: [], groq: [], openai: [], gateway: null },
        { purpose: "chat", gatewayModel: "gw" },
      ),
    ).toEqual([]);
    expect(
      planAttempts(
        { gemini: [], groq: [], openai: [], gateway: "lv" },
        { purpose: "chat", gatewayModel: "gw" },
      ).length,
    ).toBe(1);
  });
});

describe("fastest-first chat", () => {
  const pools = { gemini: ["g1"], groq: ["q1"], openai: ["o1"], gateway: "lv" };
  test("Live Voice and quick questions start with the instant / lite models", () => {
    const plan = planAttempts(pools, { purpose: "chat", gatewayModel: "gw", fastest: true });
    expect(plan[0]).toMatchObject({ provider: "groq", model: "llama-3.1-8b-instant" });
    expect(plan.find((p) => p.provider === "gemini")?.model).toMatch(/lite/);
    expect(plan.find((p) => p.provider === "openai")?.model).toBe("gpt-4o-mini");
  });
  test("builds are unaffected by the fastest flag", () => {
    const plan = planAttempts(pools, { purpose: "build", gatewayModel: "gw", fastest: true });
    expect(plan[0]).toMatchObject({ provider: "gemini", model: "gemini-3.6-flash" });
  });
});
