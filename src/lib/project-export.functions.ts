import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Pro-only export of the caller's own project; the browser never decides entitlement. */
export const exportProjectZip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: project, error } = await context.supabase
      .from("projects")
      .select("name, code")
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!project?.code?.trim()) throw new Error("EXPORT_NOT_FOUND");
    const { creditState } = await import("./credits.server");
    const { isPro } = await creditState(context.userId);
    if (!isPro) throw new Error("ייצוא קוד ZIP זמין בלעדית למנויי Pro ⚡");
    const { projectZipBase64 } = await import("./project-export.server");
    return { fileName: project.name, zipBase64: projectZipBase64(project.name, project.code) };
  });
