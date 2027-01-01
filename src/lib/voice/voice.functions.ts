import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LangSchema } from "@/lib/langs";


/**
 * Reads one short reply sentence with Cravio's own neural voice (Microsoft neural first).
 * Keys are Cravio's server secrets, never the person's. Returns null when no voice provider is
 * set up or it fails: the browser then speaks with its own best voice.
 */
export const speakLive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        text: z.string().min(1).max(400),
        lang: LangSchema,
        voice: z.enum(["deep", "bright"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await (await import("../ai-limits.server")).enforceAiLimit(context.userId, "speech");
    const { pickProvider, defaultVoices, synthesizeLine } = await import("../podcast/tts");
    const choice = pickProvider(data.lang, process.env);
    if (!choice) return { audio: null as string | null };
    const [deep, bright] = defaultVoices(choice.provider, data.lang);
    try {
      const bytes = await synthesizeLine({
        provider: choice.provider,
        key: choice.key,
        baseUrl: choice.baseUrl,
        lang: data.lang,
        text: data.text,
        voice: data.voice === "deep" ? deep : bright,
        style: data.voice,
      });
      return { audio: Buffer.from(bytes).toString("base64") as string | null };
    } catch (e) {
      console.error("Live voice TTS failed", e instanceof Error ? e.message : e);
      return { audio: null as string | null };
    }
  });

/** Max base64 size of a recorded question (about 45 seconds of Opus audio). */
const MAX_AUDIO = 1_400_000;

/**
 * Turns a short recording into text, for browsers without live speech recognition.
 * Returns an empty string when it cannot (the sheet then asks the person to try again).
 */
export const transcribeLive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        audio: z.string().min(100).max(MAX_AUDIO),
        mediaType: z
          .string()
          .regex(/^audio\/[\w.+-]+(;.*)?$/)
          .max(80),
        lang: LangSchema,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await (await import("../ai-limits.server")).enforceAiLimit(context.userId, "transcribe");
    const { generateText } = await import("ai");
    const { hearingModels } = await import("./hearing.server");
    const models = await hearingModels();
    const mediaType = data.mediaType.split(";")[0];
    for (const model of models) {
      try {
        const { text } = await generateText({
          model,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Transcribe this recording exactly, in its spoken language (most likely ${data.lang}). Reply with the words only, nothing else. If nothing is said, reply with an empty line.`,
                },
                { type: "file", data: data.audio, mediaType },
              ],
            },
          ],
        });
        return { text: text.trim().slice(0, 2000) };
      } catch (e) {
        console.error("Live voice transcription failed", e instanceof Error ? e.message : e);
      }
    }
    return { text: "" };
  });

/**
 * One piece (up to 90 seconds) of an attached video's sound, as timed text. `ok: false` means it
 * could not be heard, which is not the same as nothing being said.
 */
export const transcribeVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ audio: z.string().min(40).max(4_000_000) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; text: string }> => {
    await (await import("../ai-limits.server")).enforceAiLimit(context.userId, "transcribe");
    const { generateText } = await import("ai");
    const { hearingModels } = await import("./hearing.server");
    for (const model of await hearingModels()) {
      try {
        const { text } = await generateText({
          model,
          abortSignal: AbortSignal.timeout(45_000),
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `This is the sound of part of a video. Write everything that is said, word for word, in its spoken language. Start a new line at every pause or new speaker, and begin each line with its time from the start of this recording as [m:ss]. Note a clearly audible sound that matters (music, an error beep, laughter) in brackets on its own line. Reply with these lines only. If there is nothing to hear, reply with exactly NONE.`,
                },
                { type: "file", data: data.audio, mediaType: "audio/wav" },
              ],
            },
          ],
        });
        const out = text.trim().slice(0, 8000);
        return { ok: true, text: /^\W*NONE\W*$/i.test(out) ? "" : out };
      } catch (e) {
        console.error("Video transcription failed", e instanceof Error ? e.message : e);
      }
    }
    return { ok: false, text: "" };
  });

/** Reads one piece of an answer aloud in a natural voice. Null when no natural voice is available. */
export const readAloud = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ text: z.string().min(1).max(900), lang: LangSchema }).parse(d))
  .handler(async ({ data, context }): Promise<{ audio: string; mime: string } | null> => {
    await (await import("../ai-limits.server")).enforceAiLimit(context.userId, "speech");
    const { naturalSpeech } = await import("./natural-voice.server");
    return naturalSpeech(data.text, data.lang);
  });
