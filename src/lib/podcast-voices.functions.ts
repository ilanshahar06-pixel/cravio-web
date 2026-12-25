import { trimVersions } from "./versions";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { renderPodStudio, type PodLang } from "./podcast/player";
import { readPodSpec } from "./podcast/spec";
import type { TtsLang } from "./podcast/tts";
import { isLang } from "./langs";

/**
 * Cravio Pod studio voices on request (the build already tries once by itself): reads every line
 * with Cravio's neural voice provider, stores the audio and saves the episode with it. Lines that
 * already have audio are not read again. No keys from the person and no credits.
 */
export const renderPodVoices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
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
    const htmlLang = /<html lang="([A-Za-z-]+)"/.exec(project.code)?.[1];
    // Episodes built before 32 languages always carried one of the five; anything unknown is Hebrew as before.
    const lang: TtsLang = isLang(htmlLang) ? htmlLang : "he";

    const { voiceEpisode } = await import("./podcast/voice.server");
    const { voice, read } = await voiceEpisode({
      spec,
      lang,
      userId: context.userId,
      projectId: data.projectId,
    });
    const next = { ...spec, voice };
    const { creditState } = await import("./credits.server");
    const { isPro } = await creditState(context.userId);
    const code = renderPodStudio({ spec: next, lang: lang as PodLang, pro: isPro });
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
    const trimmed = trimVersions(nextVersions);
    const { error } = await context.supabase
      .from("projects")
      .update({
        code,
        versions: trimmed as unknown as NonNullable<
          import("@/integrations/supabase/types").Json
        >,
      })
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);

    // Older audio stays stored, so restored versions of the episode keep their voices.
    return { provider: voice.provider, read, lines: voice.keys.length };
  });
