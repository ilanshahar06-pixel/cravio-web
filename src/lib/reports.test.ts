import { describe, expect, it } from "vitest";
import { REPORT_COPY, REPORT_DETAILS_MAX, REPORT_REASONS, cleanDetails, isMissingTable, reportMailto } from "./reports";
import { LEGAL_COPY, SUPPORT_EMAIL, splitLegalNote } from "./legal";

describe("reports", () => {
  it("details are trimmed, capped and empty becomes null", () => {
    expect(cleanDetails("  hi  ")).toBe("hi");
    expect(cleanDetails("   ")).toBeNull();
    expect(cleanDetails(undefined)).toBeNull();
    expect(cleanDetails("x".repeat(REPORT_DETAILS_MAX + 50))!.length).toBe(REPORT_DETAILS_MAX);
  });
  it("a missing table is a setup gap, not a failure", () => {
    expect(isMissingTable({ code: "42P01" })).toBe(true);
    expect(isMissingTable({ code: "PGRST205", message: "Could not find the table" })).toBe(true);
    expect(isMissingTable({ message: 'relation "public.content_reports" does not exist' })).toBe(true);
    expect(isMissingTable({ code: "23514", message: "violates check constraint" })).toBe(false);
    expect(isMissingTable(null)).toBe(false);
  });
  it("the email fallback names the target and link, encoded", () => {
    const m = reportMailto(SUPPORT_EMAIL, "publish", "my-game", "scam", "https://x.test/p/my-game?a=1&b=2");
    expect(m.startsWith(`mailto:${SUPPORT_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(m)).toContain("Report: publish my-game");
    expect(decodeURIComponent(m)).toContain("a=1&b=2");
  });
  it("every reason has words in every core language", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const)
      for (const r of REPORT_REASONS) expect(REPORT_COPY[l].reasons[r]).toBeTruthy();
  });
});

describe("legal pages", () => {
  it("the sign-in note has both links, in order, in every core language", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const parts = splitLegalNote(LEGAL_COPY[l].legalNote);
      const links = parts.filter((p) => "link" in p).map((p) => ("link" in p ? p.link : ""));
      expect(links).toEqual(["terms", "privacy"]);
    }
  });
  it("one support address, and every core language has the same page structure", () => {
    expect(SUPPORT_EMAIL).toBe("support@cravio-web.lovable.app");
    for (const l of ["he", "ar", "ru", "es"] as const) {
      expect(LEGAL_COPY[l].privacySections.length).toBe(LEGAL_COPY.en.privacySections.length);
      expect(LEGAL_COPY[l].termsSections.length).toBe(LEGAL_COPY.en.termsSections.length);
      expect(LEGAL_COPY[l].faq.length).toBe(LEGAL_COPY.en.faq.length);
    }
  });
});
