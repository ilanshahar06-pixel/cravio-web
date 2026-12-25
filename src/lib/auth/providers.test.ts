import { describe, expect, test } from "bun:test";
import { readProviders } from "./providers";

describe("readProviders", () => {
  test("only providers switched on count; anything unreadable is null", () => {
    expect(readProviders({ external: { github: false, apple: true, google: true } })).toEqual({ github: false });
    expect(readProviders({ external: {} })).toEqual({ github: false });
    expect(readProviders(null)).toBeNull();
    expect(readProviders({ nope: 1 })).toBeNull();
  });
});

import { friendlyAuthError } from "./providers";

describe("auth sign-in options", () => {
  test("Sign in with Apple is never offered, even when switched on", () => {
    expect(readProviders({ external: { apple: true, github: true } })).toEqual({ github: true });
  });
  test("errors never name the hosting platform or leak technical detail", () => {
    expect(friendlyAuthError(new Error("Invalid login credentials"), "x")).toBe("Invalid login credentials");
    expect(friendlyAuthError(new Error("Lovable auth failed"), "Sign-in failed")).toBe("Sign-in failed");
    expect(friendlyAuthError(new Error("fetch https://abc.supabase.co failed"), "F")).toBe("F");
    expect(friendlyAuthError("{\"code\":500}", "F")).toBe("F");
    expect(friendlyAuthError(null, "F")).toBe("F");
  });
});
