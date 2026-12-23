import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type Row = { id: string; name: string; category: string; tagline: string | null; publish_slug: string | null; remix_locked: boolean; published_at: string | null; cover_url?: string | null; thumbnail_url?: string | null };

/** One page of published creations, with their pictures when those columns exist. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function creationsPage(client: any, creatorId: string, page: number) {
  const base = "id,name,category,tagline,publish_slug,remix_locked,published_at";
  for (const cols of [`${base},cover_url,thumbnail_url`, `${base},cover_url`, base]) {
    const res = await client.from("projects").select(cols, { count: "exact" }).eq("owner_id", creatorId).eq("is_published", true).order("published_at", { ascending: false }).order("id").range(page * 12, page * 12 + 11);
    if (!res.error) return res as { data: Row[] | null; count: number | null; error: null };
  }
  return { data: null, count: 0, error: new Error("projects") };
}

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
      creationsPage(supabaseAdmin, data.creatorId, data.page),
      client.rpc("creator_follower_count", { creator: data.creatorId }),
    ]);
    if (identity.error || creations.error || followers.error) throw new Error("Creator profile unavailable");
    const { cardImageOf } = await import("./covers");
    const { thumbnailOf } = await import("./time-machine/thumbnail");
    const projects = ((creations.data ?? []) as Row[]).map(({ cover_url, thumbnail_url, ...r }) => ({ ...r, image: cardImageOf(cover_url, thumbnailOf(thumbnail_url)) }));
    // A remix of a catalog game without its own picture yet shows that game's real screenshot.
    const bare = projects.filter((p) => !p.image).map((p) => p.id);
    if (bare.length) {
      const { catalogGameIdInCode, catalogShotUrl } = await import("./arcade-art");
      const codes = await supabaseAdmin.from("projects").select("id,code").in("id", bare);
      for (const row of (codes.data ?? []) as { id: string; code: string | null }[]) {
        const id = catalogGameIdInCode(row.code);
        const p = projects.find((x) => x.id === row.id);
        if (p && id) p.image = catalogShotUrl(id);
      }
    }
    return { profile: identity.data, projects, total: creations.count ?? 0, followers: followers.data ?? 0 };
  });
/**
 * The public card shown in the share sheet: display name, verified mark and counts. Public
 * projections only (never an email), so anyone sharing or viewing a creation can see it.
 */
export const getCreatorCard = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ creatorId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./public-client.server");
    const client = publicClient();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profile, count, followers] = await Promise.all([
      client.from("creator_profiles").select("display_name,verified,total_views").eq("user_id", data.creatorId).maybeSingle(),
      supabaseAdmin.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", data.creatorId).eq("is_published", true),
      client.rpc("creator_follower_count", { creator: data.creatorId }),
    ]).catch(() => [{ data: null }, { count: null }, { data: null }] as const);
    const p = profile.data as { display_name: string | null; verified: boolean | null; total_views: number | null } | null;
    return {
      id: data.creatorId,
      name: p?.display_name ?? "Cravio Creator",
      verified: !!p?.verified,
      views: p?.total_views ?? 0,
      creations: ("count" in count ? count.count : null) ?? 0,
      followers: (followers.data as number | null) ?? 0,
    };
  });
