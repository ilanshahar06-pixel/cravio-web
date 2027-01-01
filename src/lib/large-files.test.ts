import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { clock, frameGrid, frameTimes, isPdfFile, isVideoFile, isZipFile, LARGE_FILE_COPY, zipToText } from "./large-files";

describe("video key frames", () => {
  test("spread evenly inside the video, never at its very ends", () => {
    const t = frameTimes(90, 8);
    expect(t).toHaveLength(8);
    expect(t[0]).toBe(10);
    expect(t.at(-1)).toBe(80);
    expect(t.every((x, i) => i === 0 || x > t[i - 1]!)).toBe(true);
  });

  test("short or broken durations still give a frame", () => {
    expect(frameTimes(1, 8)).toHaveLength(2);
    expect(frameTimes(0)).toEqual([0]);
    expect(frameTimes(Number.NaN)).toEqual([0]);
    expect(frameTimes(Number.POSITIVE_INFINITY)).toEqual([0]);
    for (const x of frameTimes(0.3, 8)) expect(x).toBeLessThan(0.3);
  });

  test("the grid fits the width and keeps the video's shape", () => {
    const wide = frameGrid(8, 1920, 1080);
    expect(wide.cols).toBe(4);
    expect(wide.rows).toBe(2);
    expect(wide.cols * wide.cellW + wide.gap * (wide.cols + 1)).toBeLessThanOrEqual(2048);
    expect(wide.cellH / wide.cellW).toBeCloseTo(1080 / 1920, 2);
    const tall = frameGrid(8, 1080, 1920);
    expect(tall.cols).toBe(4);
    expect(tall.cellH).toBeGreaterThan(tall.cellW);
    expect(frameGrid(2, 0, 0).cols).toBe(2);
  });

  test("clock labels", () => {
    expect(clock(0)).toBe("0:00");
    expect(clock(65.7)).toBe("1:05");
    expect(clock(-3)).toBe("0:00");
  });
});

describe("ZIP to text", () => {
  const zip = (files: Record<string, string | Uint8Array>) =>
    zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])));

  test("reads code and text, entry points first, and skips the rest", () => {
    const r = zipToText(
      zip({
        "site/src/util.ts": "export const a = 1;",
        "site/index.html": "<h1>שלום</h1>",
        "site/README.md": "# Site",
        "site/node_modules/react/index.js": "nope",
        "site/package-lock.json": "{}",
        "site/logo.png": new Uint8Array([137, 80, 78, 71, 0, 1, 2]),
        "site/fake.js": new Uint8Array([0, 0, 0, 1]),
      }),
    );
    expect(r.included).toBe(3);
    expect(r.skipped).toBe(4);
    expect(r.trimmed).toBe(false);
    expect(r.text).toContain("===== site/index.html =====\n<h1>שלום</h1>");
    expect(r.text.indexOf("site/README.md =====")).toBeLessThan(r.text.indexOf("site/src/util.ts ====="));
    expect(r.text).not.toContain("node_modules");
    expect(r.text).not.toContain("nope");
  });

  test("stops at the size limit and says so", () => {
    const r = zipToText(zip({ "a.txt": "x".repeat(5000), "b.txt": "y".repeat(5000) }), 3000);
    expect(r.trimmed).toBe(true);
    expect(r.text.length).toBeLessThanOrEqual(3000);
    expect(r.text).toContain("(cut: size limit)");
    expect(r.skipped).toBe(1);
  });

  test("a broken ZIP throws", () => {
    expect(() => zipToText(strToU8("not a zip"))).toThrow();
  });
});

describe("file types and copy", () => {
  test("recognises the big kinds by type or name", () => {
    expect(isVideoFile({ type: "", name: "clip.MOV" })).toBe(true);
    expect(isZipFile({ type: "application/x-zip-compressed", name: "x" })).toBe(true);
    expect(isPdfFile({ type: "", name: "doc.pdf" })).toBe(true);
    expect(isVideoFile({ type: "image/png", name: "a.png" })).toBe(false);
  });

  test("messages are filled in for every language", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      const c = LARGE_FILE_COPY[lang];
      expect(c.zipDone(3, 2)).toContain("3");
      expect(c.tooBig("a.mp4", "500MB")).toContain("500MB");
      expect(c.limits.length).toBeGreaterThan(20);
    }
    expect(LARGE_FILE_COPY.en.zipDone(3, 0)).not.toContain("skipped");
  });
});
