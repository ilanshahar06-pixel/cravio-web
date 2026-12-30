import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appendVersion, readVersions } from "./versions";
import { TITLE_MAX, TWEAK_SCALES, applyQuickTweaks } from "./quick-tweak";

/**
 * Quick Tweak, for everyone and free (no credits): the browser sends only the chosen settings,
 * and the server applies them to the saved code with the same pure helper the preview used. The
 * code it replaces is kept as a version, so the Time Machine can bring it back.
 */
export const saveQuickTweak = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        tweaks: z.object({
          title: z.string().max(TITLE_MAX * 2).optional(),
          accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
          scale: z.enum(TWEAK_SCALES).optional(),
        }),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects")
      .select("code, versions")
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!project?.code) throw new Error("notFound");
    const code = applyQuickTweaks(project.code, data.tweaks);
    if (code === project.code) return { saved: false };
    const versions = appendVersion(readVersions(project.versions), project.code, "🎚️");
    const { error } = await context.supabase
      .from("projects")
      .update({ code, versions: versions as unknown as NonNullable<import("@/integrations/supabase/types").Json> })
      .eq("id", data.id)
      .eq("owner_id", context.userId);
    if (error) throw new Error("saveFailed");
    return { saved: true };
  });
