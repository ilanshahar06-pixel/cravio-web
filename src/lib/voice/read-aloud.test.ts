import { describe, expect, test } from "bun:test";
import { readingLang, readingPieces } from "./read-aloud";
import { naturalSpeech } from "./natural-voice.server";

describe("what is read aloud", () => {
  test("no code, links or symbols; each list item is a sentence", () => {
    expect(readingPieces("## מה עשיתי\n- **הוספתי** כפתור\n- תיקנתי `app.js`\n```js\nlet x = 1;\n```\nראו [כאן](https://a.b/c)")).toEqual([
      "מה עשיתי. הוספתי כפתור. תיקנתי app.js. ראו כאן.",
    ]);
    expect(readingPieces("```js\nx\n```")).toEqual([]);
    expect(readingPieces("| a | b |\n|---|---|\n| c | d |")).toEqual(["a, b. c, d."]);
  });
  test("a dot inside a number or a file name doesn't cut it", () => {
    expect(readingPieces("Version 3.5 is out! Nice.").join(" ")).toBe("Version 3.5 is out! Nice.");
  });
  test("a long answer is read whole: short first piece, then longer ones within the limit", () => {
    const text = Array.from({ length: 80 }, (_, i) => `Sentence number ${i} says something useful here.`).join(" ");
    const p = readingPieces(text);
    expect(p[0]!.length).toBeLessThanOrEqual(220);
    expect(p.every((x) => x.length <= 700)).toBe(true);
    expect(p.join(" ")).toBe(text);
    const word = readingPieces("א".repeat(2000));
    expect(word.join("").replace(".", "")).toBe("א".repeat(2000));
    expect(word.every((x) => x.length <= 701)).toBe(true);
  });
  test("the voice follows the script of the answer", () => {
    expect(readingLang("שלום, זה app חדש", "en")).toBe("he");
    expect(readingLang("Hello there", "he")).toBe("en");
    expect(readingLang("Hola, ¿qué tal?", "es")).toBe("es");
    expect(readingLang("سلام دنیا", "fa")).toBe("fa");
  });
});

describe("natural voice", () => {
  const pcm = Buffer.alloc(4800, 1).toString("base64");
  test("uses Gemini's voice with the existing keys, falling to the next model when one is missing", async () => {
    const urls: string[] = [];
    const f = (async (url: string) => {
      urls.push(String(url));
      if (urls.length === 1) return new Response(JSON.stringify({ error: { code: 404, message: "not found", status: "NOT_FOUND" } }), { status: 404 });
      return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcm } }] } }] });
    }) as unknown as typeof fetch;
    const r = await naturalSpeech("שלום", "he", { GEMINI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv, f);
    expect(urls).toHaveLength(2);
    expect(r?.mime).toBe("audio/wav");
    expect(Buffer.from(r!.audio, "base64").subarray(0, 4).toString()).toBe("RIFF");
  });
  test("null, never a robotic voice, when nothing is available", async () => {
    expect(await naturalSpeech("hi", "en", {} as NodeJS.ProcessEnv)).toBeNull();
  });
});
