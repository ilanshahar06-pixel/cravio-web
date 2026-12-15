import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getCreatorProfile = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ creatorId: z.string().uuid(), page: z.number().int().min(0).max(10000).default(0) }).parse(d))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./public-client.server");
    const client = publicClient();
    // Projects are read with the server key and fixed columns, so the public
    // database policy on projects can stay closed.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [identity, creations, followers] = await Promise.all([
      client.from("creator_profiles").select("user_id,display_name,verified,flagship_creator,top5_weeks,top5_streak,total_views").eq("user_id", data.creatorId).single(),
      supabaseAdmin.from("projects").select("id,name,category,tagline,publish_slug,remix_locked,published_at", { count: "exact" }).eq("owner_id", data.creatorId).eq("is_published", true).order("published_at", { ascending: false }).order("id").range(data.page * 12, data.page * 12 + 11),
      client.rpc("creator_follower_count", { creator: data.creatorId }),
    ]);
    if (identity.error || creations.error || followers.error) throw new Error("Creator profile unavailable");
    return { profile: identity.data, projects: creations.data ?? [], total: creations.count ?? 0, followers: followers.data ?? 0 };
  });