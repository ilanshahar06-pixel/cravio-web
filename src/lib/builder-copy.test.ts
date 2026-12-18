import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BUILDER_COPY } from "./builder-copy";
import { PILL_SPRING, pillTransition } from "../components/builder/SlidingPill";

describe("builder header copy", () => {
  test("all five languages have every label, none empty", () => {
    const keys = Object.keys(BUILDER_COPY.en).sort();
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(BUILDER_COPY[lang]).sort()).toEqual(keys);
      for (const v of Object.values(BUILDER_COPY[lang])) expect(v.trim().length).toBeGreaterThan(0);
    }
    expect(BUILDER_COPY.he.creationCode).toBe("יצירה וקוד");
    expect(BUILDER_COPY.he.toolsHub).toBe("יכולות וכלים");
    expect(BUILDER_COPY.he.sharePublish).toBe("שיתוף ופרסום");
  });
});

describe("sliding pill", () => {
  test("uses the bottom-nav spring and leads with the edge in the direction of travel", () => {
    expect(PILL_SPRING).toBe("cubic-bezier(0.34, 1.36, 0.64, 1)");
    expect(pillTransition(1)).toMatch(
      new RegExp(`^right 520ms ${PILL_SPRING.replace(/[()]/g, "\\$&")}`),
    );
    expect(pillTransition(-1)).toMatch(/^left 520ms/);
    expect(pillTransition(0)).toBe("opacity 200ms ease");
  });
});

describe("builder styling", () => {
  test("no toy buttons are left in the builder", () => {
    const src = readFileSync(
      new URL("../routes/_authenticated/build.$projectId.tsx", import.meta.url),
      "utf8",
    );
    expect(src).not.toMatch(/btn-toy|bg-cream|bg-mint/);
  });
});
