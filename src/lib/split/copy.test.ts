import { describe, expect, test } from "bun:test";
import { SPLIT_COPY } from "./copy";

const shape = (o: unknown): string[] =>
  o && typeof o === "object"
    ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        typeof v === "object" && v ? shape(v).map((s) => `${k}.${s}`) : [k],
      )
    : [];

describe("split copy", () => {
  test("every language has the same keys, non-empty", () => {
    const base = shape(SPLIT_COPY.en).sort();
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      const c = SPLIT_COPY[lang];
      expect(shape(c).sort()).toEqual(base);
      for (const [k, v] of Object.entries(c)) {
        if (typeof v === "string") expect(v.trim().length, `${lang}.${k}`).toBeGreaterThan(0);
        if (typeof v === "function")
          expect(String((v as (n: number) => string)(3)).length).toBeGreaterThan(0);
      }
    }
  });
});
