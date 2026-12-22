import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// The teaser table comes from a later migration, so the generated types do not know it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function teaserBySlug(slug: string): Promise<{ id: string; owner_id: string } | null> {
  const { data, error } = await (await db())
    .from("projects")
    .select("id, owner_id, launch_mode")
    .eq("publish_slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return !error && data?.launch_mode === "teaser" ? data : null;
}

async function waiting(projectId: string): Promise<number | null> {
  const { count, error } = await (await db())
    .from("teaser_signups")
    .select("user_id", { count: "exact", head: true })
    .eq("project_id", projectId);
  return error ? null : (count ?? 0);
}

/** How many people wait for a teaser's launch; null when it is not a teaser (or before the update). */
export const getTeaserWaiting = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const p = await teaserBySlug(data.slug);
    if (!p) return null;
    const count = await waiting(p.id);
    return count === null ? null : { count };
  });

/** Whether the signed-in person is on a teaser's launch list. */
export const getMyTeaserSignup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await teaserBySlug(data.slug);
    if (!p) return { signed: false };
    const { data: row } = await (await db())
      .from("teaser_signups")
      .select("user_id")
      .eq("project_id", p.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    return { signed: !!row };
  });

/** Joins or leaves a teaser's launch list. */
export const toggleTeaserSignup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80), on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await teaserBySlug(data.slug);
    if (!p) throw new Error("TEASER_GONE");
    const t = (await db()).from("teaser_signups");
    const { error } = data.on
      ? await t.upsert({ project_id: p.id, user_id: context.userId }, { onConflict: "project_id,user_id", ignoreDuplicates: true })
      : await t.delete().eq("project_id", p.id).eq("user_id", context.userId);
    if (error) throw new Error("TEASER_NOT_READY");
    return { signed: data.on, count: (await waiting(p.id)) ?? 0 };
  });

/** The creator launches a teaser: it becomes a full release and everyone waiting gets an alert. */
export const launchTeaserNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const p = await teaserBySlug(data.slug);
    if (!p || p.owner_id !== context.userId) throw new Error("TEASER_GONE");
    const admin = await db();
    const { data: row, error } = await admin
      .from("projects")
      .update({ launch_mode: "live", published_at: new Date().toISOString() })
      .eq("id", p.id)
      .eq("owner_id", context.userId)
      .select("name")
      .single();
    if (error) throw new Error(error.message);
    let notified = 0;
    try {
      const { notifyFollowersOfPublish } = await import("./community/notify.server");
      notified = await notifyFollowersOfPublish(p.id, context.userId, row.name, data.slug);
    } catch {
      notified = 0;
    }
    return { notified };
  });
