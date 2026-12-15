import { describe, expect, test } from "bun:test";
import { podSystemPrompt, podUserPrompt, requestedFormat } from "./compose";
import { renderPodStudio } from "./player";
import {
  aspectForCanvas,
  clock,
  estimateTimeline,
  LINE_GAP,
  MAX_LINES,
  POD_DATA_ID,
  readPodSpec,
  sanitizePodSpec,
  toSrt,
} from "./spec";

const sample = {
  title: "Space <i>talk</i>",
  tagline: "Rockets",
  cover: "🚀 yes",
  format: "duo",
  hosts: [
    { name: "Noa", role: "Host", emoji: "🎙️" },
    { name: "Ari", emoji: "nope" },
  ],
  segments: [
    {
      topic: "Intro",
      lines: [
        { host: 0, text: "Hello and welcome" },
        { host: 1, text: "Hi there" },
        { host: 0, text: "" },
      ],
    },
    { topic: "Mars", lines: [{ speaker: 1, text: "Mars is red" }, "Plain string line"] },
    { topic: "Empty", lines: [] },
  ],
};

describe("podcast spec", () => {
  test("cleans an episode", () => {
    const e = sanitizePodSpec(sample);
    expect(e.title).toBe("Space i talk /i");
    expect(e.cover).toBe("🚀");
    expect(e.format).toBe("duo");
    expect(e.hosts[1]).toEqual({ name: "Ari", role: "Co-host", emoji: "🎧" });
    expect(e.segments.map((s) => s.topic)).toEqual(["Intro", "Mars"]);
    expect(e.segments[0].lines.length).toBe(2);
    expect(e.segments[1].lines).toEqual([
      { host: 1, text: "Mars is red" },
      { host: 0, text: "Plain string line" },
    ]);
    expect(e.aspect).toBe("1:1");
  });
  test("solo episodes keep one host and one voice", () => {
    const e = sanitizePodSpec({ ...sample, format: "solo" });
    expect(e.format).toBe("solo");
    expect(e.hosts.length).toBe(1);
    expect(e.segments.every((s) => s.lines.every((l) => l.host === 0))).toBe(true);
  });
  test("a duo where one host speaks becomes solo", () => {
    const e = sanitizePodSpec({
      format: "duo",
      segments: [{ topic: "a", lines: [{ host: 0, text: "x" }] }],
    });
    expect(e.format).toBe("solo");
    expect(e.hosts.length).toBe(1);
  });
  test("limits and empty episodes", () => {
    expect(() => sanitizePodSpec({ segments: [{ topic: "a", lines: [] }] })).toThrow();
    const lines = Array.from({ length: 300 }, (_, i) => ({ host: i % 2, text: `line ${i}` }));
    const e = sanitizePodSpec({ format: "duo", segments: [{ topic: "a", lines }] });
    expect(e.segments[0].lines.length).toBe(MAX_LINES);
  });
  test("aspect from the canvas", () => {
    expect(aspectForCanvas({ w: 1080, h: 1920 })).toBe("9:16");
    expect(aspectForCanvas({ w: 1920, h: 1080 })).toBe("16:9");
    expect(aspectForCanvas({ w: 3000, h: 3000 })).toBe("1:1");
    expect(aspectForCanvas(null)).toBe("1:1");
  });
});

describe("timeline and captions", () => {
  const e = sanitizePodSpec(sample);
  test("lines follow each other with a pause", () => {
    const t = estimateTimeline(e);
    expect(t.length).toBe(4);
    expect(t[0].start).toBe(0);
    expect(t[1].start).toBeCloseTo(t[0].end + LINE_GAP);
    expect(t[0].end).toBeCloseTo(3 / 2.5);
    expect(estimateTimeline(e, 2)[0].end).toBeLessThan(t[0].end);
  });
  test("SRT has numbered cues with speaker names", () => {
    const srt = toSrt(e);
    expect(srt.startsWith("1\n00:00:00,000 --> 00:00:01,200\nNoa: Hello and welcome\n")).toBe(true);
    expect(srt).toContain("Ari: Hi there");
    expect(toSrt(sanitizePodSpec({ ...sample, format: "solo" }))).not.toContain("Noa:");
  });
  test("clock", () => {
    expect(clock(0)).toBe("0:00");
    expect(clock(75.9)).toBe("1:15");
  });
});

describe("podcast page and prompts", () => {
  test("embeds the episode and reads it back", () => {
    const e = sanitizePodSpec(sample, "9:16");
    const html = renderPodStudio({ spec: e, lang: "ar" });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(POD_DATA_ID);
    expect(readPodSpec(html)).toEqual(e);
    expect(readPodSpec("<p>no</p>")).toBeNull();
    expect(html.match(/<\/script>/g)?.length).toBe(2);
  });
  test("prompts", () => {
    const s = podSystemPrompt();
    expect(s).toContain('"solo" | "duo"');
    expect(podUserPrompt("an episode about bees", undefined, "solo")).toContain("solo, one host");
    const e = sanitizePodSpec(sample);
    expect(podUserPrompt("shorter", e)).toContain("Current episode");
  });
  test("format from the request", () => {
    expect(requestedFormat("a podcast with two hosts about cats")).toBe("duo");
    expect(requestedFormat("פודקאסט עם שני מגישים")).toBe("duo");
    expect(requestedFormat("a solo episode")).toBe("solo");
    expect(requestedFormat("פודקאסט עם מגיש אחד")).toBe("solo");
    expect(requestedFormat("a podcast about cats")).toBeUndefined();
  });
});
