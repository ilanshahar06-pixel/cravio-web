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

/** Starts the free 3-month Pro trial (once per account). */
export const startProTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { creditState } = await import("./credits.server");
    await creditState(context.userId, false).catch(() => null);
    const { data: row } = await supabaseAdmin
      .from("user_credits").select("plan, pro_until").eq("user_id", context.userId).maybeSingle();
    // One trial per account: refuse if a trial was ever started or Pro is already on.
    if (row?.pro_until || row?.plan === "pro") {
      return { ok: false as const, reason: "trial_used" };
    }
    const until = new Date(Date.now() + 90 * 86400 * 1000).toISOString();
    const { error } = await supabaseAdmin
      .from("user_credits").update({ plan: "pro", pro_until: until }).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true as const, proUntil: until };
  });

export const cancelPro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_credits").update({ plan: "free" }).eq("user_id", context.userId);
    return { ok: true };
  });

export const getMyFixes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { fixState } = await import("./credits.server");
    return fixState(context.userId);
  });
