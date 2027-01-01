import { describe, expect, test } from "bun:test";
import { forgetTempPassword, keepTempPassword, keptTempPassword, pruneTempPasswords, TEMP_PASSWORDS_KEY, TEMP_PASSWORD_TTL_MS } from "./temp-passwords";

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
}

describe("kept temporary passwords", () => {
  test("can be shown again until the week is over", () => {
    const s = memStore();
    keepTempPassword(s, "u1", { name: "Dana", username: "dana", password: "Ab3-xyz" }, 1000);
    expect(keptTempPassword(s, "u1", 2000)?.password).toBe("Ab3-xyz");
    expect(keptTempPassword(s, "u1", 1000 + TEMP_PASSWORD_TTL_MS)).toBeNull();
    expect(keptTempPassword(s, "nobody", 2000)).toBeNull();
  });

  test("a new one replaces the old one; hiding removes it", () => {
    const s = memStore();
    keepTempPassword(s, "u1", { name: "Dana", username: "dana", password: "old" });
    keepTempPassword(s, "u1", { name: "Dana", username: "dana", password: "new" });
    expect(keptTempPassword(s, "u1")?.password).toBe("new");
    forgetTempPassword(s, "u1");
    expect(keptTempPassword(s, "u1")).toBeNull();
    expect(s.m.has(TEMP_PASSWORDS_KEY)).toBe(false);
  });

  test("is dropped once the member set their own password or left the list", () => {
    const s = memStore();
    keepTempPassword(s, "a", { name: "A", username: "a", password: "1" }, 10);
    keepTempPassword(s, "b", { name: "B", username: "b", password: "2" }, 10);
    keepTempPassword(s, "c", { name: "C", username: "c", password: "3" }, 10);
    const kept = pruneTempPasswords(s, [{ userId: "a", mustChangePassword: true }, { userId: "b", mustChangePassword: false }], 20);
    expect(kept).toEqual(["a"]);
    expect(keptTempPassword(s, "b", 20)).toBeNull();
    expect(keptTempPassword(s, "c", 20)).toBeNull();
  });

  test("broken storage reads as empty", () => {
    const s = memStore();
    s.setItem(TEMP_PASSWORDS_KEY, "{bad json");
    expect(keptTempPassword(s, "a")).toBeNull();
    s.setItem(TEMP_PASSWORDS_KEY, JSON.stringify({ a: { password: 5 } }));
    expect(keptTempPassword(s, "a")).toBeNull();
  });
});
