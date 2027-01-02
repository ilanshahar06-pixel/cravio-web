import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
// Neural voices for Cravio Pod. Each podcast line is read by a studio voice provider once, on the
// server, and the audio is stored with the episode, so it plays the same everywhere (and can be
// recorded into audiograms). Keys belong to Cravio (server secrets), never to the person.
// The browser's own speech stays as the instant preview and the fallback.

export const TTS_PROVIDERS = ["azure", "elevenlabs", "openai", "kokoro"] as const;
export type TtsProvider = (typeof TTS_PROVIDERS)[number];
export type TtsLang = Lang;

export const TTS_LABELS: Record<TtsProvider, string> = {
  azure: "Microsoft Neural",
  elevenlabs: "ElevenLabs",
  openai: "OpenAI TTS HD",
  kokoro: "Kokoro",
};

/** Kokoro has no Hebrew, Arabic or Russian voices. */
export function providerSupports(provider: TtsProvider, lang: TtsLang): boolean {
  return provider !== "kokoro" || lang === "en" || lang === "es";
}

/** Voice A is deep, calm and articulate; voice B is bright, energetic and conversational. */
export type CoHostStyle = "deep" | "bright";

/** Microsoft's neural voices (the same family Edge reads with), licensed through Azure AI Speech. */
export const AZURE_VOICES: Record<TtsLang, [deep: string, bright: string]> = localized({
  he: ["he-IL-AvriNeural", "he-IL-HilaNeural"],
  en: ["en-US-AndrewNeural", "en-US-AvaNeural"],
  ar: ["ar-SA-HamedNeural", "ar-SA-ZariyahNeural"],
  ru: ["ru-RU-DmitryNeural", "ru-RU-SvetlanaNeural"],
  es: ["es-ES-AlvaroNeural", "es-ES-ElviraNeural"],
  zh: ["zh-CN-YunxiNeural", "zh-CN-XiaoxiaoNeural"],
  hi: ["hi-IN-MadhurNeural", "hi-IN-SwaraNeural"],
  fr: ["fr-FR-HenriNeural", "fr-FR-DeniseNeural"],
  pt: ["pt-BR-AntonioNeural", "pt-BR-FranciscaNeural"],
  de: ["de-DE-ConradNeural", "de-DE-KatjaNeural"],
  ja: ["ja-JP-KeitaNeural", "ja-JP-NanamiNeural"],
  ko: ["ko-KR-InJoonNeural", "ko-KR-SunHiNeural"],
  it: ["it-IT-DiegoNeural", "it-IT-ElsaNeural"],
  tr: ["tr-TR-AhmetNeural", "tr-TR-EmelNeural"],
  nl: ["nl-NL-MaartenNeural", "nl-NL-ColetteNeural"],
  pl: ["pl-PL-MarekNeural", "pl-PL-ZofiaNeural"],
  uk: ["uk-UA-OstapNeural", "uk-UA-PolinaNeural"],
  fa: ["fa-IR-FaridNeural", "fa-IR-DilaraNeural"],
  bn: ["bn-BD-PradeepNeural", "bn-BD-NabanitaNeural"],
  id: ["id-ID-ArdiNeural", "id-ID-GadisNeural"],
  ur: ["ur-PK-AsadNeural", "ur-PK-UzmaNeural"],
  pcm: ["en-NG-AbeoNeural", "en-NG-EzinneNeural"],
  arz: ["ar-EG-ShakirNeural", "ar-EG-SalmaNeural"],
  mr: ["mr-IN-ManoharNeural", "mr-IN-AarohiNeural"],
  vi: ["vi-VN-NamMinhNeural", "vi-VN-HoaiMyNeural"],
  te: ["te-IN-MohanNeural", "te-IN-ShrutiNeural"],
  sw: ["sw-KE-RafikiNeural", "sw-KE-ZuriNeural"],
  // No Hausa or Shahmukhi Punjabi neural voice yet: Hausa reads in Nigerian English, Western
  // Punjabi with the Urdu voices (same script).
  ha: ["en-NG-AbeoNeural", "en-NG-EzinneNeural"],
  "pa-PK": ["ur-PK-AsadNeural", "ur-PK-UzmaNeural"],
  tl: ["fil-PH-AngeloNeural", "fil-PH-BlessicaNeural"],
  ta: ["ta-IN-ValluvarNeural", "ta-IN-PallaviNeural"],
  yue: ["zh-HK-WanLungNeural", "zh-HK-HiuMaanNeural"],
});

/** How each co-host speaks: a little slower and lower, or a little quicker and brighter. */
export const COHOST_PROSODY: Record<CoHostStyle, { rate: string; pitch: string }> = {
  deep: { rate: "-4%", pitch: "-2Hz" },
  bright: { rate: "+6%", pitch: "+3Hz" },
};

/**
 * The two voices of an episode: [host (voice A, deep), co-host (voice B, bright)].
 * Different voices, so banter sounds like two people.
 */
export function defaultVoices(provider: TtsProvider, lang: TtsLang): [string, string] {
  if (provider === "azure") return AZURE_VOICES[lang];
  if (provider === "openai") return ["onyx", "nova"];
  // ElevenLabs premade voices: "Adam" and "Rachel".
  if (provider === "elevenlabs") return ["pNInz6obpgDQGcFmaJgB", "21m00Tcm4TlvDq8ikWAM"];
  return lang === "es" ? ["em_alex", "ef_dora"] : ["am_michael", "af_heart"];
}

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** SSML for one line: the voice, styled as voice A (deep) or voice B (bright). */
export function azureSsml(text: string, voice: string, style: CoHostStyle, prosody?: TtsJob["prosody"]): string {
  const lang = voice.split("-").slice(0, 2).join("-");
  const p = prosody ?? COHOST_PROSODY[style];
  return (
    `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'>` +
    `<voice name='${escapeXml(voice)}'><prosody rate='${p.rate}' pitch='${p.pitch}'>${escapeXml(text)}</prosody></voice></speak>`
  );
}

export type TtsJob = {
  provider: TtsProvider;
  text: string;
  voice: string;
  lang: TtsLang;
  key: string;
  /** Kokoro: the address of an OpenAI-compatible Kokoro server. Azure: the resource region. */
  baseUrl?: string;
  /** Voice A (deep) or voice B (bright). */
  style?: CoHostStyle;
  /** Azure: the exact pace and tone, instead of a co-host's. */
  prosody?: { rate: string; pitch: string };
};

/** The HTTP request that reads one line aloud as MP3. Pure, so it can be tested. */
export function ttsRequest(job: TtsJob): { url: string; init: RequestInit } {
  const text = job.text.slice(0, 4000);
  if (job.provider === "azure") {
    const region = (job.baseUrl ?? "").toLowerCase().replace(/[^a-z0-9]/g, "") || "westeurope";
    return {
      url: `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
      init: {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": job.key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
          "User-Agent": "cravio-pod",
        },
        body: azureSsml(text, job.voice, job.style ?? "bright", job.prosody),
      },
    };
  }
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

export type TtsChoice = { provider: TtsProvider; key: string; baseUrl?: string };
export type TtsEnv = {
  AZURE_SPEECH_KEY?: string;
  AZURE_SPEECH_REGION?: string;
  ELEVENLABS_API_KEY?: string;
  OPENAI_API_KEY?: string;
  KOKORO_TTS_URL?: string;
  KOKORO_TTS_KEY?: string;
};

/**
 * Which provider reads the episode, from Cravio's own server secrets: Microsoft neural voices
 * first (best Hebrew and Arabic, free tier), then ElevenLabs, OpenAI, Kokoro. Null when none
 * is set up or none speaks this language: the episode then uses the browser's voice.
 */
export function pickProvider(lang: TtsLang, env: TtsEnv): TtsChoice | null {
  if (env.AZURE_SPEECH_KEY)
    return {
      provider: "azure",
      key: env.AZURE_SPEECH_KEY,
      baseUrl: env.AZURE_SPEECH_REGION || "westeurope",
    };
  if (env.ELEVENLABS_API_KEY) return { provider: "elevenlabs", key: env.ELEVENLABS_API_KEY };
  if (env.OPENAI_API_KEY) return { provider: "openai", key: env.OPENAI_API_KEY };
  if (env.KOKORO_TTS_URL && providerSupports("kokoro", lang))
    return { provider: "kokoro", key: env.KOKORO_TTS_KEY ?? "", baseUrl: env.KOKORO_TTS_URL };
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
