// Sends push alerts to a person's browsers. Quiet no-op when VAPID keys or the table are missing.
import { pushNotice, type PushKind } from "./push-copy";
import { sendWebPush, vapidFromEnv, type PushSubscriptionKeys } from "./webpush";

type Row = PushSubscriptionKeys & { id: string; user_id: string; lang: string | null };

export const pushVapid = () => vapidFromEnv(process.env as Record<string, string | undefined>);

/** Sends one kind of alert to every browser of these people. Returns how many were delivered. */
export async function pushToUsers(
  userIds: string[],
  kind: PushKind,
  opts: { name?: string; url: string; tag?: string },
): Promise<number> {
  const vapid = pushVapid();
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!vapid || !ids.length) return 0;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  let sent = 0;
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, lang").in("user_id", ids.slice(i, i + 200));
    if (error) return sent; // Table not created yet.
    const rows = (data ?? []) as Row[];
    const gone: string[] = [];
    for (let j = 0; j < rows.length; j += 20) {
      const results = await Promise.all(rows.slice(j, j + 20).map((r) => sendWebPush(r, pushNotice(kind, r.lang, opts), vapid)));
      results.forEach((res, k) => {
        if (res === "sent") sent++;
        if (res === "gone") gone.push(rows[j + k]!.id);
      });
    }
    if (gone.length) await db.from("push_subscriptions").delete().in("id", gone);
  }
  return sent;
}
