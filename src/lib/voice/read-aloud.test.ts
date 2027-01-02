import { describe, expect, test } from "bun:test";
import { readingLang, readingPieces } from "./read-aloud";
import { naturalSpeech } from "./natural-voice.server";
import { providerVoice, VOICE_IDS, VOICES } from "./voices";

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
  test("the chosen voice is used, and the source of the last piece is asked first", async () => {
    const calls: { url: string; body: string }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), body: String(init.body) });
      return String(url).includes("gateway")
        ? new Response(new Uint8Array(2000))
        : Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcm } }] } }] });
    }) as unknown as typeof fetch;
    const env = { GEMINI_API_KEY: "k", LOVABLE_API_KEY: "l" } as unknown as NodeJS.ProcessEnv;
    const a = await naturalSpeech("hi", "en", env, f, { voice: "adam" });
    expect(calls[0]!.body).toContain("Charon");
    // The directions travel beside the text, never inside it, so they are not read aloud.
    const part = JSON.parse(calls[0]!.body).contents[0].parts[0];
    expect(part.text).toBe("hi");
    expect(part.speechMetadata.style).toContain("native English accent");
    expect(a?.source).toMatch(/^gemini:/);
    const b = await naturalSpeech("hi", "en", env, f, { voice: "adam", source: "gateway" });
    expect(b?.source).toBe("gateway");
    expect(calls).toHaveLength(2);
    expect(calls[1]!.body).toContain("onyx");
    await naturalSpeech("hi", "en", env, f, { source: "gemini:gemini-2.5-flash-preview-tts" });
    expect(calls[2]!.url).toContain("gemini-2.5-flash-preview-tts");
  });
  test("six different voices at each provider, a woman or a man of the language at Microsoft", () => {
    for (const p of ["gemini", "openai", "elevenlabs", "kokoro"] as const) expect(new Set(VOICE_IDS.map((v) => VOICES[v][p])).size).toBe(6);
    expect(providerVoice("azure", "lia", "he")).toBe("he-IL-HilaNeural");
    expect(providerVoice("azure", "leo", "he")).toBe("he-IL-AvriNeural");
    expect(providerVoice("kokoro", "adam", "es")).toBe("em_alex");
  });
  test("null, never a robotic voice, when nothing is available", async () => {
    expect(await naturalSpeech("hi", "en", {} as NodeJS.ProcessEnv)).toBeNull();
  });
});
