import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { maskWebhook, webhookBody, webhookKind, type WebhookKind } from "./webhooks";
import { figmaBuildPrompt, parseFigmaUrl } from "./figma";

const KINDS = ["slack", "discord"] as const;
const missingTable = (m: string) => /relation|does not exist|schema cache/i.test(m);

/** What is connected for this account: webhooks (masked) and whether Figma import is set up on the server. */
export const getConnectorState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("connector_webhooks" as never).select("kind, url").eq("user_id", context.userId);
    const rows = (error ? [] : (data ?? [])) as unknown as { kind: WebhookKind; url: string }[];
    const hooks: Partial<Record<WebhookKind, string>> = {};
    for (const r of rows) hooks[r.kind] = maskWebhook(r.url);
    return { hooks, webhooksReady: !error, figmaReady: !!process.env.FIGMA_ACCESS_TOKEN?.trim() };
  });

/** Saves a Slack or Discord webhook after a test message reaches the channel. */
export const saveWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: z.enum(KINDS), url: z.string().trim().max(400), lang: z.string().max(5) }).parse(d))
  .handler(async ({ data, context }) => {
    if (webhookKind(data.url) !== data.kind) throw new Error("WEBHOOK_BAD_URL");
    const res = await fetch(data.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(webhookBody(data.kind, "test", data.lang, {})),
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!res || !res.ok) throw new Error("WEBHOOK_UNREACHABLE");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    await db.from("connector_webhooks").delete().eq("user_id", context.userId).eq("kind", data.kind);
    const { error } = await db.from("connector_webhooks").insert({ user_id: context.userId, kind: data.kind, url: data.url, lang: data.lang.slice(0, 2) });
    if (error) throw new Error(missingTable(error.message) ? "WEBHOOK_NOT_READY" : error.message);
    return { masked: maskWebhook(data.url) };
  });

export const removeWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: z.enum(KINDS) }).parse(d))
  .handler(async ({ data, context }) => {
    await context.supabase.from("connector_webhooks" as never).delete().eq("user_id", context.userId).eq("kind", data.kind);
    return { ok: true };
  });

const MAX_IMAGE_BYTES = 4_000_000; // base64 stays under the builder's 5.6M-character attachment cap
const figmaImageHost = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (/\.amazonaws\.com$/.test(u.hostname) || /(^|\.)figma\.com$/.test(u.hostname));
  } catch {
    return false;
  }
};

/** Turns a Figma frame link into a picture plus a build request (the builder's Screenshot to App path). */
export const importFigmaFrame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ url: z.string().max(1000), lang: z.string().max(5) }).parse(d))
  .handler(async ({ data, context }) => {
    // The token belongs to Cravio's owner connection. Other accounts must never use it to
    // read arbitrary private files; they can still use their own Screenshot to App upload.
    const { data: owner, error: ownerError } = await context.supabase
      .from("app_owner_accounts")
      .select("user_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (ownerError || !owner) throw new Error("FIGMA_FORBIDDEN");
    const token = process.env.FIGMA_ACCESS_TOKEN?.trim();
    if (!token) throw new Error("FIGMA_NOT_CONFIGURED");
    const ref = parseFigmaUrl(data.url);
    if (!ref) throw new Error("FIGMA_BAD_URL");
    const api = async (path: string) => {
      const r = await fetch(`https://api.figma.com/v1/${path}`, { headers: { "X-Figma-Token": token }, signal: AbortSignal.timeout(15000) });
      if (r.status === 403 || r.status === 404) throw new Error("FIGMA_NO_ACCESS");
      if (!r.ok) throw new Error("FIGMA_FAILED");
      return r.json() as Promise<any>;
    };
    let nodeId = ref.nodeId;
    let name = "Figma";
    if (nodeId) {
      const j = await api(`files/${ref.fileKey}/nodes?ids=${encodeURIComponent(nodeId)}&depth=1`);
      name = j.nodes?.[nodeId]?.document?.name ?? j.name ?? name;
    } else {
      // No frame picked in the link: the first frame of the first page.
      const j = await api(`files/${ref.fileKey}?depth=2`);
      const frame = j.document?.children?.[0]?.children?.find((n: any) => n.type === "FRAME" || n.type === "COMPONENT") ?? j.document?.children?.[0]?.children?.[0];
      if (!frame?.id) throw new Error("FIGMA_NO_FRAME");
      nodeId = frame.id as string;
      name = frame.name ?? j.name ?? name;
    }
    for (const [format, scale] of [["png", 1], ["jpg", 1], ["jpg", 0.5]] as const) {
      const img = await api(`images/${ref.fileKey}?ids=${encodeURIComponent(nodeId!)}&format=${format}&scale=${scale}`);
      const src = img.images?.[nodeId!];
      if (typeof src !== "string" || !figmaImageHost(src)) throw new Error("FIGMA_FAILED");
      const res = await fetch(src, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error("FIGMA_FAILED");
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > MAX_IMAGE_BYTES) continue;
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      const mime = format === "png" ? "image/png" : "image/jpeg";
      return {
        name: String(name).slice(0, 120),
        prompt: figmaBuildPrompt(String(name), data.lang),
        attachment: { name: `${String(name).slice(0, 60) || "figma"}.${format}`, mime, dataUrl: `data:${mime};base64,${btoa(bin)}` },
      };
    }
    throw new Error("FIGMA_TOO_BIG");
  });
