import { describe, expect, test } from "bun:test";
import { renderPodStudio } from "./player";
import {
  alignVoice,
  isVoiceUrl,
  podLineKey,
  readPodSpec,
  sanitizePodSpec,
  voicedLines,
  voiceReady,
} from "./spec";
import {
  defaultVoices,
  mapLimit,
  pickProvider,
  providerSupports,
  synthesizeLine,
  TtsError,
  ttsRequest,
} from "./tts";
import {
  cleanVoiceKey,
  loadVoiceKeys,
  maskVoiceKey,
  ownVoiceKey,
  saveVoiceKeys,
  voiceErrorText,
} from "../voice-keys";

const AUDIO = "https://abc.supabase.co/storage/v1/object/public/podcast-audio/u/p/";

const episode = sanitizePodSpec({
  title: "Night talk",
  format: "duo",
  hosts: [{ name: "Noa" }, { name: "Ari" }],
  segments: [
    {
      topic: "Intro",
      lines: [
        { host: 0, text: "Hello and welcome" },
        { host: 1, text: "Hi there" },
      ],
    },
    { topic: "Mars", lines: [{ host: 0, text: "Mars is red" }] },
  ],
});

function fakeFetch(status: number, bytes = 4000) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 200 ? new Uint8Array(bytes) : "nope", { status });
  }) as unknown as typeof fetch;
  return { fetcher, calls };
}

describe("neural TTS provider", () => {
  test("OpenAI asks tts-1-hd for MP3", () => {
    const { url, init } = ttsRequest({
      provider: "openai",
      key: "sk-test",
      voice: "nova",
      text: "Hello",
      lang: "en",
    });
    expect(url).toBe("https://api.openai.com/v1/audio/speech");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer sk-test");
    expect(JSON.parse(init.body as string)).toEqual({
      model: "tts-1-hd",
      voice: "nova",
      input: "Hello",
      response_format: "mp3",
    });
  });

  test("ElevenLabs sends the key in its header and uses v3 for Hebrew", () => {
    const he = ttsRequest({
      provider: "elevenlabs",
      key: "xi",
      voice: "a/b",
      text: "שלום",
      lang: "he",
    });
    expect(he.url).toContain("/v1/text-to-speech/a%2Fb?output_format=mp3_44100_128");
    expect((he.init.headers as Record<string, string>)["xi-api-key"]).toBe("xi");
    expect(JSON.parse(he.init.body as string).model_id).toBe("eleven_v3");
    const en = ttsRequest({
      provider: "elevenlabs",
      key: "xi",
      voice: "v",
      text: "Hi",
      lang: "en",
    });
    expect(JSON.parse(en.init.body as string).model_id).toBe("eleven_multilingual_v2");
  });

  test("Kokoro goes to the configured OpenAI-compatible server", () => {
    const { url, init } = ttsRequest({
      provider: "kokoro",
      key: "",
      voice: "af_heart",
      text: "Hi",
      lang: "en",
      baseUrl: "https://tts.example.com/",
    });
    expect(url).toBe("https://tts.example.com/v1/audio/speech");
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  test("long text is capped", () => {
    const { init } = ttsRequest({
      provider: "openai",
      key: "k",
      voice: "nova",
      text: "a".repeat(9000),
      lang: "en",
    });
    expect(JSON.parse(init.body as string).input.length).toBe(4000);
  });

  test("two distinct default voices per provider", () => {
    for (const p of ["openai", "elevenlabs", "kokoro"] as const) {
      const [a, b] = defaultVoices(p, "en");
      expect(a).not.toBe(b);
    }
    expect(defaultVoices("kokoro", "es")[0]).toMatch(/^ef_/);
    expect(providerSupports("kokoro", "he")).toBe(false);
    expect(providerSupports("openai", "he")).toBe(true);
  });

  test("own key wins, then ElevenLabs, OpenAI, Kokoro", () => {
    const env = {
      ELEVENLABS_API_KEY: "e",
      OPENAI_API_KEY: "o",
      KOKORO_TTS_URL: "https://k.example.com",
    };
    expect(pickProvider("en", { provider: "openai", key: "mine" }, env)).toEqual({
      provider: "openai",
      key: "mine",
      own: true,
    });
    expect(pickProvider("en", undefined, env)?.provider).toBe("elevenlabs");
    expect(pickProvider("en", undefined, { OPENAI_API_KEY: "o" })?.provider).toBe("openai");
    expect(
      pickProvider("en", undefined, { KOKORO_TTS_URL: "https://k.example.com" })?.provider,
    ).toBe("kokoro");
    expect(pickProvider("he", undefined, { KOKORO_TTS_URL: "https://k.example.com" })).toBeNull();
    expect(pickProvider("en", undefined, {})).toBeNull();
  });

  test("a user can never point the server at their own Kokoro URL", () => {
    expect(pickProvider("en", { provider: "kokoro", key: "x" }, {})).toBeNull();
  });

  test("synthesizes audio bytes", async () => {
    const { fetcher, calls } = fakeFetch(200);
    const bytes = await synthesizeLine(
      { provider: "openai", key: "k", voice: "nova", text: "Hi", lang: "en" },
      fetcher,
    );
    expect(bytes.length).toBe(4000);
    expect(calls).toHaveLength(1);
  });

  test("maps provider failures to error codes", async () => {
    const job = {
      provider: "openai" as const,
      key: "k",
      voice: "nova",
      text: "Hi",
      lang: "en" as const,
    };
    const code = async (status: number, bytes?: number) => {
      try {
        await synthesizeLine(job, fakeFetch(status, bytes).fetcher);
        return "ok";
      } catch (e) {
        return e instanceof TtsError ? e.code : "other";
      }
    };
    expect(await code(401)).toBe("TTS_KEY_INVALID");
    expect(await code(403)).toBe("TTS_KEY_INVALID");
    expect(await code(429)).toBe("TTS_RATE_LIMIT");
    expect(await code(500)).toBe("TTS_FAILED");
    expect(await code(200, 10)).toBe("TTS_FAILED");
    const broken = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    await expect(synthesizeLine(job, broken)).rejects.toThrow(TtsError);
  });

  test("mapLimit keeps order and its limit", async () => {
    let active = 0,
      peak = 0;
    const out = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return n * 2;
    });
    expect(out).toEqual([2, 4, 6, 8, 10, 12, 14]);
    expect(peak).toBeLessThanOrEqual(3);
  });
});

describe("studio voice alignment", () => {
  test("line keys depend on provider, voice and words", () => {
    const k = podLineKey("openai", "nova", "Hi");
    expect(k).toMatch(/^[0-9a-f]{16}$/);
    expect(podLineKey("openai", "nova", "Hi")).toBe(k);
    expect(podLineKey("openai", "onyx", "Hi")).not.toBe(k);
    expect(podLineKey("openai", "nova", "Hi!")).not.toBe(k);
  });

  test("each host reads with their own voice", () => {
    const lines = voicedLines(episode, "openai", ["nova", "onyx"]);
    expect(lines.map((l) => l.voice)).toEqual(["nova", "onyx", "nova"]);
  });

  test("an edit keeps unchanged lines and re-reads the rest", () => {
    const lines = voicedLines(episode, "openai", ["nova", "onyx"]);
    const voice = {
      provider: "openai" as const,
      voices: ["nova", "onyx"],
      keys: lines.map((l) => l.key),
      urls: lines.map((l) => AUDIO + l.key + ".mp3"),
    };
    expect(voiceReady({ ...episode, voice })).toBe(true);
    const edited = sanitizePodSpec({
      ...episode,
      segments: [
        episode.segments[0],
        { topic: "Mars", lines: [{ host: 0, text: "Mars is cold" }] },
      ],
    });
    const aligned = alignVoice(edited, voice)!;
    expect(aligned.urls[0]).toBe(voice.urls[0]);
    expect(aligned.urls[1]).toBe(voice.urls[1]);
    expect(aligned.urls[2]).toBe("");
    expect(voiceReady({ ...edited, voice: aligned })).toBe(false);
    expect(alignVoice(edited, undefined)).toBeNull();
  });

  test("only Cravio's own audio bucket is trusted", () => {
    expect(isVoiceUrl(AUDIO + "a.mp3")).toBe(true);
    expect(isVoiceUrl("http://abc.supabase.co/storage/v1/object/public/podcast-audio/a.mp3")).toBe(
      false,
    );
    expect(isVoiceUrl("https://evil.com/storage/v1/object/public/podcast-audio/a.mp3")).toBe(false);
    expect(isVoiceUrl("https://abc.supabase.co/storage/v1/object/public/covers/a.mp3")).toBe(false);
    expect(isVoiceUrl(AUDIO + 'a.mp3"><script>')).toBe(false);
  });

  test("the voice survives the player round trip, bad URLs dropped", () => {
    const lines = voicedLines(episode, "elevenlabs", ["v1", "v2"]);
    const spec = sanitizePodSpec({
      ...episode,
      voice: {
        provider: "elevenlabs",
        voices: ["v1", "v2"],
        keys: lines.map((l) => l.key),
        urls: [AUDIO + "1.mp3", "javascript:alert(1)", AUDIO + "3.mp3"],
      },
    });
    expect(spec.voice?.urls).toEqual([AUDIO + "1.mp3", "", AUDIO + "3.mp3"]);
    const back = readPodSpec(renderPodStudio({ spec, lang: "en" }));
    expect(back?.voice?.provider).toBe("elevenlabs");
    expect(back?.voice?.urls[0]).toBe(AUDIO + "1.mp3");
  });

  test("the player has the voice engine selector", () => {
    const html = renderPodStudio({ spec: episode, lang: "he" });
    expect(html).toContain('id="cp-engine"');
    expect(html).toContain("__cravioPodVoices");
  });
});

describe("own voice keys", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  test("saved locally, cleaned, and ElevenLabs first", () => {
    const s = mem();
    saveVoiceKeys({ openai: "  sk-" + "a".repeat(30) + "  ", elevenlabs: "short" }, s);
    expect(loadVoiceKeys(s)).toEqual({ openai: "sk-" + "a".repeat(30) });
    saveVoiceKeys({ openai: "sk-" + "a".repeat(30), elevenlabs: "sk_" + "b".repeat(30) }, s);
    expect(ownVoiceKey(loadVoiceKeys(s))?.provider).toBe("elevenlabs");
    saveVoiceKeys({}, s);
    expect(loadVoiceKeys(s)).toEqual({});
  });

  test("keys are validated and masked", () => {
    expect(cleanVoiceKey("has space in it 1234567890")).toBeNull();
    expect(maskVoiceKey("sk-1234567890abcdef")).toBe("sk-1••••cdef");
    expect(voiceErrorText("he", "TTS_KEY_INVALID")).toContain("המפתח");
    expect(voiceErrorText("es", "boom")).toContain("créditos");
  });
});
