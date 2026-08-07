import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyCredits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { creditState } = await import("./credits.server");
    try {
      return await creditState(context.userId, false);
    } catch {
      const { DAILY_FREE_CREDITS } = await import("./credits.server");
      return {
        isPro: false,
        plan: "free",
        proUntil: null,
        used: DAILY_FREE_CREDITS,
        limit: DAILY_FREE_CREDITS,
        remaining: 0,
        resetsAt: new Date().toISOString(),
      };
    }
  });
