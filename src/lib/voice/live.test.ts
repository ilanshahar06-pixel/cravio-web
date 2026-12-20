import { describe, expect, test } from "bun:test";
import {
  bargeStep,
  BARGE_FRAMES,
  buildAction,
  levelOf,
  nextSentences,
  pickVoice,
  recentTurns,
  speakable,
  spokenPart,
  voiceSystemRules,
} from "./live";
import { VOICE_COPY } from "./copy";

describe("spoken part and build action", () => {
  test("text before the marker is spoken; the instruction is parsed", () => {
    const t = "בטח, אוסיף שמירת ניקוד.\nCRAVIO_BUILD: הוסף שמירת ניקוד גבוה ב-localStorage";
    expect(spokenPart(t)).toBe("בטח, אוסיף שמירת ניקוד.");
    expect(buildAction(t)).toBe("הוסף שמירת ניקוד גבוה ב-localStorage");
  });
  test("a partial marker at the end is held back", () => {
    expect(spokenPart("Sure thing.\nCRAVIO_BU")).toBe("Sure thing.");
    expect(spokenPart("Sure thing. C")).toBe("Sure thing.");
    expect(spokenPart("Use CSS")).toBe("Use CSS");
  });
  test("no marker means no build", () => {
    expect(buildAction("Just chatting.")).toBeNull();
    expect(buildAction("CRAVIO_BUILD: ")).toBeNull();
  });
});

describe("sentence streaming", () => {
  test("only finished sentences are released until final", () => {
    const a = nextSentences("Hello there. How are", 0);
    expect(a.sentences).toEqual(["Hello there."]);
    const b = nextSentences("Hello there. How are you? Fine", a.offset);
    expect(b.sentences).toEqual(["How are you?"]);
    const c = nextSentences("Hello there. How are you? Fine", b.offset, true);
    expect(c.sentences).toEqual(["Fine"]);
  });
  test("a boundary at the very end waits for more text", () => {
    expect(nextSentences("Wait.", 0).sentences).toEqual([]);
    expect(nextSentences("Wait.", 0, true).sentences).toEqual(["Wait."]);
  });
  test("Arabic question mark and Hebrew", () => {
    expect(nextSentences("مرحبا؟ نعم", 0).sentences).toEqual(["مرحبا؟"]);
    expect(nextSentences("שלום! מה", 0).sentences).toEqual(["שלום!"]);
  });
  test("speakable strips markdown, links and emoji", () => {
    expect(speakable("**Bold** [link](http://x.y) 🎉 `code`")).toBe("Bold link code");
  });
});

describe("mic level and barge-in", () => {
  test("silence is zero, loud is high", () => {
    expect(levelOf(new Uint8Array(64).fill(128))).toBe(0);
    expect(levelOf(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 230 : 26)))).toBeGreaterThan(
      0.9,
    );
  });
  test("barge-in needs sustained loud frames while speaking", () => {
    let s = { frames: 0 };
    let hit = false;
    for (let i = 0; i < BARGE_FRAMES; i++) {
      const r = bargeStep(s, { enabled: true, speaking: true, level: 0.6 });
      s = r.state;
      hit = r.interrupt;
    }
    expect(hit).toBe(true);
    expect(bargeStep({ frames: 99 }, { enabled: false, speaking: true, level: 1 }).interrupt).toBe(
      false,
    );
    expect(bargeStep({ frames: 99 }, { enabled: true, speaking: false, level: 1 }).interrupt).toBe(
      false,
    );
  });
});

describe("voices and prompts", () => {
  test("prefers Microsoft natural voices in the language", () => {
    const v = pickVoice(
      [
        { name: "Google US English", lang: "en-US" },
        { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US" },
        { name: "Microsoft Hila - Hebrew", lang: "he-IL" },
      ],
      "en",
    );
    expect(v?.name).toContain("Aria");
    expect(pickVoice([{ name: "x", lang: "fr-FR" }], "he")).toBeNull();
  });
  test("system rules mention the marker and the language", () => {
    const r = voiceSystemRules("executive", "he");
    expect(r).toContain("CRAVIO_BUILD:");
    expect(r).toContain("he-IL");
  });
  test("recent turns are capped", () => {
    const turns = Array.from({ length: 30 }, (_, i) => ({
      role: "user" as const,
      content: `t${i}`,
    }));
    expect(recentTurns(turns).length).toBe(12);
  });
});

describe("voice copy", () => {
  test("all languages have every key", () => {
    const keys = Object.keys(VOICE_COPY.en).sort();
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(VOICE_COPY[l]).sort()).toEqual(keys);
      expect(Object.keys(VOICE_COPY[l].personas).sort()).toEqual([
        "energetic",
        "executive",
        "warm",
      ]);
    }
  });
});

import { firstChunk, sameUtterance } from "./live";

describe("low latency", () => {
  test("first chunk releases at a pause after a few words, or after 8 words", () => {
    expect(firstChunk("Sure, ")).toBe(0);
    const t = "Great idea, adding a high score now";
    expect(t.slice(0, firstChunk(t + " ")).trim()).toBe("Great idea,");
    expect(firstChunk("רעיון מעולה, אני מוסיף עכשיו שמירת ניקוד ")).toBeGreaterThan(0);
    expect(firstChunk("one two three four five six seven eight nine")).toBe(
      "one two three four five six seven eight ".length,
    );
    expect(firstChunk("one two three")).toBe(0);
  });
  test("a late final transcript of the same words is not asked twice", () => {
    expect(sameUtterance("הוסף שמירת ניקוד", "הוסף שמירת ניקוד.")).toBe(true);
    expect(sameUtterance("add score", "add score saving")).toBe(true);
    expect(sameUtterance("make it blue", "add sound")).toBe(false);
  });
});
