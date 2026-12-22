import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { effectiveRemixLock } from "@/lib/publish-rules";
import {
  addWeeks,
  badgesFor,
  growthPct,
  linesOfCode,
  nextReset,
  rankWeek,
  streaks,
  TOP,
  velocityOf,
  weekStart,
  type BadgeId,
  type Velocity,
} from "./hall";

// The Hall of Fame tables come from a later migration, so the generated types do not know them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
type Err = { message?: string; code?: string } | null;

async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** A one-way id for a viewer: their device id and network address, never stored in the clear. */
async function actorId(deviceId: string): Promise<string> {
  let ip = "";
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const h = getRequest().headers;
    ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  } catch {
    // Not in a request.
  }
  return (await sha256(`cravio-play:${ip}:${deviceId}`)).slice(0, 40);
}

async function publishedBySlug(slug: string) {
  const { data } = await (await db())
    .from("projects")
    .select("id, owner_id")
    .eq("publish_slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return data as { id: string; owner_id: string } | null;
}

/** Counts one play per viewer per week. Safe to call on every page view. */
export const recordPlay = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().min(1).max(80), deviceId: z.string().min(6).max(64) }).parse(d),
  )
  .handler(async ({ data }) => {
    const p = await publishedBySlug(data.slug);
    if (!p) return { ok: false };
    const { error } = await (await db())
      .from("creation_plays")
      .upsert(
        { project_id: p.id, actor: await actorId(data.deviceId), week_start: weekStart() },
        { onConflict: "project_id,actor,week_start", ignoreDuplicates: true },
      );
    return { ok: !error };
  });

/** How many times a published creation was played (one per viewer per week); null before the migration. */
export const getPlayCount = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const p = await publishedBySlug(data.slug);
    if (!p) return null;
    const { count, error } = await (await db())
      .from("creation_plays")
      .select("project_id", { count: "exact", head: true })
      .eq("project_id", p.id);
    return error ? null : { count: (count as number | null) ?? 0 };
  });

async function likeCount(projectId: string): Promise<number | null> {
  const { count, error } = await (await db())
    .from("creation_likes")
    .select("project_id", { count: "exact", head: true })
    .eq("project_id", projectId);
  return error ? null : (count ?? 0);
}

/** Likes on a published creation; null before the migration, so the button stays hidden. */
export const getLikes = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const p = await publishedBySlug(data.slug);
    if (!p) return null;
    const count = await likeCount(p.id);
    return count === null ? null : { count };
  });

export const getMyLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await publishedBySlug(data.slug);
    if (!p) return { liked: false };
    const { data: row } = await (await db())
      .from("creation_likes")
      .select("project_id")
      .eq("project_id", p.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    return { liked: !!row };
  });

export const toggleLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await publishedBySlug(data.slug);
    if (!p) throw new Error("Not found");
    const client = await db();
    const { data: row, error } = await client
      .from("creation_likes")
      .select("project_id")
      .eq("project_id", p.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(schemaMissing(error) ? "Likes are not ready yet" : error.message);
    const res = row
      ? await client
          .from("creation_likes")
          .delete()
          .eq("project_id", p.id)
          .eq("user_id", context.userId)
      : await client.from("creation_likes").insert({ project_id: p.id, user_id: context.userId });
    if (res.error) throw new Error(res.error.message);
    return { liked: !row, count: (await likeCount(p.id)) ?? 0 };
  });

async function velocities(week: string): Promise<Velocity[] | null> {
  const { data, error } = (await (await db()).rpc("weekly_velocity", { week })) as {
    data: { project_id: string; plays: number | string; likes: number | string }[] | null;
    error: Err;
  };
  if (error) return null;
  return (data ?? []).map((r) => ({
    project_id: r.project_id,
    plays: Number(r.plays),
    likes: Number(r.likes),
  }));
}

type Pub = {
  id: string;
  owner_id: string;
  name: string;
  tagline: string | null;
  category: string;
  publish_slug: string | null;
  published_at: string | null;
  remix_locked: boolean;
};

async function publishedMap(ids: string[]): Promise<Map<string, Pub>> {
  if (!ids.length) return new Map();
  const { data } = await (await db())
    .from("projects")
    .select("id, owner_id, name, tagline, category, publish_slug, published_at, remix_locked")
    .in("id", ids)
    .eq("is_published", true);
  return new Map(((data ?? []) as Pub[]).map((p) => [p.id, p]));
}

async function creatorNames(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await (await db())
    .from("creator_profiles")
    .select("user_id, display_name")
    .in("user_id", ids);
  return new Map(
    ((data ?? []) as { user_id: string; display_name: string }[]).map((p) => [
      p.user_id,
      p.display_name,
    ]),
  );
}

/** Keeps the creator's lifetime Top 5 counters in step with the stored weeks. */
async function syncCreator(ownerId: string) {
  const client = await db();
  const { data } = await client.from("hall_of_fame").select("week_start").eq("owner_id", ownerId);
  const s = streaks(((data ?? []) as { week_start: string }[]).map((r) => r.week_start));
  await client
    .from("creator_profiles")
    .update({ top5_weeks: s.total, top5_streak: s.best })
    .eq("user_id", ownerId);
}

/**
 * Crowns last week's Top 5 the first time anyone opens the Hall after the Sunday reset.
 * Rows are keyed by (week, rank), so two visitors crowning at once write the same rows once.
 */
async function crown(week: string): Promise<void> {
  const client = await db();
  const { count, error } = await client
    .from("hall_of_fame")
    .select("rank", { count: "exact", head: true })
    .eq("week_start", week);
  if (error || (count ?? 0) > 0) return;
  const rows = await velocities(week);
  if (!rows?.length) return;
  const pubs = await publishedMap(rows.map((r) => r.project_id));
  const ranked = rankWeek(
    rows.filter((r) => pubs.has(r.project_id)),
    (id) => pubs.get(id)?.published_at,
  );
  if (!ranked.length) return;
  const { error: insErr } = await client.from("hall_of_fame").upsert(
    ranked.map((r) => ({
      week_start: week,
      rank: r.rank,
      project_id: r.project_id,
      owner_id: pubs.get(r.project_id)!.owner_id,
      velocity: r.velocity,
    })),
    { onConflict: "week_start,rank", ignoreDuplicates: true },
  );
  if (insErr) return;
  await Promise.all(
    [...new Set(ranked.map((r) => pubs.get(r.project_id)!.owner_id))].map(syncCreator),
  );
}

export type HallEntry = {
  rank: number;
  id: string;
  slug: string | null;
  name: string;
  tagline: string | null;
  category: string;
  ownerId: string;
  creator: string;
  remixLocked: boolean;
  plays: number;
  likes: number;
  velocity: number;
  growth: number | null;
};

/** The live weekly ranking and last week's champion. Null before the migration. */
export const getHallOfFame = createServerFn({ method: "GET" }).handler(async () => {
  const now = Date.now();
  const week = weekStart(now);
  const last = addWeeks(week, -1);
  await crown(last).catch(() => {});
  const [rows, prev] = await Promise.all([velocities(week), velocities(last)]);
  if (!rows) return null;
  const pubs = await publishedMap(rows.map((r) => r.project_id));
  const ranked = rankWeek(
    rows.filter((r) => pubs.has(r.project_id)),
    (id) => pubs.get(id)?.published_at,
    TOP,
  );
  const prevBy = new Map((prev ?? []).map((r) => [r.project_id, velocityOf(r)]));

  const { data: champRow } = await (await db())
    .from("hall_of_fame")
    .select("project_id, owner_id, velocity")
    .eq("week_start", last)
    .eq("rank", 1)
    .maybeSingle();
  const champ = champRow as { project_id: string; owner_id: string; velocity: number } | null;
  const champPub = champ
    ? (await publishedMap([champ.project_id])).get(champ.project_id)
    : undefined;

  const names = await creatorNames([
    ...new Set([
      ...ranked.map((r) => pubs.get(r.project_id)!.owner_id),
      ...(champ ? [champ.owner_id] : []),
    ]),
  ]);
  const entries: HallEntry[] = ranked.map((r) => {
    const p = pubs.get(r.project_id)!;
    return {
      rank: r.rank,
      id: p.id,
      slug: p.publish_slug,
      name: p.name,
      tagline: p.tagline,
      category: p.category,
      ownerId: p.owner_id,
      creator: names.get(p.owner_id) ?? "Cravio Creator",
      remixLocked: p.remix_locked,
      plays: r.plays,
      likes: r.likes,
      velocity: r.velocity,
      growth: growthPct(r.velocity, prevBy.get(r.project_id) ?? 0),
    };
  });
  return {
    weekStart: week,
    resetAt: nextReset(now),
    entries,
    champion:
      champ && champPub
        ? {
            id: champPub.id,
            slug: champPub.publish_slug,
            name: champPub.name,
            ownerId: champ.owner_id,
            creator: names.get(champ.owner_id) ?? "Cravio Creator",
            velocity: champ.velocity,
          }
        : null,
  };
});

/** Everything the ••• Deep Specs sheet shows for a published creation. */
export const getCreationSpecs = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const client = await db();
    const { data: row } = await client
      .from("projects")
      .select("id, owner_id, name, code, created_at, published_at, publish_slug, remix_locked")
      .eq("id", data.id)
      .eq("is_published", true)
      .maybeSingle();
    if (!row) return null;
    const p = row as Pub & { code: string | null; created_at: string };
    const week = weekStart();
    const [names, now, prev, hall, credits] = await Promise.all([
      creatorNames([p.owner_id]),
      velocities(week),
      velocities(addWeeks(week, -1)),
      client.from("hall_of_fame").select("rank, week_start").eq("project_id", p.id),
      p.remix_locked
        ? client
            .from("user_credits")
            .select("plan, pro_until")
            .eq("user_id", p.owner_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const mine = (list: Velocity[] | null) => list?.find((r) => r.project_id === p.id);
    const thisWeek = mine(now);
    const lastWeek = mine(prev);
    const ranks = ((hall.data ?? []) as { rank: number }[]).map((r) => r.rank);
    const { isProActive } = await import("@/lib/credits.server");
    const c = credits.data as { plan: string; pro_until: string | null } | null;
    return {
      id: p.id,
      name: p.name,
      slug: p.publish_slug,
      lines: linesOfCode(p.code),
      createdAt: p.created_at,
      publishedAt: p.published_at,
      creatorId: p.owner_id,
      creator: names.get(p.owner_id) ?? "Cravio Creator",
      plays: thisWeek?.plays ?? 0,
      likes: thisWeek?.likes ?? 0,
      growth: now
        ? growthPct(thisWeek ? velocityOf(thisWeek) : 0, lastWeek ? velocityOf(lastWeek) : 0)
        : null,
      peakRank: ranks.length ? Math.min(...ranks) : null,
      weeksTop5: ranks.length,
      remixLocked: effectiveRemixLock(p.remix_locked, !!(c && isProActive(c.plan, c.pro_until))),
    };
  });

/** A creator's permanent streak badges, from the stored weeks (or the profile counters before the migration). */
export const getCreatorBadges = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ creatorId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<{ badges: BadgeId[]; total: number; best: number }> => {
    const client = await db();
    const { data: rows, error } = await client
      .from("hall_of_fame")
      .select("week_start")
      .eq("owner_id", data.creatorId);
    if (!error) {
      const weeks = ((rows ?? []) as { week_start: string }[]).map((r) => r.week_start);
      const s = streaks(weeks);
      return { badges: badgesFor(weeks), total: s.total, best: s.best };
    }
    const { data: prof } = await client
      .from("creator_profiles")
      .select("top5_weeks, top5_streak")
      .eq("user_id", data.creatorId)
      .maybeSingle();
    const total = (prof as { top5_weeks?: number } | null)?.top5_weeks ?? 0;
    const best = Math.max(
      (prof as { top5_streak?: number } | null)?.top5_streak ?? 0,
      total ? 1 : 0,
    );
    const badges: BadgeId[] = [];
    if (total >= 1) badges.push("finalist");
    if (best >= 2) badges.push("twoWeeks");
    if (best >= 3) badges.push("threeWeeks");
    if (best >= 4) badges.push("legend");
    return { badges, total, best };
  });
