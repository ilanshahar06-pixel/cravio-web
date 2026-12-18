// Server only: reads a Cravio Pod episode aloud with Cravio's neural voice provider and stores
// one MP3 per line in the public "podcast-audio" bucket. Shared by the build (automatic) and the
// "Studio voice" button in the player (on request).
import { alignVoice, voicedLines, type PodSpec, type PodVoice } from "./spec";
import {
  defaultVoices,
  mapLimit,
  pickProvider,
  synthesizeLine,
  TtsError,
  type TtsEnv,
  type TtsLang,
} from "./tts";

const BUCKET = "podcast-audio";

/** Error codes the app translates: no provider set up, storage missing, or a provider refusal. */
export type VoiceErrorCode =
  | "TTS_NO_PROVIDER"
  | "TTS_STORAGE_MISSING"
  | "TTS_KEY_INVALID"
  | "TTS_RATE_LIMIT"
  | "TTS_FAILED";

export async function voiceEpisode(opts: {
  spec: PodSpec;
  lang: TtsLang;
  userId: string;
  projectId: string;
  env?: TtsEnv;
  fetcher?: typeof fetch;
}): Promise<{ voice: PodVoice; read: number }> {
  const choice = pickProvider(opts.lang, opts.env ?? (process.env as TtsEnv));
  if (!choice) throw new Error("TTS_NO_PROVIDER");
  const voices = defaultVoices(choice.provider, opts.lang);
  // Keep audio already read with the same provider and voices.
  const prev = opts.spec.voice;
  const same = prev && prev.provider === choice.provider && prev.voices.join() === voices.join();
  const aligned: PodVoice = (same ? alignVoice(opts.spec, prev) : null) ?? {
    provider: choice.provider,
    voices,
    keys: [],
    urls: [],
  };
  const lines = voicedLines(opts.spec, choice.provider, voices);
  const urls = lines.map((l) => {
    const i = aligned.keys.indexOf(l.key);
    return i >= 0 ? aligned.urls[i]! : "";
  });
  const todo = lines.map((l, i) => ({ ...l, i })).filter((l) => !urls[l.i]);

  if (todo.length) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const store = supabaseAdmin.storage.from(BUCKET);
    const folder = `${opts.userId}/${opts.projectId}`;
    try {
      await mapLimit(todo, 4, async (line) => {
        const mp3 = await synthesizeLine(
          {
            provider: choice.provider,
            text: line.text,
            voice: line.voice,
            lang: opts.lang,
            key: choice.key,
            baseUrl: choice.baseUrl,
            // Host 1 is voice A (deep, calm); the co-host is voice B (bright, energetic).
            style: line.host === 0 ? "deep" : "bright",
          },
          opts.fetcher,
        );
        const path = `${folder}/${line.key}.mp3`;
        const { error } = await store.upload(path, mp3, {
          contentType: "audio/mpeg",
          upsert: true,
          cacheControl: "31536000",
        });
        if (error)
          throw new Error(
            /bucket not found/i.test(error.message) ? "TTS_STORAGE_MISSING" : error.message,
          );
        urls[line.i] = store.getPublicUrl(path).data.publicUrl;
      });
    } catch (e) {
      if (e instanceof TtsError) throw new Error(e.code);
      throw e;
    }
  }
  return {
    voice: { provider: choice.provider, voices, keys: lines.map((l) => l.key), urls },
    read: todo.length,
  };
}

/** Same as voiceEpisode, but gives up quietly after a time limit: the build must never fail for it. */
export async function tryVoiceEpisode(
  opts: Parameters<typeof voiceEpisode>[0] & { timeoutMs?: number },
): Promise<PodVoice | null> {
  try {
    const res = await Promise.race([
      voiceEpisode(opts),
      new Promise<null>((r) => setTimeout(() => r(null), opts.timeoutMs ?? 60000)),
    ]);
    return res ? res.voice : null;
  } catch {
    return null;
  }
}
