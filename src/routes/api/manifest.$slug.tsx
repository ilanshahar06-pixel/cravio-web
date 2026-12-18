import { createFileRoute } from "@tanstack/react-router";
import { appManifest } from "@/lib/native-export/android";

// The web app manifest of a published creation, so phones install it as its own app
// and PWABuilder can package it for Google Play.
export const Route = createFileRoute("/api/manifest/$slug")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin
          .from("projects")
          .select("name, tagline")
          .eq("publish_slug", params.slug)
          .eq("is_published", true)
          .maybeSingle();
        if (!data) return new Response("Not found", { status: 404 });
        const origin = new URL(request.url).origin;
        const body = JSON.stringify(
          appManifest({ name: data.name, slug: params.slug, origin, tagline: data.tagline }),
        );
        return new Response(body, {
          headers: {
            "content-type": "application/manifest+json; charset=utf-8",
            "cache-control": "public, max-age=300",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
