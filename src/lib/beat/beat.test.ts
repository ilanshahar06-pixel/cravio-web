import { describe, expect, test } from "bun:test";
import { detectEngine, resolveEngine } from "@/lib/engines";
import { renderBeatPlayer } from "./player";
import { BEAT_RUNTIME } from "./runtime";
import {
  FREE_MAX_SECONDS,
  PRO_MAX_SECONDS,
  fallbackChords,
  normalizeChord,
  parseBeatJson,
  parseKey,
  readBeatVersions,
  sanitizeBeatSpec,
  songSeconds,
  cleanLyrics,
  lyricStarts,
} from "./spec";
import { beatUserPrompt } from "./compose";

const song = (over: Record<string, unknown> = {}) => ({
  title: "Neon Drive",
  genre: "Synthwave",
  style: "synthwave",
  bpm: 120,
  key: "A minor",
  lead: "synth",
  seed: 42,
  summary: "A neon song",
  sections: [
    { name: "Intro", bars: 4, chords: ["Am", "F"], energy: 0.2, lyrics: [] },
    {
      name: "Verse",
      bars: 8,
      chords: ["Am", "F", "C", "G"],
      energy: 0.5,
      lyrics: ["Line one", "Line two"],
    },
  ],
  ...over,
});

describe("detectEngine", () => {
  test("finds music in every language, with Hebrew prefixes", () => {
    expect(detectEngine("תכין לי שיר על חתולים")).toBe("music");
    expect(detectEngine("תעשה ביט סינת'ווייב")).toBe("music");
    expect(detectEngine("אני רוצה מוזיקה רגועה ללימודים")).toBe("music");
    expect(detectEngine("make me a chill lo-fi beat")).toBe("music");
    expect(detectEngine("Write a song about summer")).toBe("music");
    expect(detectEngine("Сделай песню про море")).toBe("music");
    expect(detectEngine("una canción de verano")).toBe("music");
  });
  test("keeps apps and games as apps", () => {
    expect(detectEngine("משחק קפיצות עם חתול")).toBe("apps");
    expect(detectEngine("a game where you beat monsters")).toBe("apps");
    expect(detectEngine("אפליקציית שירות לקוחות")).toBe("apps");
    expect(detectEngine("רשימת משימות")).toBe("apps");
  });
  test("a soundtrack for a game is still music", () => {
    expect(detectEngine("פסקול למשחק שלי")).toBe("music");
    expect(detectEngine("soundtrack for my game")).toBe("music");
  });
  test("slides and podcasts", () => {
    expect(detectEngine("מצגת על מערכת השמש")).toBe("slides");
    expect(detectEngine("podcast about space")).toBe("podcast");
    expect(detectEngine("a card game with a deck")).toBe("apps");
  });
  test("presentation and podcast keywords", () => {
    for (const p of ["15 שקופיות על חלל", "a pitch for my startup", "slides about bees", "presentation on Rome", "презентация про космос", "عرض تقديمي عن الفضاء"])
      expect(detectEngine(p)).toBe("slides");
    for (const p of ["פרק על דינוזאורים", "ראיון עם אסטרונאוט", "an episode about cats", "an interview with a chef", "audiogram for my show", "entrevista con un chef"])
      expect(detectEngine(p)).toBe("podcast");
  });
  test("weak words give way to apps and songs", () => {
    expect(detectEngine("a pitch game with a ball")).toBe("apps");
    expect(detectEngine("אפליקציית שיחה עם חברים")).toBe("apps");
    expect(detectEngine("שיר על שיחה בלילה")).toBe("music");
    expect(detectEngine("an interview app for recruiters")).toBe("apps");
  });
  test("an explicit pick wins over detection", () => {
    expect(resolveEngine("apps", "שיר")).toBe("apps");
    expect(resolveEngine("auto", "שיר")).toBe("music");
    expect(resolveEngine(undefined, "game")).toBe("apps");
  });
});

describe("song spec", () => {
  test("chords and keys are normalized", () => {
    expect(normalizeChord("Amin")).toBe("Am");
    expect(normalizeChord("Cmaj")).toBe("C");
    expect(normalizeChord("F#m7")).toBe("F#m7");
    expect(normalizeChord("Bb♭")).toBeNull();
    expect(normalizeChord("H7")).toBeNull();
    expect(parseKey("F# minor")).toMatchObject({ root: 6, minor: true, name: "F# minor" });
    expect(parseKey("Eb major").name).toBe("D# major");
    expect(parseKey("nonsense").name).toBe("A minor");
    expect(fallbackChords("C major")).toEqual(["C", "G", "Am", "F"]);
  });

  test("bad values are clamped and cleaned", () => {
    const spec = sanitizeBeatSpec(
      song({
        bpm: 999,
        style: "polka",
        lead: "kazoo",
        title: "<b>Hi</b>",
        sections: [{ name: "X", bars: 500, chords: ["???"], energy: 7, lyrics: ["<script>", 5] }],
      }),
      PRO_MAX_SECONDS,
    );
    expect(spec.bpm).toBe(180);
    expect(spec.style).toBe("synthwave");
    expect(spec.lead).toBe("synth");
    expect(spec.title).not.toContain("<");
    expect(spec.sections[0]!.bars).toBe(32);
    expect(spec.sections[0]!.energy).toBe(1);
    expect(spec.sections[0]!.chords).toEqual(fallbackChords("A minor"));
    expect(spec.sections[0]!.lyrics.join("")).not.toContain("<");
  });

  test("a song without sections is rejected", () => {
    expect(() => sanitizeBeatSpec(song({ sections: [] }), FREE_MAX_SECONDS)).toThrow();
  });

  test("Free songs stop at 5 minutes, Pro at 12", () => {
    const long = song({
      bpm: 60,
      sections: Array.from({ length: 20 }, (_, i) => ({
        name: `S${i}`,
        bars: 32,
        chords: ["Am"],
        energy: 0.5,
        lyrics: [],
      })),
    });
    const free = sanitizeBeatSpec(long, FREE_MAX_SECONDS);
    const pro = sanitizeBeatSpec(long, PRO_MAX_SECONDS);
    expect(songSeconds(free)).toBeLessThanOrEqual(FREE_MAX_SECONDS);
    expect(songSeconds(free)).toBeGreaterThan(FREE_MAX_SECONDS - 5);
    expect(songSeconds(pro)).toBeLessThanOrEqual(PRO_MAX_SECONDS);
    expect(songSeconds(pro)).toBeGreaterThan(FREE_MAX_SECONDS);
  });

  test("a very short song is repeated to a playable length", () => {
    const short = sanitizeBeatSpec(
      song({ sections: [{ name: "A", bars: 1, chords: ["C"], energy: 0.5 }] }),
      FREE_MAX_SECONDS,
    );
    expect(songSeconds(short)).toBeGreaterThanOrEqual(20);
  });

  test("JSON is read with or without fences", () => {
    expect(parseBeatJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseBeatJson('Here it is: {"a":{"b":2}} enjoy')).toEqual({ a: { b: 2 } });
    expect(() => parseBeatJson("no json")).toThrow();
  });
});

describe("player", () => {
  test("stores its versions so a refine can read them back", () => {
    const v1 = sanitizeBeatSpec(song(), FREE_MAX_SECONDS);
    const v2 = sanitizeBeatSpec(song({ title: "Neon Drive 2", bpm: 130 }), FREE_MAX_SECONDS);
    const html = renderBeatPlayer({ versions: [v1, v2], lang: "he", pro: false });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("<title>Neon Drive 2</title>");
    const back = readBeatVersions(html);
    expect(back?.map((v) => v.title)).toEqual(["Neon Drive", "Neon Drive 2"]);
    expect(readBeatVersions("<html>a game</html>")).toBeNull();
  });

  test("text from the model cannot close the data script", () => {
    const spec = sanitizeBeatSpec(
      song({ summary: "</script><script>alert(1)</script>" }),
      FREE_MAX_SECONDS,
    );
    const html = renderBeatPlayer({
      versions: [{ ...spec, summary: "</script><img onerror=x>" }],
      lang: "en",
      pro: true,
    });
    expect(html.match(/<\/script>/g)?.length).toBe(2);
    expect(html).toContain('dir="ltr"');
  });

  test("the runtime is valid JavaScript with no template placeholders", () => {
    expect(BEAT_RUNTIME).not.toContain("${");
    expect(BEAT_RUNTIME).not.toContain("</script");
    expect(() => new Function(BEAT_RUNTIME)).not.toThrow();
  });
});

describe("timed lyrics", () => {
  test("lines with times keep them; strings are spread evenly", () => {
    const timed = cleanLyrics([{ text: "שורה א", bar: 0 }, { text: "שורה ב", bar: 1.5 }, { text: "line c", bar: 3 }], 4);
    expect(timed).toEqual({ lyrics: ["שורה א", "שורה ב", "line c"], lyricBars: [0, 1.5, 3] });
    expect(cleanLyrics(["a", "b"], 4)).toEqual({ lyrics: ["a", "b"] });
    expect(lyricStarts({ bars: 8, lyrics: ["a", "b", "c"] })).toEqual([0, 2.75, 5.25]);
  });

  test("bad times fall back to even spacing", () => {
    expect(cleanLyrics([{ text: "a", bar: 2 }, { text: "b", bar: 1 }], 4).lyricBars).toBeUndefined();
    expect(cleanLyrics([{ text: "a", bar: 0 }, { text: "b", bar: 9 }], 4).lyricBars).toBeUndefined();
    expect(cleanLyrics([{ text: "a", bar: 0 }, "b"], 4).lyricBars).toBeUndefined();
  });

  test("a full song survives cleaning with its sections and times", () => {
    const spec = sanitizeBeatSpec(
      {
        title: "Neon",
        bpm: 100,
        key: "A minor",
        sections: [
          { name: "פתיחה", bars: 4, lyrics: [] },
          { name: "בית 1", bars: 8, lyrics: Array.from({ length: 8 }, (_, i) => ({ text: `v${i}`, bar: i })) },
          { name: "פזמון", bars: 8, lyrics: [{ text: "hook", bar: 0 }, { text: "hook 2", bar: 2 }] },
        ],
      },
      FREE_MAX_SECONDS,
    );
    expect(spec.sections.map((s) => s.name)).toEqual(["פתיחה", "בית 1", "פזמון"]);
    expect(spec.sections[1].lyricBars).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(beatUserPrompt("faster", spec)).toContain('{"text":"hook 2","bar":2}');
  });
});
