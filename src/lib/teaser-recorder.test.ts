import { describe, expect, test } from "bun:test";
import { canRecordTeaser, pickVideoMime, TEASER_SECONDS, teaserFileName } from "./teaser-recorder";

describe("10-second teaser", () => {
  test("ten seconds", () => expect(TEASER_SECONDS).toBe(10));
  test("prefers MP4, falls back to WebM, null when nothing records", () => {
    expect(pickVideoMime((t) => t.startsWith("video/"))).toBe("video/mp4;codecs=avc1");
    expect(pickVideoMime((t) => t.startsWith("video/webm"))).toBe("video/webm;codecs=vp9");
    expect(pickVideoMime(() => false)).toBeNull();
    expect(pickVideoMime(() => { throw new Error("x"); })).toBeNull();
  });
  test("file names", () => {
    expect(teaserFileName("Neon Cyber Strike!", "video/mp4")).toBe("neon-cyber-strike-teaser.mp4");
    expect(teaserFileName("משחק", "video/webm;codecs=vp9")).toBe("cravio-teaser.webm");
  });
  test("needs screen capture and MediaRecorder", () => {
    expect(canRecordTeaser({ mediaDevices: { getDisplayMedia: () => {} }, MediaRecorder: function () {} })).toBe(true);
    expect(canRecordTeaser({ mediaDevices: {}, MediaRecorder: function () {} })).toBe(false);
    expect(canRecordTeaser({})).toBe(false);
  });
});
