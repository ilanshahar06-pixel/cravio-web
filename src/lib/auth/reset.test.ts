import { describe, expect, it } from "vitest";
import { RESET_COPY, RESET_PATH, isRecoveryUrl, newPasswordProblem, recoveryTarget, resetRedirect } from "./reset";

describe("password reset links", () => {
  it("spots a reset link by type=recovery in the hash or the query", () => {
    expect(isRecoveryUrl("https://cravio-web.lovable.app/#access_token=a&refresh_token=b&type=recovery")).toBe(true);
    expect(isRecoveryUrl("https://cravio-web.lovable.app/?type=recovery&token_hash=x")).toBe(true);
    expect(isRecoveryUrl("/projects#type=recovery")).toBe(true);
  });

  it("ignores other links: sign-up, magic link, OAuth errors, nothing", () => {
    expect(isRecoveryUrl("https://cravio-web.lovable.app/#access_token=a&type=signup")).toBe(false);
    expect(isRecoveryUrl("https://cravio-web.lovable.app/#type=magiclink")).toBe(false);
    expect(isRecoveryUrl("https://cravio-web.lovable.app/#error=access_denied&error_code=otp_expired")).toBe(false);
    expect(isRecoveryUrl("https://cravio-web.lovable.app/")).toBe(false);
    expect(isRecoveryUrl("")).toBe(false);
  });

  it("sends a reset link that landed elsewhere to the reset page, tokens included", () => {
    expect(recoveryTarget("https://cravio-web.lovable.app/#access_token=a&type=recovery")).toBe(
      "/reset-password#access_token=a&type=recovery",
    );
    expect(recoveryTarget("https://cravio-web.lovable.app/projects?type=recovery&x=1")).toBe(
      "/reset-password?type=recovery&x=1",
    );
  });

  it("only ever redirects to this site's reset page", () => {
    const tricky = [
      "https://cravio-web.lovable.app/?type=recovery&next=https://evil.example",
      "https://cravio-web.lovable.app/?redirect_to=//evil.example#type=recovery",
      "https://evil.example/phish#type=recovery",
      "//evil.example/#type=recovery",
    ];
    for (const href of tricky) {
      const to = recoveryTarget(href)!;
      expect(to.startsWith(`${RESET_PATH}?`) || to.startsWith(`${RESET_PATH}#`) || to === RESET_PATH).toBe(true);
      expect(to.startsWith("//")).toBe(false);
      // A relative path: it can never leave the site.
      expect(new URL(to, "https://cravio-web.lovable.app").origin).toBe("https://cravio-web.lovable.app");
      expect(new URL(to, "https://cravio-web.lovable.app").pathname).toBe(RESET_PATH);
    }
  });

  it("does nothing on the reset page itself or for ordinary pages", () => {
    expect(recoveryTarget("https://cravio-web.lovable.app/reset-password#type=recovery")).toBeNull();
    expect(recoveryTarget("https://cravio-web.lovable.app/arcade")).toBeNull();
  });

  it("the email link always returns to this site's reset page", () => {
    expect(resetRedirect("https://cravio-web.lovable.app")).toBe("https://cravio-web.lovable.app/reset-password");
    expect(resetRedirect("javascript:alert(1)")).toBe("/reset-password");
    expect(resetRedirect("not a url")).toBe("/reset-password");
  });
});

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
