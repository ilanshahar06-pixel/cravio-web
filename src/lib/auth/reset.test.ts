import { describe, expect, it } from "vitest";
import { RESET_COPY, newPasswordProblem, resetRedirect } from "./reset";

describe("forgot password", () => {
  it("the reset link always comes back to this site's /reset-password", () => {
    expect(resetRedirect("https://cravio-web.lovable.app")).toBe("https://cravio-web.lovable.app/reset-password");
    expect(resetRedirect("https://cravio-web.lovable.app/auth?x=1")).toBe("https://cravio-web.lovable.app/reset-password");
    expect(resetRedirect("javascript:alert(1)")).toBe("/reset-password");
    expect(resetRedirect("not a url")).toBe("/reset-password");
  });
  it("new passwords need a minimum length and a matching second copy", () => {
    expect(newPasswordProblem("short", "short")).toBe("short");
    expect(newPasswordProblem("longenough1", "longenough2")).toBe("mismatch");
    expect(newPasswordProblem("longenough1", "longenough1")).toBeNull();
  });
  it("every core language has every string", () => {
    const keys = Object.keys(RESET_COPY.en);
    for (const l of ["he", "ar", "ru", "es"] as const)
      for (const k of keys) expect(RESET_COPY[l][k as keyof typeof RESET_COPY.en]).toBeTruthy();
    expect(RESET_COPY.he.forgot).not.toBe(RESET_COPY.en.forgot);
  });
});
