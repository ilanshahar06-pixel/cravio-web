// Neural voices for Cravio Pod. Each podcast line is read by a studio voice provider once, on the
// server, and the audio is stored with the episode, so it plays the same everywhere (and can be
// recorded into audiograms). The browser's own speech stays as the free instant preview.

export const TTS_PROVIDERS = ["elevenlabs", "openai", "kokoro"] as const;
export type TtsProvider = (typeof TTS_PROVIDERS)[number];
export type TtsLang = "he" | "en" | "ar" | "ru" | "es";

export const TTS_LABELS: Record<TtsProvider, string> = {
  elevenlabs: "ElevenLabs",
  openai: "OpenAI TTS HD",
  kokoro: "Kokoro",
};

/** Kokoro has no Hebrew, Arabic or Russian voices. */
export function providerSupports(provider: TtsProvider, lang: TtsLang): boolean {
  return provider !== "kokoro" || lang === "en" || lang === "es";
}

/** The two voices of an episode: [host, co-host]. Different voices, so banter sounds like two people. */
export function defaultVoices(provider: TtsProvider, lang: TtsLang): [string, string] {
  if (provider === "openai") return ["nova", "onyx"];
  // ElevenLabs premade voices: "Rachel" and "Adam".
  if (provider === "elevenlabs") return ["21m00Tcm4TlvDq8ikWAM", "pNInz6obpgDQGcFmaJgB"];
  return lang === "es" ? ["ef_dora", "em_alex"] : ["af_heart", "am_michael"];
}

export type TtsJob = {
  provider: TtsProvider;
  text: string;
  voice: string;
  lang: TtsLang;
  key: string;
  /** Kokoro: the address of an OpenAI-compatible Kokoro server. */
  baseUrl?: string;
};

/** The HTTP request that reads one line aloud as MP3. Pure, so it can be tested. */
export function ttsRequest(job: TtsJob): { url: string; init: RequestInit } {
  const text = job.text.slice(0, 4000);
  if (job.provider === "openai") {
    return {
      url: "https://api.openai.com/v1/audio/speech",
      init: {
        method: "POST",
        headers: { Authorization: `Bearer ${job.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "tts-1-hd",
          voice: job.voice,
          input: text,
          response_format: "mp3",
        }),
      },
    };
  }
  if (job.provider === "elevenlabs") {
    return {
      url: `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(job.voice)}?output_format=mp3_44100_128`,
      init: {
        method: "POST",
        headers: {
          "xi-api-key": job.key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          // Multilingual v2 covers English, Arabic, Russian and Spanish; Hebrew needs v3.
          model_id: job.lang === "he" ? "eleven_v3" : "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.42,
            similarity_boost: 0.8,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
      },
    };
  }
  const base = (job.baseUrl ?? "").replace(/\/+$/, "");
  return {
    url: `${base}/v1/audio/speech`,
    init: {
      method: "POST",
      headers: {
        ...(job.key ? { Authorization: `Bearer ${job.key}` } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "kokoro",
        voice: job.voice,
        input: text,
        response_format: "mp3",
      }),
    },
  };
}

/** Why a provider refused, as a code the app translates. */
export class TtsError extends Error {
  constructor(
    public code: "TTS_KEY_INVALID" | "TTS_RATE_LIMIT" | "TTS_FAILED",
    detail = "",
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

/** Reads one line aloud and returns the MP3 bytes. */
export async function synthesizeLine(
  job: TtsJob,
  fetcher: typeof fetch = fetch,
): Promise<Uint8Array> {
  const { url, init } = ttsRequest(job);
  let res: Response;
  try {
    res = await fetcher(url, { ...init, signal: AbortSignal.timeout(60000) });
  } catch (e) {
    throw new TtsError("TTS_FAILED", e instanceof Error ? e.message : String(e));
  }
  if (res.status === 401 || res.status === 403) throw new TtsError("TTS_KEY_INVALID");
  if (res.status === 429) throw new TtsError("TTS_RATE_LIMIT");
  if (!res.ok)
    throw new TtsError(
      "TTS_FAILED",
      `${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`,
    );
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length < 200) throw new TtsError("TTS_FAILED", "empty audio");
  return bytes;
}

export type TtsChoice = { provider: TtsProvider; key: string; baseUrl?: string; own: boolean };

/**
 * Which provider reads the episode: the person's own key first (free for them), else the studio
 * keys Cravio's server has, in order of quality. Null when nothing can read this language.
 */
export function pickProvider(
  lang: TtsLang,
  own: { provider?: TtsProvider; key?: string } | undefined,
  env: {
    ELEVENLABS_API_KEY?: string;
    OPENAI_API_KEY?: string;
    KOKORO_TTS_URL?: string;
    KOKORO_TTS_KEY?: string;
  },
): TtsChoice | null {
  if (own?.provider && own.key && own.provider !== "kokoro" && providerSupports(own.provider, lang))
    return { provider: own.provider, key: own.key, own: true };
  if (env.ELEVENLABS_API_KEY)
    return { provider: "elevenlabs", key: env.ELEVENLABS_API_KEY, own: false };
  if (env.OPENAI_API_KEY) return { provider: "openai", key: env.OPENAI_API_KEY, own: false };
  if (env.KOKORO_TTS_URL && providerSupports("kokoro", lang))
    return {
      provider: "kokoro",
      key: env.KOKORO_TTS_KEY ?? "",
      baseUrl: env.KOKORO_TTS_URL,
      own: false,
    };
  return null;
}

/** Runs `fn` over items, at most `limit` at a time, keeping the order of results. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
