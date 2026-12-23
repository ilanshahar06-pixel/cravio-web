// Posts build/publish alerts to the Slack and Discord channels a person connected. Never throws.
import { webhookBody, webhookKind, type WebhookEvent } from "./webhooks";

const SITE = () => (process.env.PUBLIC_SITE_URL?.trim() || "https://cravio-web.lovable.app").replace(/\/$/, "");

export async function notifyWebhooks(userId: string, event: Exclude<WebhookEvent, "test">, opts: { name: string; path: string }): Promise<number> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("connector_webhooks").select("kind, url, lang").eq("user_id", userId);
    if (error || !data?.length) return 0;
    const url = `${SITE()}${opts.path}`;
    const results = await Promise.all(
      (data as { kind: string; url: string; lang: string | null }[]).map(async (h) => {
        const kind = webhookKind(h.url);
        if (!kind) return false;
        const res = await fetch(h.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(webhookBody(kind, event, h.lang ?? "en", { name: opts.name, url })),
          signal: AbortSignal.timeout(8000),
        }).catch(() => null);
        return !!res?.ok;
      }),
    );
    return results.filter(Boolean).length;
  } catch {
    return 0;
  }
}
