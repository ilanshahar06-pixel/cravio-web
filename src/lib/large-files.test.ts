import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { audioChunks, clock, isPdfFile, isSilent, isVideoFile, isZipFile, LARGE_FILE_COPY, MOMENTS_PER_SHEET, momentTimes, sheetGrid, shiftStamps, VIDEO_SHEETS, videoNote, wavBytes, zipToText } from "./large-files";

describe("a whole video", () => {
  test("moments cover it from start to end with no part left out", () => {
    for (const d of [0.3, 5, 90, 1800]) {
      const t = momentTimes(d);
      const step = d / t.length;
      expect(t[0]!).toBeLessThan(step);
      expect(d - t.at(-1)!).toBeLessThan(step);
      for (let i = 1; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeCloseTo(step, 1);
      expect(t.length).toBeLessThanOrEqual(VIDEO_SHEETS * MOMENTS_PER_SHEET);
    }
    expect(momentTimes(5)).toHaveLength(10);
    expect(momentTimes(90)).toHaveLength(64);
    for (const bad of [0, Number.NaN, Number.POSITIVE_INFINITY]) expect(momentTimes(bad)).toEqual([0]);
  });

  test("a sheet fits the width and keeps the video's shape", () => {
    const wide = sheetGrid(16, 1920, 1080);
    expect([wide.cols, wide.rows]).toEqual([4, 4]);
    expect(wide.cols * wide.cellW + wide.gap * (wide.cols + 1)).toBeLessThanOrEqual(2048);
    expect(wide.cellH / wide.cellW).toBeCloseTo(1080 / 1920, 2);
    expect(sheetGrid(16, 1080, 1920).cols).toBe(6);
    expect(sheetGrid(2, 0, 0).cols).toBe(2);
  });

  test("its sound is cut into pieces with nothing missing, up to 30 minutes", () => {
    const c = audioChunks(200 * 10, 10);
    expect(c.map((x) => x.at)).toEqual([0, 90, 180]);
    expect(c.at(-1)!.end).toBe(2000);
    expect(audioChunks(7200 * 10, 10)).toHaveLength(20);
  });

  test("silence is skipped, even a little speech is not", () => {
    const x = new Float32Array(16000);
    expect(isSilent(x)).toBe(true);
    for (let i = 9000; i < 12000; i++) x[i] = Math.sin(i / 5) * 0.05;
    expect(isSilent(x)).toBe(false);
  });

  test("WAV bytes, stamps and the note for the AI", () => {
    const w = wavBytes(new Float32Array([0, 1, -1]), 16000);
    expect(new TextDecoder().decode(w.slice(0, 4))).toBe("RIFF");
    expect(w).toHaveLength(50);
    expect(new DataView(w.buffer).getInt16(46, true)).toBe(32767);
    expect(shiftStamps("[0:05] hi\n[1:10] see [0:01]", 90)).toBe("[1:35] hi\n[2:40] see [0:01]");
    const base = { name: "a.mp4", duration: 95, moments: 64, sheets: 4, transcript: "[0:01] blue" };
    expect(videoNote({ ...base, sound: "full" })).toContain("[0:01] blue");
    expect(videoNote({ ...base, sound: "full" })).toContain("1:35");
    expect(videoNote({ ...base, sound: "failed" })).toContain("could not be read");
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
