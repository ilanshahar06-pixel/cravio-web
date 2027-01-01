import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { newShareId } from "./share-id";

/** Creates an imported creation. ZIP import is a Pro feature checked on the server. */
export const importProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      name: z.string().trim().min(1).max(120),
      code: z.string().min(1).max(200000),
      kind: z.enum(["html", "zip"]),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (data.kind === "zip") {
      const { creditState } = await import("./credits.server");
      const { isPro } = await creditState(context.userId);
      if (!isPro) throw new Error("ייבוא ZIP זמין בלעדית למנויי Pro ⚡");
    }
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, share_id: newShareId(), name: data.name, code: data.code })
      .select("id")
      .single();
    if (error || !row) throw new Error(error?.message ?? "import failed");
    try {
      const { settleReferral } = await import("./referral.server");
      await settleReferral(context.userId);
    } catch {
      /* A referral reward never blocks the import. */
    }
    return row;
  });
