// Creator analytics on the server: recording opens/plays from public pages (no sign-in, no
// personal data) and the owner's Stats view.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { STATS_DAYS, aggregateStats, countBy, dayRange, sumOpens, type DailyRow, type StatsProject, type StatsResult } from "./creation-stats";
import { recordEvent } from "./creation-stats.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const target = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("publish"), slug: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/) }),
  z.object({ kind: z.literal("share"), shareId: z.string().regex(/^[A-Za-z0-9_-]{4,80}$/) }),
]);

/** An open or play of a public creation. Always answers quickly; never fails the page. */
export const recordCreationEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ target, event: z.enum(["open", "play"]), deviceId: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    try {
      const d = await db();
      const q =
        data.target.kind === "publish"
          ? d.from("projects").select("id").eq("publish_slug", data.target.slug).eq("is_published", true)
          : d.from("projects").select("id").eq("share_id", data.target.shareId).neq("share_permission", "none");
      const { data: p } = await q.maybeSingle();
      if (!p?.id) return { ok: false };
      return { ok: await recordEvent(d, p.id, data.event, data.deviceId) };
    } catch {
      return { ok: false };
    }
  });

/** The signed-in creator's own numbers: opens, plays, remixes per day, and likes. */
export const getMyCreationStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }).parse(d ?? {}))
  .handler(async ({ data, context }): Promise<StatsResult> => {
    if (!(STATS_DAYS as readonly number[]).includes(data.days)) return { ready: false, reason: "failed" };
    const d = await db();
    const { data: own, error: pErr } = await d.from("projects").select("id, name, is_published, publish_slug").eq("owner_id", context.userId).order("updated_at", { ascending: false }).limit(200);
    if (pErr) return { ready: false, reason: "failed" };
    const projects: StatsProject[] = ((own ?? []) as { id: string; name: string; is_published: boolean; publish_slug: string | null }[]).map((p) => ({ id: p.id, name: p.name, isPublished: p.is_published, slug: p.publish_slug }));
    const days = dayRange(data.days);
    const ids = projects.map((p) => p.id);
    if (!ids.length) {
      // Still tell whether the stats table exists, so a new creator sees the right empty state.
      const probe = await d.from("creation_daily_stats").select("project_id", { head: true, count: "exact" }).limit(1);
      if (probe.error) return { ready: false, reason: schemaMissing(probe.error) ? "migration" : "failed" };
      return { ready: true, days, creations: [], totals: { opens: 0, plays: 0, remixes: 0, likes: 0 } };
    }
    const [stats, likes] = await Promise.all([
      d.from("creation_daily_stats").select("project_id, day, opens, plays, remixes").in("project_id", ids).gte("day", days[0]).limit(20000),
      d.from("creation_likes").select("project_id").in("project_id", ids).limit(50000),
    ]);
    if (stats.error) return { ready: false, reason: schemaMissing(stats.error) ? "migration" : "failed" };
    // Likes come from their own table; before that migration they are simply 0.
    const likeCounts = likes.error ? new Map<string, number>() : countBy((likes.data ?? []) as { project_id: string }[]);
    const { creations, totals } = aggregateStats(projects, (stats.data ?? []) as DailyRow[], likeCounts, days);
    return { ready: true, days, creations, totals };
  });

/**
 * A published creation's views: every device counted once per day (opens in the daily stats).
 * Before that table exists it falls back to the older weekly play count; null when neither exists,
 * so the counter stays hidden instead of showing a made-up 0.
 */
export const getViewCount = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().regex(/^[A-Za-z0-9_-]{1,120}$/) }).parse(d))
  .handler(async ({ data }): Promise<{ count: number } | null> => {
    try {
      const d = await db();
      const { data: p } = await d.from("projects").select("id").eq("publish_slug", data.slug).eq("is_published", true).maybeSingle();
      if (!p?.id) return null;
      const daily = await d.from("creation_daily_stats").select("opens").eq("project_id", p.id).limit(5000);
      if (!daily.error) return { count: sumOpens((daily.data ?? []) as { opens: number | null }[]) };
      const plays = await d.from("creation_plays").select("project_id", { count: "exact", head: true }).eq("project_id", p.id);
      return plays.error ? null : { count: (plays.count as number | null) ?? 0 };
    } catch {
      return null;
    }
  });
