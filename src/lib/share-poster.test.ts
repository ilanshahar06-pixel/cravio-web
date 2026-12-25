import { describe, expect, test } from "bun:test";
import { isRtlText, POSTER_COPY, POSTER_RATIOS, POSTER_SIZE, posterFileName, posterLayout, posterUrl, wrapText, type Box } from "./share-poster";

const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h;
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("share poster", () => {
  test("three crisp formats: 1:1, 9:16 and 16:9", () => {
    expect(POSTER_RATIOS).toEqual(["square", "story", "wide"]);
    const r = (k: keyof typeof POSTER_SIZE) => POSTER_SIZE[k].width / POSTER_SIZE[k].height;
    expect(r("square")).toBe(1);
    expect(r("story")).toBeCloseTo(9 / 16, 5);
    expect(r("wide")).toBeCloseTo(16 / 9, 5);
    for (const k of POSTER_RATIOS) expect(POSTER_SIZE[k].width).toBeGreaterThanOrEqual(1080);
  });

  test("every layout keeps the cover and a large QR inside the poster, apart", () => {
    for (const ratio of POSTER_RATIOS) {
      const L = posterLayout(ratio);
      expect(inside(L.cover, L.width, L.height)).toBe(true);
      expect(inside(L.qr, L.width, L.height)).toBe(true);
      expect(overlap(L.cover, L.qr)).toBe(false);
      expect(L.qr.w).toBe(L.qr.h);
      expect(L.qr.w).toBeGreaterThanOrEqual(200);
      expect(L.text.x + L.text.w).toBeLessThanOrEqual(L.width);
    }
  });

  test("text wraps to fit, at most two lines, with an ellipsis when cut", () => {
    const measure = (s: string) => s.length * 10;
    expect(wrapText("Neon Cyber Strike", 1000, measure)).toEqual(["Neon Cyber Strike"]);
    expect(wrapText("one two three four", 100, measure)).toEqual(["one two", "three four"]);
    const cut = wrapText("alpha beta gamma delta epsilon zeta", 110, measure, 2);
    expect(cut).toHaveLength(2);
    expect(cut[1]!.endsWith("…")).toBe(true);
    for (const l of cut) expect(measure(l)).toBeLessThanOrEqual(110);
    expect(measure(wrapText("supercalifragilistic", 80, measure)[0]!)).toBeLessThanOrEqual(80);
  });

  test("the QR only ever encodes an http(s) link", () => {
    expect(posterUrl("https://cravio.app/p/neon")).toBe("https://cravio.app/p/neon");
    expect(posterUrl("javascript:alert(1)")).toBeNull();
    expect(posterUrl("data:text/html,x")).toBeNull();
    expect(posterUrl("/p/relative")).toBeNull();
  });

  test("safe file names and RTL detection", () => {
    expect(posterFileName("Neon Cyber Strike!", "story")).toBe("neon-cyber-strike-story.png");
    expect(posterFileName("משחק", "square")).toBe("cravio-square.png");
    expect(isRtlText("משחק הניאון")).toBe(true);
    expect(isRtlText("لعبة")).toBe(true);
    expect(isRtlText("Neon game")).toBe(false);
  });

  test("copy in the 5 core languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(POSTER_COPY[l].create.length).toBeGreaterThan(3);
    expect(POSTER_COPY.he.create).toBe("צור פוסטר לשיתוף");
    expect(POSTER_COPY.en.create).toBe("Create Share Poster");
  });
});
