import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cleanSubscription } from "./webpush";
import { LangSchema } from "@/lib/langs";

/** The public VAPID key the browser subscribes with; null when push is not set up on the server. */
export const getPushConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { pushVapid } = await import("./push.server");
  return { publicKey: pushVapid()?.publicKey ?? null };
});

/** Saves this browser's subscription for the signed-in person (one row per browser). */
export const savePushSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ subscription: z.unknown(), lang: LangSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const sub = cleanSubscription(data.subscription);
    if (!sub) throw new Error("PUSH_BAD_SUBSCRIPTION");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    // A browser belongs to whoever signed in on it last.
    await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint).eq("user_id", context.userId);
    const { error } = await db.from("push_subscriptions").insert({ user_id: context.userId, endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, lang: data.lang });
    if (error) throw new Error(/relation|does not exist|schema cache/i.test(error.message) ? "PUSH_NOT_READY" : error.message);
    return { ok: true };
  });

export const removePushSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ endpoint: z.string().max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    await context.supabase.from("push_subscriptions" as never).delete().eq("endpoint", data.endpoint).eq("user_id", context.userId);
    return { ok: true };
  });

/** Sends a test alert to the person's own browsers. */
export const sendTestPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { pushToUsers, pushVapid } = await import("./push.server");
    if (!pushVapid()) return { sent: 0, configured: false };
    const sent = await pushToUsers([context.userId], "test", { url: "/projects", tag: "cravio-test" });
    return { sent, configured: true };
  });
