import { describe, expect, test } from "bun:test";
import { SCAN_COPY, SCAN_FILE, classifyPixels, isScanFile, scanInstructions } from "./scan";

/** RGBA pixels: `fill` for the background, then a share of `ink` pixels. */
function image(bg: [number, number, number], ink: [number, number, number], inkShare: number, n = 4000) {
  const a = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const c = i % 100 < inkShare * 100 ? ink : bg;
    a.set([...c, 255], i * 4);
  }
  return a;
}

describe("scanner: sketch or screenshot", () => {
  test("pencil on white paper is a sketch", () => {
    expect(classifyPixels(image([238, 236, 230], [60, 60, 70], 0.08), 1).kind).toBe("sketch");
  });
  test("blue pen on slightly grey paper is still a sketch", () => {
    expect(classifyPixels(image([210, 210, 205], [40, 50, 150], 0.06), 1).kind).toBe("sketch");
  });
  test("a dark app screenshot is a screenshot", () => {
    expect(classifyPixels(image([15, 12, 30], [168, 85, 247], 0.2), 1).kind).toBe("screenshot");
  });
  test("a colourful light website is a screenshot", () => {
    expect(classifyPixels(image([250, 250, 250], [255, 90, 40], 0.3), 1).kind).toBe("screenshot");
  });
  test("empty data does not crash", () => {
    expect(classifyPixels(new Uint8ClampedArray(0)).kind).toBe("screenshot");
  });
});

describe("scanner: instructions and copy", () => {
  test("instructions name the source and ask for real interactivity", () => {
    expect(scanInstructions("sketch")).toContain("hand-drawn sketch");
    expect(scanInstructions("screenshot")).toContain("screenshot");
    for (const k of ["sketch", "screenshot"] as const) expect(scanInstructions(k)).toMatch(/really work/);
  });
  test("scan files are recognised", () => {
    expect(isScanFile(SCAN_FILE.sketch)).toBe(true);
    expect(isScanFile("photo.jpg")).toBe(false);
  });
  test("copy in 5 languages, same keys and five steps", () => {
    const keys = Object.keys(SCAN_COPY.en).sort();
    for (const c of Object.values(SCAN_COPY)) {
      expect(Object.keys(c).sort()).toEqual(keys);
      expect(c.steps).toHaveLength(5);
    }
  });
});
