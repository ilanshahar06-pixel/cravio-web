import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appendVersion, readVersions } from "../versions";
import { injectLink, scanScreens } from "./screens";

/**
 * Links a button to a screen, from the multi-screen canvas. The change is made here, from the
 * saved code, so the canvas can only ever add a data-go link (no hand-written code goes through).
 * The code it replaces is kept as a version, so the time machine can undo it.
 */
export const connectScreens = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        anchor: z.number().int().min(0).max(100000),
        target: z.string().regex(/^[A-Za-z0-9_-]{1,60}$/),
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
    if (!project?.code) throw new Error("not found");
    const map = scanScreens(project.code);
    if (!map.screens.some((s) => s.id === data.target)) throw new Error("unknown screen");
    const code = injectLink(project.code, data.anchor, data.target);
    if (!code) throw new Error("unknown element");
    if (code === project.code) return { saved: false };
    const versions = appendVersion(readVersions(project.versions), project.code, "🗺️");
    const { error } = await context.supabase
      .from("projects")
      .update({
        code,
        versions: versions as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
      })
      .eq("id", data.id)
      .eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { saved: true };
  });
