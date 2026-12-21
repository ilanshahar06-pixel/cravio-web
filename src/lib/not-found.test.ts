import { describe, expect, test } from "bun:test";
import { NOT_FOUND_COPY, isNotFoundError, retryUnlessMissing } from "./not-found";

describe("creation not found", () => {
  test("a missing creation or a broken id is not retried", () => {
    expect(isNotFoundError(new Error("לא נמצא"))).toBe(true);
    expect(isNotFoundError(new Error('[{"validation":"uuid","code":"invalid_string"}]'))).toBe(true);
    expect(retryUnlessMissing(0, new Error("לא נמצא"))).toBe(false);
  });
  test("a network hiccup is retried twice", () => {
    const e = new Error("Failed to fetch");
    expect(isNotFoundError(e)).toBe(false);
    expect(retryUnlessMissing(0, e)).toBe(true);
    expect(retryUnlessMissing(2, e)).toBe(false);
  });
  test("copy exists in all languages", () => {
    const keys = Object.keys(NOT_FOUND_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) expect(Object.keys(NOT_FOUND_COPY[l]).sort()).toEqual(keys);
  });
});
