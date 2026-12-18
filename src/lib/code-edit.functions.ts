import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appendVersion, readVersions } from "./versions";

/** Saves code edited by hand (Pro). The code it replaces is kept as a version. */
export const saveProjectCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), code: z.string().min(1).max(2_000_000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { creditState } = await import("./credits.server");
    const { isPro } = await creditState(context.userId);
    if (!isPro) throw new Error("עריכת קוד זמינה בלעדית למנויי Pro ⚡");
    const { data: project } = await context.supabase
      .from("projects")
      .select("code, versions")
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!project) throw new Error("לא נמצא");
    if (project.code === data.code) return { saved: false };
    const versions = project.code
      ? appendVersion(readVersions(project.versions), project.code, "✏️ </>")
      : readVersions(project.versions);
    const { error } = await context.supabase
      .from("projects")
      .update({
        code: data.code,
        versions: versions as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
      })
      .eq("id", data.id)
      .eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { saved: true };
  });
