import { describe, expect, test } from "bun:test";
import {
  dropToken,
  forgetAccount,
  loadSaved,
  otherAccounts,
  rememberAccount,
  MAX_SAVED,
} from "./saved-accounts";
import { isGuessable, passwordStrength } from "./password";
import { dedupeDevices, withThisDevice } from "../account-sync";
import { AUTH_COPY } from "./copy";

const mem = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};
const acc = (id: string) => ({
  id,
  email: `${id}@x.io`,
  name: id,
  avatarUrl: null,
  provider: "email",
  token: `t-${id}`,
});

describe("saved accounts", () => {
  test("newest first, one entry per account, capped", () => {
    const s = mem();
    rememberAccount(s, acc("a"), 1);
    rememberAccount(s, acc("b"), 2);
    rememberAccount(s, { ...acc("a"), token: "t-a2" }, 3);
    const list = loadSaved(s);
    expect(list.map((a) => a.id)).toEqual(["a", "b"]);
    expect(list[0].token).toBe("t-a2");
    for (let i = 0; i < 9; i++) rememberAccount(s, acc(`x${i}`), 10 + i);
    expect(loadSaved(s).length).toBe(MAX_SAVED);
  });
  test("sign-out drops the token but keeps the account; forget removes it", () => {
    const s = mem();
    rememberAccount(s, acc("a"), 1);
    rememberAccount(s, acc("b"), 2);
    expect(dropToken(s, "a").find((a) => a.id === "a")?.token).toBe("");
    expect(otherAccounts(loadSaved(s), "b").map((a) => a.id)).toEqual(["a"]);
    expect(forgetAccount(s, "a").map((a) => a.id)).toEqual(["b"]);
  });
  test("bad storage reads as empty", () => {
    const s = mem();
    s.setItem("cravio_saved_accounts", "{oops");
    expect(loadSaved(s)).toEqual([]);
    expect(loadSaved(null)).toEqual([]);
  });
});

describe("password strength", () => {
  test("easy passwords are flagged, never blocked", () => {
    for (const p of ["123456", "password", "aaaaaaaa", "abcdef", "qwerty", "dana2024"])
      expect(isGuessable(passwordStrength(p, "dana@x.io"))).toBe(true);
    expect(passwordStrength("Neon-Rocket-47!x")).toBeGreaterThanOrEqual(3);
    expect(isGuessable(passwordStrength("violet moon river 9"))).toBe(false);
    expect(passwordStrength("")).toBe(0);
  });
});

describe("device list", () => {
  const now = 1_000_000_000_000;
  const day = 86_400_000;
  test("copies of the same browser collapse; old entries go", () => {
    const list = [
      { id: "1", name: "Safari · iPhone", lastSeen: now - 1000 },
      { id: "2", name: "Safari · iPhone", lastSeen: now - 5000 },
      { id: "3", name: "Chrome · Windows", lastSeen: now - 2 * day },
      { id: "4", name: "Chrome · Mac", lastSeen: now - 8 * day },
    ];
    expect(dedupeDevices(list, now).map((d) => d.id)).toEqual(["1", "3"]);
  });
  test("this device replaces its own older copies", () => {
    const list = Array.from({ length: 20 }, (_, i) => ({
      id: `old${i}`,
      name: "Safari · iPhone",
      lastSeen: now - i * 1000,
    }));
    const next = withThisDevice(list, { id: "me", name: "Safari · iPhone" }, now);
    expect(next.map((d) => d.id)).toEqual(["me"]);
  });
  test("a revoked device stays until it signs itself out", () => {
    const list = [{ id: "r", name: "Safari · iPhone", lastSeen: now - 100, revoked: true }];
    expect(
      withThisDevice(list, { id: "me", name: "Safari · iPhone" }, now).map((d) => d.id),
    ).toEqual(["me", "r"]);
  });
});

describe("auth copy", () => {
  test("every language has every key", () => {
    const keys = Object.keys(AUTH_COPY.en).sort();
    for (const l of ["he", "en", "ar", "ru", "es"] as const)
      expect(Object.keys(AUTH_COPY[l]).sort()).toEqual(keys);
  });
});
