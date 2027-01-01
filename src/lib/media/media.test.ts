import { LANG_CODES } from "@/lib/langs";
import { describe, expect, test } from "bun:test";
import "@/lib/i18n-phrases/full/all";
import {
  downloadPolicy,
  downloadSeconds,
  isTrimmed,
  MEDIA_LIMITS,
  MEDIA_LIMIT_COPY,
  mediaLimit,
  withinWindow,
} from "./limits";
import { CAPTURE_COPY, isGuardedStudio, isScreenshotKey } from "./capture";
import { FREE_MAX_SECONDS, PRO_MAX_SECONDS } from "../beat/spec";
import { renderPodStudio } from "../podcast/player";

const MIN = 60;

describe("media limits", () => {
  test("Free and Pro numbers", () => {
    expect(mediaLimit("video", false)).toMatchObject({ generate: 30 * MIN, download: 10 * MIN });
    expect(mediaLimit("video", true)).toMatchObject({ generate: 40 * MIN, download: 40 * MIN });
    expect(mediaLimit("music", false).download).toBe(5 * MIN);
    expect(mediaLimit("music", true)).toMatchObject({ generate: 12 * MIN });
    expect(mediaLimit("podcast", false).download).toBe(10 * MIN);
    expect(mediaLimit("podcast", true).download).toBe(35 * MIN);
    expect(MEDIA_LIMITS.music.pro.extras).toContain("lyricVideo");
    expect(MEDIA_LIMITS.podcast.pro.extras).toContain("audiogram");
  });
  test("the beat studio uses the same song lengths", () => {
    expect(FREE_MAX_SECONDS).toBe(5 * MIN);
    expect(PRO_MAX_SECONDS).toBe(12 * MIN);
  });
  test("download windows", () => {
    expect(downloadSeconds("podcast", false, 20 * MIN)).toBe(10 * MIN);
    expect(downloadSeconds("podcast", true, 20 * MIN)).toBe(20 * MIN);
    expect(isTrimmed("video", false, 11 * MIN)).toBe(true);
    expect(isTrimmed("video", false, 2 * MIN)).toBe(false);
    expect(withinWindow([{ start: 0 }, { start: 599 }, { start: 600 }], 600)).toHaveLength(2);
  });
  test("policy: Pro has no cap, Free gets a note", () => {
    expect(downloadPolicy("podcast", true, "he")).toEqual({ cap: null, note: "" });
    const free = downloadPolicy("podcast", false, "he");
    expect(free.cap).toBe(600);
    expect(free.note).toContain("10");
  });
  test("copy in every language (fully translated ones included)", () => {
    expect(Object.keys(MEDIA_LIMIT_COPY).sort()).toEqual([...LANG_CODES].sort());
    expect(Object.keys(CAPTURE_COPY).sort()).toEqual([...LANG_CODES].sort());
    expect(CAPTURE_COPY.fr.banner).toContain("formule gratuite");
    expect(CAPTURE_COPY.he.banner).toBe(
      "צילום ושיתוף מסך מוגנים במסלול החינמי – שדרג ל-Pro להקלטה ושיתוף חופשיים",
    );
  });
  test("the podcast studio carries the cap only for Free", () => {
    const spec = {
      title: "T",
      tagline: "",
      cover: "🎙️",
      format: "solo",
      summary: "",
      aspect: "1:1",
      hosts: [{ name: "A", role: "", emoji: "🙂" }],
      segments: [{ topic: "x", lines: [{ host: 0, text: "hello there" }] }],
    } as unknown as Parameters<typeof renderPodStudio>[0]["spec"];
    expect(renderPodStudio({ spec, lang: "en", pro: false })).toContain('"cap":600');
    expect(renderPodStudio({ spec, lang: "en", pro: true })).toContain('"cap":null');
  });
});

describe("capture guard", () => {
  test("screenshot keys", () => {
    expect(isScreenshotKey({ key: "PrintScreen" })).toBe(true);
    expect(isScreenshotKey({ key: "4", metaKey: true, shiftKey: true })).toBe(true);
    expect(isScreenshotKey({ key: "S", metaKey: true, shiftKey: true })).toBe(true);
    expect(isScreenshotKey({ key: "s", ctrlKey: true })).toBe(false);
    expect(isScreenshotKey({ key: "4", shiftKey: true })).toBe(false);
  });
  test("guards only the media studios", () => {
    expect(isGuardedStudio("music")).toBe(true);
    expect(isGuardedStudio("video")).toBe(true);
    expect(isGuardedStudio("podcast")).toBe(true);
    expect(isGuardedStudio("apps")).toBe(false);
  });
});
