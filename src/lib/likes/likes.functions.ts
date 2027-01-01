import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isLikeKey, type LikeKey } from "./likes";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
const keysInput = z.object({ keys: z.array(z.string()).max(200) });
const split = (keys: string[]) => {
  const ok = keys.filter(isLikeKey);
  return { projects: ok.filter((k) => k.startsWith("p:")).map((k) => k.slice(2)), games: ok.filter((k) => k.startsWith("g:")).map((k) => k.slice(2)) };
};

async function rows(table: string, col: string, ids: string[], userId?: string): Promise<string[] | null> {
  if (!ids.length) return [];
  let q = (await db()).from(table).select(col).in(col, ids).limit(20000);
  if (userId) q = q.eq("user_id", userId);
  const { data, error } = await q;
  return error ? null : (data as Record<string, string>[]).map((r) => r[col]!);
}

/** Heart counts for the given cards; missing tables simply give no counts. */
export const getLikeCounts = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => keysInput.parse(d))
  .handler(async ({ data }) => {
    const { projects, games } = split(data.keys);
    const counts: Record<string, number> = {};
    const d = await db();
    const visible = projects.length
      ? await d.from("projects").select("id").in("id", projects).eq("is_published", true)
      : { data: [], error: null };
    const visibleProjects = visible.error
      ? []
      : ((visible.data ?? []) as { id: string }[]).map((r) => r.id);
    const p = await rows("creation_likes", "project_id", visibleProjects);
    const g = await rows("arcade_game_likes", "game_id", games);
    for (const id of p ?? []) counts[`p:${id}`] = (counts[`p:${id}`] ?? 0) + 1;
    for (const id of g ?? []) counts[`g:${id}`] = (counts[`g:${id}`] ?? 0) + 1;
    if (p) for (const id of visibleProjects) counts[`p:${id}`] ??= 0;
    if (g) for (const id of games) counts[`g:${id}`] ??= 0;
    return { counts };
  });

/** Which of the given cards the signed-in person has hearted. */
export const getMyLikes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => keysInput.parse(d))
  .handler(async ({ data, context }) => {
    const { projects, games } = split(data.keys);
    const p = (await rows("creation_likes", "project_id", projects, context.userId)) ?? [];
    const g = (await rows("arcade_game_likes", "game_id", games, context.userId)) ?? [];
    return { mine: [...p.map((id) => `p:${id}`), ...g.map((id) => `g:${id}`)] as LikeKey[] };
  });

/** Sets a heart on or off (idempotent, so a double tap can't double count). */
export const setLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ key: z.string().refine(isLikeKey), on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const project = data.key.startsWith("p:");
    const id = data.key.slice(2);
    if (project) {
      const { data: p } = await d.from("projects").select("id").eq("id", id).eq("is_published", true).maybeSingle();
      if (!p) throw new Error("Not found");
    } else {
      const { ARCADE_GAMES } = await import("@/lib/arcade-catalog");
      if (!ARCADE_GAMES.some((g) => g.id === id)) throw new Error("Not found");
    }
    const table = project ? "creation_likes" : "arcade_game_likes";
    const col = project ? "project_id" : "game_id";
    const res = data.on
      ? await d.from(table).upsert({ [col]: id, user_id: context.userId }, { onConflict: `${col},user_id`, ignoreDuplicates: true })
      : await d.from(table).delete().eq(col, id).eq("user_id", context.userId);
    if (res.error) throw new Error(/does not exist|schema cache/i.test(res.error.message) ? "LIKES_NOT_READY" : res.error.message);
    const { count } = await d.from(table).select(col, { count: "exact", head: true }).eq(col, id);
    return { count: (count as number | null) ?? 0 };
  });
