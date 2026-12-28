import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canEnter, canVote, challengeDbError, championId, nextReset, rankEntries, themeForWeek, weekKey } from "./rules";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
const missing = (e: { message?: string } | null | undefined) => !!e && /does not exist|schema cache|relation/i.test(e.message ?? "");

export type ChallengeEntryView = {
  id: string;
  projectId: string;
  name: string;
  slug: string | null;
  cover: string | null;
  creatorId: string;
  creatorName: string;
  votes: number;
  createdAt: string;
};
export type WeeklyChallengeView = {
  /** False until the challenge tables exist: the banner shows the theme and an empty state. */
  ready: boolean;
  weekKey: string;
  theme: string;
  title: string | null;
  brief: string | null;
  votingOpen: boolean;
  endsAt: string;
  entries: ChallengeEntryView[];
  championId: string | null;
};

/** This week's challenge row, created on first use (the server is the only writer). */
async function currentChallenge(d: Awaited<ReturnType<typeof db>>, now = new Date()) {
  const key = weekKey(now);
  const { data, error } = await d.from("arcade_challenges").select("id, theme, title, brief, voting_open, ends_at").eq("week_key", key).maybeSingle();
  if (error) return { error };
  if (data) return { row: data as { id: string; theme: string; title: string | null; brief: string | null; voting_open: boolean; ends_at: string } };
  const fresh = { week_key: key, theme: themeForWeek(key), starts_at: `${key}T00:00:00Z`, ends_at: nextReset(now).toISOString() };
  const ins = await d.from("arcade_challenges").upsert(fresh, { onConflict: "week_key" }).select("id, theme, title, brief, voting_open, ends_at").single();
  return ins.error ? { error: ins.error } : { row: ins.data };
}

/** Every vote row for these entries, read in pages (a response is capped at the server's max rows). */
async function allVotes(d: Awaited<ReturnType<typeof db>>, ids: string[]): Promise<{ data: { entry_id: string }[] }> {
  const PAGE = 1000;
  const out: { entry_id: string }[] = [];
  for (let from = 0; from < 200_000; from += PAGE) {
    const { data, error } = await d.from("challenge_votes").select("entry_id").in("entry_id", ids).order("entry_id").order("voter_id").range(from, from + PAGE - 1);
    if (error) break;
    const rows = (data ?? []) as { entry_id: string }[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return { data: out };
}

/** This week's challenge with its ranked entries. Public; never fails because tables are missing. */
export const getWeeklyChallenge = createServerFn({ method: "GET" }).handler(async (): Promise<WeeklyChallengeView> => {
  const now = new Date();
  const key = weekKey(now);
  const fallback: WeeklyChallengeView = { ready: false, weekKey: key, theme: themeForWeek(key), title: null, brief: null, votingOpen: false, endsAt: nextReset(now).toISOString(), entries: [], championId: null };
  try {
    const d = await db();
    const cur = await currentChallenge(d, now);
    if (!cur.row) return fallback;
    const c = cur.row;
    // Entries a community manager hid are left out (the column comes from a later update).
    let res = await d.from("challenge_entries").select("id, project_id, user_id, created_at, hidden").eq("challenge_id", c.id).limit(200);
    if (res.error && missing(res.error)) res = await d.from("challenge_entries").select("id, project_id, user_id, created_at").eq("challenge_id", c.id).limit(200);
    if (res.error) return fallback;
    const entries = ((res.data ?? []) as { id: string; project_id: string; user_id: string; created_at: string; hidden?: boolean }[]).filter((e) => !e.hidden);
    const ids = entries.map((e) => e.id);
    const [votes, projects, profiles] = await Promise.all([
      ids.length ? allVotes(d, ids) : { data: [] },
      entries.length ? d.from("projects").select("id, name, publish_slug, is_published").in("id", entries.map((e) => e.project_id)) : { data: [] },
      entries.length ? d.from("creator_profiles").select("user_id, display_name").in("user_id", entries.map((e) => e.user_id)) : { data: [] },
    ]);
    const count = new Map<string, number>();
    for (const v of (votes.data ?? []) as { entry_id: string }[]) count.set(v.entry_id, (count.get(v.entry_id) ?? 0) + 1);
    const proj = new Map(((projects.data ?? []) as { id: string; name: string; publish_slug: string | null; is_published: boolean }[]).map((p) => [p.id, p]));
    const names = new Map(((profiles.data ?? []) as { user_id: string; display_name: string | null }[]).map((p) => [p.user_id, p.display_name]));
    // Covers come from a later update, so they are read separately and optional.
    const covers = entries.length
      ? await d.from("projects").select("id, cover_url").in("id", entries.map((e) => e.project_id)).then((r: { data: { id: string; cover_url: string | null }[] | null; error: unknown }) => (r.error ? new Map() : new Map((r.data ?? []).map((p) => [p.id, p.cover_url]))), () => new Map())
      : new Map();
    const view: ChallengeEntryView[] = entries
      .filter((e) => proj.get(e.project_id)?.is_published)
      .map((e) => ({
        id: e.id,
        projectId: e.project_id,
        name: proj.get(e.project_id)!.name,
        slug: proj.get(e.project_id)!.publish_slug,
        cover: (covers.get(e.project_id) as string | null | undefined) ?? null,
        creatorId: e.user_id,
        creatorName: names.get(e.user_id) ?? "Cravio Creator",
        votes: count.get(e.id) ?? 0,
        createdAt: e.created_at,
      }));
    const ranked = rankEntries(view);
    return { ready: true, weekKey: key, theme: c.theme, title: c.title, brief: c.brief, votingOpen: c.voting_open && now < new Date(c.ends_at), endsAt: c.ends_at, entries: ranked, championId: championId(ranked) };
  } catch {
    return fallback;
  }
});

/** The signed-in person's votes this week and their published creations (for the picker). */
export const getMyChallengeState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const d = await db();
    const { data: published } = await d.from("projects").select("id, name").eq("owner_id", context.userId).eq("is_published", true).order("updated_at", { ascending: false }).limit(50);
    const { data: votes, error } = await d.from("challenge_votes").select("entry_id").eq("voter_id", context.userId).limit(500);
    return { userId: context.userId, published: (published ?? []) as { id: string; name: string }[], votedEntryIds: error ? [] : ((votes ?? []) as { entry_id: string }[]).map((v) => v.entry_id) };
  });

export const submitChallengeEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const cur = await currentChallenge(d);
    if (!cur.row) throw new Error(missing(cur.error) ? "notReady" : "failed");
    const { data: p } = await d.from("projects").select("owner_id, is_published").eq("id", data.projectId).maybeSingle();
    const { data: dup } = await d.from("challenge_entries").select("id").eq("challenge_id", cur.row.id).eq("project_id", data.projectId).maybeSingle();
    const check = canEnter({ userId: context.userId, ownerId: p?.owner_id ?? "", published: !!p?.is_published, alreadyEntered: !!dup, endsAt: new Date(cur.row.ends_at) });
    if (check !== "ok") throw new Error(check);
    const { error } = await d.from("challenge_entries").insert({ challenge_id: cur.row.id, project_id: data.projectId, user_id: context.userId });
    if (error) throw new Error(challengeDbError(error, "alreadyEntered"));
    return { ok: true };
  });

/** Casts or takes back a vote. The database refuses self-votes and duplicates as well. */
export const setChallengeVote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ entryId: z.string().uuid(), on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const { data: e, error: eErr } = await d.from("challenge_entries").select("user_id, challenge_id").eq("id", data.entryId).maybeSingle();
    if (eErr) throw new Error(challengeDbError(eErr));
    if (!e) throw new Error("notFound");
    if (data.on) {
      const h = await d.from("challenge_entries").select("hidden").eq("id", data.entryId).maybeSingle();
      if (!h.error && h.data?.hidden) throw new Error("notFound");
    }
    const { data: c } = await d.from("arcade_challenges").select("voting_open, ends_at").eq("id", e.challenge_id).maybeSingle();
    // Once voting closes, the standings are final: votes can no longer be taken back either.
    if (!data.on) {
      if (!c?.voting_open || new Date() >= new Date(c.ends_at)) throw new Error("votingClosed");
      const del = await d.from("challenge_votes").delete().eq("entry_id", data.entryId).eq("voter_id", context.userId);
      if (del.error) throw new Error(challengeDbError(del.error));
      return { ok: true };
    }
    const { data: had } = await d.from("challenge_votes").select("entry_id").eq("entry_id", data.entryId).eq("voter_id", context.userId).maybeSingle();
    const check = canVote({ voterId: context.userId, entryOwnerId: e.user_id, alreadyVoted: !!had, votingOpen: !!c?.voting_open && new Date() < new Date(c.ends_at) });
    if (check !== "ok") throw new Error(check);
    const { error } = await d.from("challenge_votes").insert({ entry_id: data.entryId, voter_id: context.userId });
    if (error) throw new Error(challengeDbError(error));
    return { ok: true };
  });
