// A natural (neural) voice for reading answers aloud. A dedicated voice provider comes first when
// one is set up (Microsoft, ElevenLabs, OpenAI), then Gemini's voices with the keys Cravio already
// has, then the gateway. Never the device's robotic voice: null means "no natural voice now".
import type { Lang } from "@/lib/langs";
import { failureKind, readPools, rotate } from "../ai/key-pools";
import { pickProvider, synthesizeLine } from "../podcast/tts";
import { DEFAULT_VOICE, providerVoice, speakingStyle, VOICES, type VoiceId } from "./voices";

const GEMINI_VOICE_MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];
/** All tries together must end before the person gives up. */
const TOTAL_MS = 45_000;

/** `source` is who read it: sent back with the next piece, so one answer keeps one voice. */
export type Speech = { audio: string; mime: string; source: string };
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");

export async function naturalSpeech(
  text: string,
  lang: Lang,
  env: NodeJS.ProcessEnv = process.env,
  fetcher: typeof fetch = fetch,
  { voice = DEFAULT_VOICE, source }: { voice?: VoiceId; source?: string } = {},
): Promise<Speech | null> {
  const end = Date.now() + TOTAL_MS;
  const warn = (who: string, e: unknown) => console.warn(`[voice] ${who} → next`, e instanceof Error ? e.message.slice(0, 200) : e);

  const dedicated = async (): Promise<Speech | null> => {
    const choice = pickProvider(lang, env);
    if (!choice) return null;
    try {
      const bytes = await synthesizeLine(
        { ...choice, lang, text, voice: providerVoice(choice.provider, voice, lang), prosody: VOICES[voice].prosody },
        fetcher,
      );
      return { audio: b64(bytes), mime: "audio/mpeg", source: choice.provider };
    } catch (e) {
      warn(choice.provider, e);
      return null;
    }
  };

  const gemini = async (): Promise<Speech | null> => {
    const keys = rotate("gemini-voice", readPools(env).gemini).slice(0, 4);
    if (!keys.length) return null;
    const [{ createGoogleGenerativeAI }, { generateSpeech }] = await Promise.all([import("@ai-sdk/google"), import("ai")]);
    type SpeechModel = Parameters<typeof generateSpeech>[0]["model"];
    const missing = new Set<string>();
    // The model that read the previous piece goes first: each model sounds a little different.
    const models = [...GEMINI_VOICE_MODELS].sort((a, b) => Number(source === `gemini:${b}`) - Number(source === `gemini:${a}`));
    // Every key is tried with one model before the next model, for the same reason.
    const dead = new Set<string>();
    for (const model of models) {
      for (const key of keys) {
        const left = end - Date.now();
        if (left < 2000) return null;
        if (missing.has(model)) break;
        if (dead.has(key)) continue;
        try {
          const { audio } = await generateSpeech({
            model: createGoogleGenerativeAI({ apiKey: key, fetch: fetcher }).speech(model) as unknown as SpeechModel,
            text,
            voice: VOICES[voice].gemini,
            instructions: speakingStyle(voice, lang),
            outputFormat: "wav",
            maxRetries: 0,
            abortSignal: AbortSignal.timeout(Math.min(25_000, left)),
          });
          if (audio.uint8Array.length > 1000) return { audio: b64(audio.uint8Array), mime: "audio/wav", source: `gemini:${model}` };
        } catch (e) {
          warn(model, e);
          const kind = failureKind(e);
          if (kind === "model") missing.add(model);
          // Voices have their own quotas, so the key is not put to rest: text answers keep using it.
          if (kind === "key") dead.add(key);
        }
      }
    }
    return null;
  };

  const gateway = async (): Promise<Speech | null> => {
    if (!env.LOVABLE_API_KEY || end - Date.now() <= 2000) return null;
    try {
      const res = await fetcher("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: { "Lovable-API-Key": env.LOVABLE_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai/gpt-4o-mini-tts", voice: VOICES[voice].openai, input: text, instructions: speakingStyle(voice, lang), response_format: "mp3" }),
        signal: AbortSignal.timeout(end - Date.now()),
      });
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 1000) return { audio: b64(bytes), mime: "audio/mpeg", source: "gateway" };
    } catch (e) {
      warn("gateway", e);
    }
    return null;
  };

  const order = [dedicated, gemini, gateway];
  const first = source === "gateway" ? gateway : source?.startsWith("gemini:") ? gemini : dedicated;
  for (const read of [first, ...order.filter((f) => f !== first)]) {
    const got = await read();
    if (got) return got;
  }
  return null;
}
