import { describe, expect, test } from "bun:test";
import { SESSION_INIT_SCRIPT } from "./session-hint";

function run(keys: string[]) {
  const set: Record<string, string> = {};
  const fn = new Function("localStorage", "document", SESSION_INIT_SCRIPT);
  fn({ length: keys.length, key: (i: number) => keys[i] ?? null }, { documentElement: { setAttribute: (k: string, v: string) => void (set[k] = v) } });
  return set;
}

describe("session hint", () => {
  test("set only when this browser holds a sign-in", () => {
    expect(run(["cravio_lang", "sb-abc-auth-token"])).toEqual({ "data-session": "in" });
    expect(run(["cravio_lang", "sb-abc-auth-token-code-verifier"])).toEqual({});
    expect(run([])).toEqual({});
  });
});
