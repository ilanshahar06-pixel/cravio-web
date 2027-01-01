// A natural (neural) voice for reading answers aloud. A dedicated voice provider comes first when
// one is set up (Microsoft, ElevenLabs, OpenAI), then Gemini's voices with the keys Cravio already
// has, then the gateway. Never the device's robotic voice: null means "no natural voice now".
import type { Lang } from "@/lib/langs";
import { failureKind, readPools, rotate } from "../ai/key-pools";
import { defaultVoices, pickProvider, synthesizeLine } from "../podcast/tts";

const GEMINI_VOICE_MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];
/** All tries together must end before the person gives up. */
const TOTAL_MS = 45_000;

export type Speech = { audio: string; mime: string };
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");

export async function naturalSpeech(text: string, lang: Lang, env: NodeJS.ProcessEnv = process.env, fetcher: typeof fetch = fetch): Promise<Speech | null> {
  const end = Date.now() + TOTAL_MS;
  const warn = (who: string, e: unknown) => console.warn(`[voice] ${who} → next`, e instanceof Error ? e.message.slice(0, 200) : e);

  const choice = pickProvider(lang, env);
  if (choice) {
    try {
      const bytes = await synthesizeLine({ ...choice, lang, text, voice: defaultVoices(choice.provider, lang)[1], style: "bright" }, fetcher);
      return { audio: b64(bytes), mime: "audio/mpeg" };
    } catch (e) {
      warn(choice.provider, e);
    }
  }

  const keys = rotate("gemini-voice", readPools(env).gemini).slice(0, 4);
  if (keys.length) {
    const [{ createGoogleGenerativeAI }, { generateSpeech }] = await Promise.all([import("@ai-sdk/google"), import("ai")]);
    type SpeechModel = Parameters<typeof generateSpeech>[0]["model"];
    const missing = new Set<string>();
    for (const key of keys) {
      for (const model of GEMINI_VOICE_MODELS) {
        const left = end - Date.now();
        if (left < 2000) return null;
        if (missing.has(model)) continue;
        try {
          const { audio } = await generateSpeech({
            model: createGoogleGenerativeAI({ apiKey: key, fetch: fetcher }).speech(model) as unknown as SpeechModel,
            text,
            voice: "Kore",
            outputFormat: "wav",
            maxRetries: 0,
            abortSignal: AbortSignal.timeout(Math.min(25_000, left)),
          });
          if (audio.uint8Array.length > 1000) return { audio: b64(audio.uint8Array), mime: "audio/wav" };
        } catch (e) {
          warn(model, e);
          const kind = failureKind(e);
          if (kind === "model") missing.add(model);
          // Voices have their own quotas, so the key is not put to rest: text answers keep using it.
          if (kind === "key") break;
        }
      }
    }
  }

  if (env.LOVABLE_API_KEY && end - Date.now() > 2000) {
    try {
      const res = await fetcher("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: { "Lovable-API-Key": env.LOVABLE_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai/gpt-4o-mini-tts", voice: "nova", input: text, response_format: "mp3" }),
        signal: AbortSignal.timeout(end - Date.now()),
      });
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 1000) return { audio: b64(bytes), mime: "audio/mpeg" };
    } catch (e) {
      warn("gateway", e);
    }
  }
  return null;
}
