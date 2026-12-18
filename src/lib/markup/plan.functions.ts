import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_PLAN_INPUT, MIN_PLAN_INPUT, parsePlan, planSystem } from "./plan";

/** A roadmap and a few questions for a build idea. Free: it never touches credits. */
export const planBuild = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        prompt: z.string().trim().min(MIN_PLAN_INPUT).max(MAX_PLAN_INPUT),
        lang: z.enum(["he", "en", "ar", "ru", "es"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { quickText } = await import("../ai-text.server");
    for (let attempt = 0; attempt < 2; attempt++) {
      const plan = parsePlan(await quickText(planSystem(data.lang), data.prompt));
      if (plan) return plan;
    }
    throw new Error("no plan");
  });
