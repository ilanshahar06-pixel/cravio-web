import { describe, expect, test } from "vitest";
import { AUTH_ERROR_COPY, authErrorKind, rememberIntended, safeNext, takeIntended } from "./redirect";

function mem() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe("auth redirect", () => {
  test("only same-origin paths pass", () => {
    expect(safeNext("/build/abc?x=1#y")).toBe("/build/abc?x=1#y");
    expect(safeNext("/projects")).toBe("/projects");
    expect(safeNext("//evil.com/x")).toBeNull();
    expect(safeNext("/\\evil.com")).toBeNull();
    expect(safeNext("https://evil.com/projects", "https://cravio.app")).toBeNull();
    expect(safeNext("https://cravio.app/projects?a=1", "https://cravio.app")).toBe("/projects?a=1");
    expect(safeNext("javascript:alert(1)", "https://cravio.app")).toBeNull();
    expect(safeNext("/x\n/y")).toBeNull();
    expect(safeNext("projects")).toBeNull();
    expect(safeNext(42)).toBeNull();
    expect(safeNext("/" + "a".repeat(600))).toBeNull();
  });
  test("never back to the sign-in or reset pages", () => {
    expect(safeNext("/auth")).toBeNull();
    expect(safeNext("/auth?add=1")).toBeNull();
    expect(safeNext("/reset-password")).toBeNull();
    expect(safeNext("/authors")).toBe("/authors");
  });
  test("the intended path is remembered once", () => {
    const s = mem();
    rememberIntended(s, "/build/1");
    expect(takeIntended(s)).toBe("/build/1");
    expect(takeIntended(s)).toBeNull();
    rememberIntended(s, "//evil.com");
    expect(takeIntended(s)).toBeNull();
    expect(takeIntended(null)).toBeNull();
  });
  test("errors become plain kinds", () => {
    expect(authErrorKind(new Error("Popup closed by user"))).toBe("cancelled");
    expect(authErrorKind({ message: "Email not confirmed" })).toBe("unverified");
    expect(authErrorKind({ message: "Unsupported provider: provider is not enabled" })).toBe("provider");
    expect(authErrorKind(new TypeError("Failed to fetch"))).toBe("network");
    expect(authErrorKind({ message: "Invalid login credentials" })).toBe("credentials");
    expect(authErrorKind({ message: "x", status: 429 })).toBe("rate");
    expect(authErrorKind(null)).toBe("failed");
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const t of Object.values(AUTH_ERROR_COPY[l])) expect(t).not.toMatch(/supabase|lovable|apple/i);
  });
});
