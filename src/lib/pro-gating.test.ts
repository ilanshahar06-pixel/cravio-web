import { describe, expect, test } from "bun:test";
import { canUseFeature, FEATURE_TIER, featureProMark, showCravioBranding, showProMark } from "./pro-gating";

describe("Pro marks", () => {
  test("hidden for Pro, shown for free and unknown", () => {
    expect(showProMark(true)).toBe(false);
    expect(showProMark(false)).toBe(true);
    expect(showProMark(undefined)).toBe(true);
    expect(showProMark(null)).toBe(true);
  });
});

describe("free / Pro features", () => {
  test("free features work for everyone and never carry a Pro mark", () => {
    for (const f of ["devicePreview", "tour", "arcadeTags", "htmlImport"] as const) {
      expect(FEATURE_TIER[f]).toBe("free");
      expect(canUseFeature(f, false)).toBe(true);
      expect(canUseFeature(f, undefined)).toBe(true);
      expect(featureProMark(f, false)).toBe(false);
    }
  });

  test("Pro features need Pro; the mark shows only to people who aren't Pro", () => {
    for (const f of ["brandKit", "teaserVideo", "zipImport"] as const) {
      expect(canUseFeature(f, true)).toBe(true);
      expect(canUseFeature(f, false)).toBe(false);
      expect(canUseFeature(f, null)).toBe(false);
      expect(featureProMark(f, true)).toBe(false);
      expect(featureProMark(f, false)).toBe(true);
    }
  });
});

describe("white-label on public pages", () => {
  test("a Pro owner's page has no Cravio branding", () => {
    expect(showCravioBranding(true)).toBe(false);
  });
  test("free owners keep branding, and so does an unknown plan", () => {
    expect(showCravioBranding(false)).toBe(true);
    expect(showCravioBranding(null)).toBe(true);
    expect(showCravioBranding(undefined)).toBe(true);
  });
});
