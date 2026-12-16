import { describe, expect, test } from "bun:test";
import { BEAT_STYLES, sanitizeBeatSpec, PRO_MAX_SECONDS } from "./spec";
import { beatSystemPrompt } from "./compose";
import {
  cleanClipUrl,
  pickVocalsProvider,
  readVocalsResponse,
  sectionTag,
  singSong,
  vocalCues,
  vocalsJob,
  vocalsRequests,
  VocalsError,
} from "./vocals";

const song = sanitizeBeatSpec(
  {
    title: "אורות העיר",
    genre: "Modern Trap",
    style: "trap",
    bpm: 140,
    key: "F minor",
    sections: [
      { name: "פתיחה", bars: 4, energy: 0.2, lyrics: [] },
      { name: "בית 1", bars: 4, energy: 0.6, lyrics: ["הלילה שלי נדלק", "הלב שלי לא נשבר"] },
      {
        name: "פזמון",
        bars: 4,
        energy: 0.9,
        lyrics: [
          { text: "אורות העיר", bar: 0 },
          { text: "קוראים לי לשיר", bar: 2 },
        ],
      },
      { name: "בית", bars: 4, energy: 0.6, lyrics: ["עוד בית חדש"] },
      { name: "גשר", bars: 2, energy: 0.5, lyrics: ["ואם אפול"] },
      { name: "סיום", bars: 2, energy: 0.2, lyrics: [] },
    ],
  },
  PRO_MAX_SECONDS,
);

const ok = (body: unknown, status = 200) =>
  (async () =>
    new Response(
      typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body),
      { status },
    )) as unknown as typeof fetch;

describe("Cravio Beat styles", () => {
  test("trap and acoustic pop are real styles the composer can pick", () => {
    expect(BEAT_STYLES).toContain("trap");
    expect(BEAT_STYLES).toContain("acoustic");
    expect(song.style).toBe("trap");
    expect(sanitizeBeatSpec({ style: "acoustic", sections: [{ bars: 4 }] }, 300).style).toBe(
      "acoustic",
    );
    const sys = beatSystemPrompt(300);
    expect(sys).toContain('"trap" | "acoustic"');
    expect(sys).toMatch(/RHYME/);
    expect(sys).toContain("Verse 1");
  });
});

describe("AI singer hook", () => {
  test("section names in any language become standard tags", () => {
    expect(sectionTag("בית 2")).toBe("Verse 2");
    expect(sectionTag("פזמון אחרון")).toBe("Chorus");
    expect(sectionTag("Pre-Chorus")).toBe("Pre-Chorus");
    expect(sectionTag("Куплет 1")).toBe("Verse 1");
    expect(sectionTag("Припев")).toBe("Chorus");
    expect(sectionTag("Puente")).toBe("Bridge");
    expect(sectionTag("الجسر")).toBe("Bridge");
    expect(sectionTag("Outro")).toBe("Outro");
  });

  test("builds a full lyric sheet with structure, tags and voice", () => {
    const job = vocalsJob(song, "male");
    expect(job.sections.map((s) => s.tag)).toEqual([
      "Intro",
      "Verse 1",
      "Chorus",
      "Verse 2",
      "Bridge",
      "Outro",
    ]);
    expect(job.sheet).toContain("[Verse 1]\nהלילה שלי נדלק\nהלב שלי לא נשבר");
    expect(job.sheet).toContain("[Chorus]\nאורות העיר");
    expect(job.tags).toContain("808");
    expect(job.tags).toContain("140 bpm");
    expect(job.tags).toContain("male vocals");
    expect(job.sections[2]!.startBar).toBe(8);
  });

  test("cues line the vocals up with the beat", () => {
    const cues = vocalCues(song);
    const bar = (4 * 60) / 140;
    expect(cues[0]).toEqual({ t: Math.round(4 * bar * 1000) / 1000, text: "הלילה שלי נדלק" });
    expect(cues.find((c) => c.text === "קוראים לי לשיר")!.t).toBeCloseTo(10 * bar, 2);
  });

  test("Suno-compatible request carries the sheet and tags", () => {
    const [req] = vocalsRequests(vocalsJob(song), {
      provider: "suno",
      key: "k",
      baseUrl: "https://suno.example.com/",
    });
    expect(req!.url).toBe("https://suno.example.com/api/custom_generate");
    const body = JSON.parse(req!.init.body as string);
    expect(body.make_instrumental).toBe(false);
    expect(body.prompt).toContain("[Chorus]");
    expect(body.tags).toContain("trap");
    expect((req!.init.headers as Record<string, string>).Authorization).toBe("Bearer k");
  });

  test("Udio-compatible request", () => {
    const [req] = vocalsRequests(vocalsJob(song), {
      provider: "udio",
      key: "",
      baseUrl: "https://udio.example.com",
    });
    expect(req!.url).toBe("https://udio.example.com/generate");
    expect(JSON.parse(req!.init.body as string).lyrics).toContain("[Bridge]");
  });

  test("Bark sings each sung section on its own", () => {
    const reqs = vocalsRequests(vocalsJob(song), {
      provider: "bark",
      key: "hf",
      baseUrl: "https://api-inference.huggingface.co",
    });
    expect(reqs.map((r) => r.section)).toEqual([1, 2, 3, 4]);
    expect(reqs[0]!.url).toBe("https://api-inference.huggingface.co/models/suno/bark");
    expect(JSON.parse(reqs[0]!.init.body as string).inputs).toMatch(/^♪ .+ ♪$/);
  });

  test("an instrumental has nothing to sing", () => {
    const inst = sanitizeBeatSpec({ sections: [{ bars: 8 }] }, 300);
    expect(() =>
      vocalsRequests(vocalsJob(inst), {
        provider: "suno",
        key: "",
        baseUrl: "https://s.example.com",
      }),
    ).toThrow(VocalsError);
  });

  test("reads clips and audio, drops unsafe URLs", async () => {
    const cfg = { provider: "suno" as const, key: "", baseUrl: "https://s.example.com" };
    const take = await readVocalsResponse(
      cfg,
      new Response(
        JSON.stringify([
          { id: "a", audio_url: "https://cdn.example.com/a.mp3" },
          { id: "b", audio_url: "javascript:alert(1)" },
        ]),
      ),
    );
    expect(take).toEqual({
      kind: "clips",
      clips: [{ id: "a", audioUrl: "https://cdn.example.com/a.mp3" }],
    });
    expect(cleanClipUrl('https://x.com/a.mp3"><b>')).toBeNull();
    const bark = await singSong(
      vocalsJob(song),
      { provider: "bark", key: "hf", baseUrl: "" },
      ok(new Uint8Array(5000)),
    );
    expect(bark).toHaveLength(4);
    expect(bark[0]).toMatchObject({ kind: "audio", section: 1 });
  });

  test("provider errors become codes", async () => {
    const cfg = { provider: "suno" as const, key: "", baseUrl: "https://s.example.com" };
    const code = async (f: typeof fetch) =>
      singSong(vocalsJob(song), cfg, f).then(
        () => "ok",
        (e: VocalsError) => e.code,
      );
    expect(await code(ok("no", 401))).toBe("VOCALS_KEY_INVALID");
    expect(await code(ok("no", 429))).toBe("VOCALS_RATE_LIMIT");
    expect(await code(ok("no", 500))).toBe("VOCALS_FAILED");
    expect(await code(ok([]))).toBe("VOCALS_FAILED");
  });

  test("picks the configured singer", () => {
    expect(pickVocalsProvider({})).toBeNull();
    expect(pickVocalsProvider({ HF_API_TOKEN: "t" })?.provider).toBe("bark");
    expect(pickVocalsProvider({ UDIO_API_URL: "https://u", HF_API_TOKEN: "t" })?.provider).toBe(
      "udio",
    );
    expect(
      pickVocalsProvider({ SUNO_API_URL: "https://s", UDIO_API_URL: "https://u" })?.provider,
    ).toBe("suno");
  });
});
