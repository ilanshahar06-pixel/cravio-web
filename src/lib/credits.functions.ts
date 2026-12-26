import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyCredits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { creditState } = await import("./credits.server");
    return creditState(context.userId);
  });

/** Puts the person on a plan, or back on the free plan. Payments aren't connected yet. */
export const choosePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ plan: z.enum(["free", "starter", "creator", "studio", "max"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    // Paid plans open only through Stripe once payments are on; before that (demo mode) they open
    // for free, as the plans window says.
    if (data.plan !== "free") {
      const { paymentsDemo } = await import("./payments/stripe.server");
      if (!paymentsDemo()) throw new Error("PAYMENT_REQUIRED");
    }
    else {
      // A paid Stripe subscription is cancelled at Stripe (billing portal), never just switched off
      // here, or the person would keep being charged for a plan they no longer have.
      const s = await import("./payments/stripe.server");
      if (s.stripeEnv()) {
        const { subscriptionId } = await s.stripeIdsOf(context.userId);
        if (subscriptionId && (await s.subscriptionStillLive(subscriptionId))) throw new Error("USE_PORTAL");
      }
    }
    const { choosePlan: choose } = await import("./credits.server");
    return choose(context.userId, data.plan);
  });

/** What happens when a plan's credits run out: wait for the reset, pay as you go, or neither yet. */
export const setOverageChoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ choice: z.enum(["wait", "payg"]).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { setOverage } = await import("./credits.server");
    return setOverage(context.userId, data.choice);
  });

export const getMyFixes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { fixState } = await import("./credits.server");
    return fixState(context.userId);
  });
