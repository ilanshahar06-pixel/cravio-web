import { createFileRoute } from "@tanstack/react-router";
import { iconPng } from "@/lib/native-export/png";

// A generated PNG app icon for a published creation (?size=192|512, &maskable=1).
export const Route = createFileRoute("/api/app-icon/$slug")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const url = new URL(request.url);
        const size = [48, 72, 96, 144, 180, 192, 256, 384, 512].includes(
          Number(url.searchParams.get("size")),
        )
          ? Number(url.searchParams.get("size"))
          : 512;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin
          .from("projects")
          .select("name")
          .eq("publish_slug", params.slug)
          .eq("is_published", true)
          .maybeSingle();
        if (!data) return new Response("Not found", { status: 404 });
        const png = iconPng(
          data.name,
          size,
          url.searchParams.get("maskable") === "1" ? "maskable" : "any",
        );
        return new Response(new Blob([new Uint8Array(png)], { type: "image/png" }), {
          headers: {
            "content-type": "image/png",
            "cache-control": "public, max-age=86400",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
