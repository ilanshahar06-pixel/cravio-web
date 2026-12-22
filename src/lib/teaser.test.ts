import { describe, expect, test } from "bun:test";
import { TEASER_COPY, cleanTargetDate, daysUntil, fill, isTeaserMediaUrl, teaserMedia, teaserSchemaMissing } from "./teaser";

const now = new Date("2026-12-22T10:00:00Z");
describe("teaser mode", () => {
  test("media kinds", () => {
    expect(teaserMedia("https://youtu.be/dQw4w9WgXcQ")?.kind).toBe("youtube");
    expect(teaserMedia("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.src).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(teaserMedia("https://x.co/a/trailer.mp4")?.kind).toBe("video");
    expect(teaserMedia("https://x.co/a/promo.gif")?.kind).toBe("image");
    expect(teaserMedia("http://x.co/a.gif")).toBeNull();
    expect(teaserMedia("javascript:alert(1)")).toBeNull();
    expect(isTeaserMediaUrl('https://x.co/"onerror')).toBe(false);
  });
  test("target date must be from today up to two years", () => {
    expect(cleanTargetDate("2027-01-10", now)).toBe("2027-01-10");
    expect(cleanTargetDate("2026-12-22", now)).toBe("2026-12-22");
    expect(cleanTargetDate("2026-12-01", now)).toBeNull();
    expect(cleanTargetDate("2030-01-01", now)).toBeNull();
    expect(cleanTargetDate("soon", now)).toBeNull();
    expect(daysUntil("2027-01-01", now)).toBe(10);
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(TEASER_COPY.en).sort();
    for (const c of Object.values(TEASER_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
    expect(fill(TEASER_COPY.he.waiting, { n: 12 })).toBe("12 ממתינים להשקה");
  });
  test("schema errors are recognised", () => {
    expect(teaserSchemaMissing({ message: 'column "launch_mode" does not exist' })).toBe(true);
    expect(teaserSchemaMissing({ message: "permission denied" })).toBe(false);
  });
});
