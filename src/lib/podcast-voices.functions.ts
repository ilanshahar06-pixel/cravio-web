import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { renderPodStudio, type PodLang } from "./podcast/player";
import { alignVoice, readPodSpec, voicedLines, type PodVoice } from "./podcast/spec";
import {
  defaultVoices,
  mapLimit,
  pickProvider,
  synthesizeLine,
  TTS_PROVIDERS,
  TtsError,
  type TtsLang,
} from "./podcast/tts";

const BUCKET = "podcast-audio";

/**
 * Cravio Pod studio voices: reads every line of the episode with a neural voice, stores the
 * audio, and saves the episode with it. Lines that already have audio are not read again.
 * With the person's own provider key it is free; with Cravio's studio keys it costs credits.
 */
export const renderPodVoices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        projectId: z.string().uuid(),
        own: z
          .object({ provider: z.enum(TTS_PROVIDERS), key: z.string().min(8).max(300) })
          .optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects")
      .select("code, versions, owner_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");
    const spec = readPodSpec(project.code);
    if (!spec || !project.code) throw new Error("זה לא פרק של Cravio Pod");
    const lang = (/<html lang="(he|en|ar|ru|es)"/.exec(project.code)?.[1] ?? "he") as TtsLang;

    const choice = pickProvider(lang, data.own, process.env);
    if (!choice) throw new Error("TTS_NO_PROVIDER");
    const voices = defaultVoices(choice.provider, lang);
    // Keep audio already read with the same provider and voices.
    const same =
      spec.voice &&
      spec.voice.provider === choice.provider &&
      spec.voice.voices.join() === voices.join();
    const aligned: PodVoice = (same ? alignVoice(spec, spec.voice) : null) ?? {
      provider: choice.provider,
      voices,
      keys: [],
      urls: [],
    };
    const lines = voicedLines(spec, choice.provider, voices);
    const urls = lines.map((l) => {
      const i = aligned.keys.indexOf(l.key);
      return i >= 0 ? aligned.urls[i] : "";
    });
    const todo = lines.map((l, i) => ({ ...l, i })).filter((l) => !urls[l.i]);

    let receipt: import("./credits.server").ChargeReceipt = null;
    if (todo.length && !choice.own) {
      const { chargeCredits } = await import("./credits.server");
      const { ACTION_COSTS } = await import("./credit-plans");
      receipt = await chargeCredits(context.userId, ACTION_COSTS.heavy.max);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const store = supabaseAdmin.storage.from(BUCKET);
    const folder = `${context.userId}/${data.projectId}`;
    try {
      await mapLimit(todo, 4, async (line) => {
        const mp3 = await synthesizeLine({
          provider: choice.provider,
          text: line.text,
          voice: line.voice,
          lang,
          key: choice.key,
          baseUrl: choice.baseUrl,
        });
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
      if (receipt) {
        const { refundCredits } = await import("./credits.server");
        await refundCredits(context.userId, receipt).catch(() => {});
      }
      if (e instanceof TtsError) throw new Error(e.code);
      throw e;
    }

    const voice: PodVoice = {
      provider: choice.provider,
      voices,
      keys: lines.map((l) => l.key),
      urls,
    };
    const next = { ...spec, voice };
    const code = renderPodStudio({ spec: next, lang: lang as PodLang });
    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const versions: Ver[] = Array.isArray(project.versions as unknown)
      ? (project.versions as unknown as Ver[])
      : [];
    const nextVersions: Ver[] = [
      ...versions,
      {
        id: crypto.randomUUID(),
        code: project.code,
        at: new Date().toISOString(),
        prompt: "✨ 🎙️ HD",
      },
    ];
    const favs = nextVersions.filter((v) => v.favorite);
    const rest = nextVersions.filter((v) => !v.favorite).slice(-20);
    const { error } = await context.supabase
      .from("projects")
      .update({
        code,
        versions: [...favs, ...rest] as unknown as NonNullable<
          import("@/integrations/supabase/types").Json
        >,
      })
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);

    // Older audio stays stored, so restored versions of the episode keep their voices.
    return { provider: choice.provider, own: choice.own, read: todo.length, lines: lines.length };
  });
