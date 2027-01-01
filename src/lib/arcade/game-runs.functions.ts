import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isGameKey } from "./social";

/** Starts a server-owned game run; its id is required to publish its score. */
export const startGameRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game: z.string().refine(isGameKey) }).parse(d))
  .handler(async ({ data, context }) => {
    const { startRun } = await import("./game-runs.server");
    return { runId: await startRun(context.userId, data.game) };
  });
