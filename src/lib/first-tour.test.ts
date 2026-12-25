import { describe, expect, test } from "bun:test";
import { finishTour, nextTourStep, shouldShowTour, TOUR_COPY, TOUR_KEY, TOUR_STEPS } from "./first-tour";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("first-time tour", () => {
  test("three steps", () => {
    expect(TOUR_STEPS).toEqual(["describe", "preview", "publish"]);
    expect(nextTourStep(0)).toBe(1);
    expect(nextTourStep(1)).toBe(2);
    expect(nextTourStep(2)).toBeNull();
  });
  test("shows once per device, never on the server", () => {
    const s = mem();
    expect(shouldShowTour(s)).toBe(true);
    finishTour(s);
    expect(s.m.get(TOUR_KEY)).toBe("done");
    expect(shouldShowTour(s)).toBe(false);
    expect(shouldShowTour(null)).toBe(false);
    expect(shouldShowTour({ getItem: () => { throw new Error("blocked"); }, setItem: () => {} })).toBe(false);
  });
  test("copy for every step in 5 languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const st of TOUR_STEPS) expect(TOUR_COPY[l].steps[st].title.length).toBeGreaterThan(3);
  });
});
