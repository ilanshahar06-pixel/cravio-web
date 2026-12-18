import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  PWABUILDER_ANDROID_ENDPOINT,
  pwabuilderAndroidOptions,
  pwabuilderManualUrl,
} from "./native-export/android";

const PRO_ONLY = "ייצוא לחנויות זמין בלעדית למנויי Pro ⚡";

async function requirePro(userId: string) {
  const { creditState } = await import("./credits.server");
  const { isPro } = await creditState(userId);
  if (!isPro) throw new Error(PRO_ONLY);
}

async function publicOrigin(): Promise<string> {
  const { getRequest } = await import("@tanstack/react-start/server");
  const req = getRequest();
  const fwdHost = req.headers.get("x-forwarded-host");
  const url = new URL(req.url);
  const host = fwdHost || url.host;
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  return `${proto === "http" && !/^(localhost|127\.)/.test(host) ? "https" : proto}://${host}`;
}

function randomSecret(): string {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a))
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 20);
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * Packages a published creation as an Android app with PWABuilder's cloud packager:
 * a ZIP holding an installable APK, a signed AAB for Google Play and the new signing key.
 */
export const buildAndroidPackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requirePro(context.userId);
    const { data: row } = await context.supabase
      .from("projects")
      .select("name, tagline, publish_slug, is_published")
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!row) throw new Error("לא נמצא");
    if (!row.is_published || !row.publish_slug)
      return { ok: false as const, reason: "unpublished" as const, manualUrl: null };
    const origin = await publicOrigin();
    const manualUrl = pwabuilderManualUrl(origin, row.publish_slug);
    const { data: profile } = await context.supabase
      .from("creator_profiles")
      .select("display_name")
      .eq("user_id", context.userId)
      .maybeSingle();
    const options = pwabuilderAndroidOptions(
      { name: row.name, slug: row.publish_slug, origin, tagline: row.tagline },
      profile?.display_name ?? "Cravio Creator",
    );
    const storePassword = randomSecret();
    options.signing.storePassword = storePassword;
    options.signing.keyPassword = storePassword;
    try {
      const res = await fetch(PWABUILDER_ANDROID_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/zip" },
        body: JSON.stringify(options),
        signal: AbortSignal.timeout(150_000),
      });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !/zip|octet-stream/.test(type)) {
        console.error("[android] packager", res.status, (await res.text()).slice(0, 300));
        return { ok: false as const, reason: "service" as const, manualUrl };
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      return {
        ok: true as const,
        zipBase64: toBase64(bytes),
        fileName: `${options.packageId}-android.zip`,
        packageId: options.packageId,
        storePassword,
      };
    } catch (e) {
      console.error("[android] packager failed", e);
      return { ok: false as const, reason: "service" as const, manualUrl };
    }
  });
