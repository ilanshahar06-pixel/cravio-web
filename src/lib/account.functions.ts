import { CHAT_UPLOADS_BUCKET } from "./chat-uploads";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveCreationDevice } from "@/lib/auth/creation-device-middleware";
import { MAX_DISPLAY_NAME, cleanDisplayName, looksOfficial } from "./prefs-core";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Changes the public creator name. Names that pass for Cravio itself stay with verified accounts. */
export const updateDisplayName = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ name: z.string().max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const name = cleanDisplayName(data.name);
    if (!name || name.length > MAX_DISPLAY_NAME) throw new Error("invalid_name");
    const db = await admin();
    const { data: row } = await db
      .from("creator_profiles")
      .select("verified")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (looksOfficial(name) && !row?.verified) throw new Error("reserved_name");
    const { error } = row
      ? await db
          .from("creator_profiles")
          .update({ display_name: name })
          .eq("user_id", context.userId)
      : await db.from("creator_profiles").insert({ user_id: context.userId, display_name: name });
    if (error) throw new Error(error.message);
    return { name };
  });

/** Clears the saved conversation of every creation the person owns. Their device copy is cleared in the browser. */
export const deleteAllChatHistory = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("projects")
      .update({
        advisory_chat: [] as unknown as import("@/integrations/supabase/types").Json,
      } as never)
      .eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    // The advisor's general chats, synced across devices (the table may not exist yet).
    await (context.supabase as unknown as { from: (t: string) => { delete: () => { eq: (c: string, v: string) => PromiseLike<unknown> } } })
      .from("advisory_conversations")
      .delete()
      .eq("owner_id", context.userId);
    return { ok: true as const };
  });

/** Deletes the account and everything it owns. The browser asks the person to type their name first. */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ confirm: z.literal("DELETE") }).parse(d))
  .handler(async ({ context }) => {
    const id = context.userId;
    const db = await admin();
    // A paying account's subscription is cancelled first, so nobody is billed for a deleted account.
    // If Stripe can't confirm it, nothing is deleted and the person is told to try again.
    try {
      const { cancelSubscriptionNow } = await import("./payments/stripe.server");
      const r = await cancelSubscriptionNow(id);
      if (r === "cancelled") console.info("[account] subscription cancelled before deletion");
    } catch (e) {
      console.error("[account] subscription cancel failed", e instanceof Error ? e.message.slice(0, 120) : "");
      throw new Error("BILLING_CANCEL_FAILED");
    }
    // Rows that point at the account go first, then the account itself.
    const steps = [
      () => db.from("creator_notifications").delete().eq("recipient_id", id),
      () => db.from("creator_notifications").delete().eq("creator_id", id),
      () => db.from("creator_follows").delete().eq("follower_id", id),
      () => db.from("creator_follows").delete().eq("creator_id", id),
      () => db.from("projects").delete().eq("owner_id", id),
      () => db.from("user_credits").delete().eq("user_id", id),
      () => db.from("creator_profiles").delete().eq("user_id", id),
    ];
    for (const step of steps) {
      const { error } = await step();
      if (error) throw new Error(error.message);
    }
    // Uploaded pictures, if the avatars bucket exists.
    try {
      const { data: files } = await db.storage.from("avatars").list(id);
      if (files?.length)
        await db.storage.from("avatars").remove(files.map((f) => `${id}/${f.name}`));
    } catch {
      // No bucket yet: nothing was uploaded.
    }
    // Large PDFs sent to the AI, if that bucket exists.
    try {
      const uploads = db.storage.from(CHAT_UPLOADS_BUCKET);
      for (let i = 0; i < 20; i++) {
        const { data: files } = await uploads.list(id, { limit: 100 });
        if (!files?.length) break;
        const { error: gone } = await uploads.remove(files.map((f) => `${id}/${f.name}`));
        if (gone) break;
      }
    } catch {
      // No bucket yet: nothing was uploaded.
    }
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
