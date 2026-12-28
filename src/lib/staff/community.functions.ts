// Community manager tools (also open to admins and the owner): schedule and edit Weekly
// Challenges, hide invalid entries, and approve or revoke verified Marketplace creators. Every
// change is written to the staff audit log. No access to tickets, prompts, billing or staff.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { CHALLENGE_THEMES, themeForWeek } from "@/lib/challenges/rules";
import { requirePermission, writeAudit } from "./actor.server";
import { BRIEF_MAX, TITLE_MAX, schedulableWeeks, validateChallengeEdit, weekBounds } from "./community-rules";

const fail = (e: { message?: string; code?: string } | null | undefined): never => {
  throw new Error(schemaMissing(e) ? "migration" : "failed");
};

export type StaffChallengeWeek = {
  weekKey: string;
  id: string | null;
  theme: string;
  title: string | null;
  brief: string | null;
  votingOpen: boolean;
  scheduled: boolean;
};

/** This week and the next 12, with what is scheduled (or the built-in theme). */
export const staffListChallenges = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ready: boolean; weeks: StaffChallengeWeek[] }> => {
    const { db } = await requirePermission(context.userId, "community.challenges");
    const weeks = schedulableWeeks();
    const { data, error } = await db.from("arcade_challenges").select("id, week_key, theme, title, brief, voting_open").in("week_key", weeks);
    if (error) {
      if (schemaMissing(error)) return { ready: false, weeks: [] };
      fail(error);
    }
    const byWeek = new Map(((data ?? []) as { id: string; week_key: string; theme: string; title: string | null; brief: string | null; voting_open: boolean }[]).map((r) => [r.week_key, r]));
    return {
      ready: true,
      weeks: weeks.map((k) => {
        const r = byWeek.get(k);
        return r
          ? { weekKey: k, id: r.id, theme: r.theme, title: r.title, brief: r.brief, votingOpen: r.voting_open, scheduled: true }
          : { weekKey: k, id: null, theme: themeForWeek(k), title: null, brief: null, votingOpen: true, scheduled: false };
      }),
    };
  });

/** Creates or edits one week's challenge. Dates always follow the Sunday 00:00 UTC reset. */
export const staffSaveChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        weekKey: z.string().max(10),
        theme: z.enum(CHALLENGE_THEMES),
        title: z.string().max(TITLE_MAX * 2).nullable().optional(),
        brief: z.string().max(BRIEF_MAX * 2).nullable().optional(),
        votingOpen: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { db } = await requirePermission(context.userId, "community.challenges");
    const v = validateChallengeEdit(data);
    if (!v.ok) throw new Error(v.problems[0]);
    const { startsAt, endsAt } = weekBounds(v.value.weekKey);
    const { error } = await db.from("arcade_challenges").upsert(
      { week_key: v.value.weekKey, theme: v.value.theme, title: v.value.title, brief: v.value.brief, voting_open: v.value.votingOpen, starts_at: startsAt, ends_at: endsAt },
      { onConflict: "week_key" },
    );
    if (error) fail(error);
    await writeAudit(db, context.userId, "challenge.edit", "challenge", v.value.weekKey, { theme: v.value.theme, title: v.value.title, votingOpen: v.value.votingOpen });
    return { ok: true };
  });

export type StaffChallengeEntry = { id: string; projectId: string; name: string; slug: string | null; creatorName: string; hidden: boolean; published: boolean; createdAt: string };

/** One week's entries (hidden ones included) for review. */
export const staffListChallengeEntries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ challengeId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ hiddenReady: boolean; entries: StaffChallengeEntry[] }> => {
    const { db } = await requirePermission(context.userId, "community.challenges");
    let hiddenReady = true;
    let res = await db.from("challenge_entries").select("id, project_id, user_id, created_at, hidden").eq("challenge_id", data.challengeId).order("created_at").limit(300);
    if (res.error && schemaMissing(res.error)) {
      hiddenReady = false;
      res = await db.from("challenge_entries").select("id, project_id, user_id, created_at").eq("challenge_id", data.challengeId).order("created_at").limit(300);
    }
    if (res.error) fail(res.error);
    const rows = (res.data ?? []) as { id: string; project_id: string; user_id: string; created_at: string; hidden?: boolean }[];
    const [projects, profiles] = await Promise.all([
      rows.length ? db.from("projects").select("id, name, publish_slug, is_published").in("id", rows.map((r) => r.project_id)) : { data: [] },
      rows.length ? db.from("creator_profiles").select("user_id, display_name").in("user_id", [...new Set(rows.map((r) => r.user_id))]) : { data: [] },
    ]);
    const proj = new Map(((projects.data ?? []) as { id: string; name: string; publish_slug: string | null; is_published: boolean }[]).map((p) => [p.id, p]));
    const names = new Map(((profiles.data ?? []) as { user_id: string; display_name: string | null }[]).map((p) => [p.user_id, p.display_name]));
    return {
      hiddenReady,
      entries: rows.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        name: proj.get(r.project_id)?.name ?? "—",
        slug: proj.get(r.project_id)?.is_published ? (proj.get(r.project_id)?.publish_slug ?? null) : null,
        creatorName: names.get(r.user_id) ?? "Cravio Creator",
        hidden: !!r.hidden,
        published: !!proj.get(r.project_id)?.is_published,
        createdAt: r.created_at,
      })),
    };
  });

export const staffSetEntryHidden = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ entryId: z.string().uuid(), hidden: z.boolean(), note: z.string().max(500).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db } = await requirePermission(context.userId, "community.challenges");
    const { data: row, error } = await db.from("challenge_entries").update({ hidden: data.hidden }).eq("id", data.entryId).select("id").maybeSingle();
    if (error) fail(error);
    if (!row) throw new Error("notFound");
    await writeAudit(db, context.userId, "challenge.entry", "challenge_entry", data.entryId, { hidden: data.hidden, note: data.note?.trim() || null });
    return { ok: true };
  });

// ---------- Verified Marketplace creators ----------

export type StaffCreator = { userId: string; name: string; verified: boolean; listings: number; paidListings: number };

/** Everyone who has listed something, plus everyone already verified. */
export const staffListCreators = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ready: boolean; creators: StaffCreator[] }> => {
    const { db } = await requirePermission(context.userId, "community.verify");
    const [listings, verified] = await Promise.all([
      db.from("marketplace_listings").select("seller_id, price_cents").limit(2000),
      db.from("creator_profiles").select("user_id").eq("verified", true).limit(500),
    ]);
    if (listings.error && schemaMissing(listings.error) && verified.error) return { ready: false, creators: [] };
    const counts = new Map<string, { listings: number; paid: number }>();
    for (const l of (listings.error ? [] : (listings.data ?? [])) as { seller_id: string; price_cents: number }[]) {
      const c = counts.get(l.seller_id) ?? { listings: 0, paid: 0 };
      c.listings += 1;
      if (l.price_cents > 0) c.paid += 1;
      counts.set(l.seller_id, c);
    }
    for (const v of (verified.error ? [] : (verified.data ?? [])) as { user_id: string }[]) if (!counts.has(v.user_id)) counts.set(v.user_id, { listings: 0, paid: 0 });
    const ids = [...counts.keys()].slice(0, 500);
    if (!ids.length) return { ready: !verified.error, creators: [] };
    const profiles = await db.from("creator_profiles").select("user_id, display_name, verified").in("user_id", ids);
    if (profiles.error && schemaMissing(profiles.error)) return { ready: false, creators: [] };
    const prof = new Map(((profiles.data ?? []) as { user_id: string; display_name: string | null; verified: boolean | null }[]).map((p) => [p.user_id, p]));
    return {
      ready: true,
      creators: ids
        .map((id) => ({ userId: id, name: prof.get(id)?.display_name ?? "Cravio Creator", verified: !!prof.get(id)?.verified, listings: counts.get(id)!.listings, paidListings: counts.get(id)!.paid }))
        .sort((a, b) => Number(a.verified) - Number(b.verified) || b.listings - a.listings),
    };
  });

/** Approves or revokes the verified badge. Revoking hides that creator's paid listings at once. */
export const staffSetCreatorVerified = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid(), verified: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db } = await requirePermission(context.userId, "community.verify");
    if (data.userId === context.userId) throw new Error("self");
    let res = await db.from("creator_profiles").update({ verified: data.verified, verified_at: data.verified ? new Date().toISOString() : null }).eq("user_id", data.userId).select("user_id");
    if (res.error && schemaMissing(res.error)) res = await db.from("creator_profiles").update({ verified: data.verified }).eq("user_id", data.userId).select("user_id");
    if (res.error) fail(res.error);
    if (!(res.data ?? []).length) throw new Error("notFound");
    await writeAudit(db, context.userId, "creator.verify", "creator", data.userId, { verified: data.verified });
    return { ok: true };
  });
