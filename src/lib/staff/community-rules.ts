// Community manager rules for Weekly Challenges: which weeks may be scheduled and what a valid
// edit looks like. Weeks always run Sunday 00:00 UTC to the next Sunday (rules.ts).
import { CHALLENGE_THEMES, nextReset, weekKey, type ChallengeTheme } from "@/lib/challenges/rules";

export const WEEKS_AHEAD = 12;
export const TITLE_MAX = 80;
export const BRIEF_MAX = 280;

export const isSundayKey = (k: unknown): k is string =>
  typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && new Date(`${k}T00:00:00Z`).getUTCDay() === 0 && new Date(`${k}T00:00:00Z`).toISOString().startsWith(k);

/** This week and the next 12, as Sunday keys. */
export function schedulableWeeks(now = new Date(), ahead = WEEKS_AHEAD): string[] {
  const first = new Date(`${weekKey(now)}T00:00:00Z`);
  return Array.from({ length: ahead + 1 }, (_, i) => new Date(first.getTime() + i * 7 * 86_400_000).toISOString().slice(0, 10));
}

export type ChallengeEdit = { weekKey: string; theme: string; title?: string | null; brief?: string | null; votingOpen?: boolean };
export type ChallengeProblem = "week" | "theme" | "title" | "brief";

/** The week's start and end (Sunday to Sunday), as stored. */
export function weekBounds(key: string): { startsAt: string; endsAt: string } {
  const start = new Date(`${key}T00:00:00Z`);
  return { startsAt: start.toISOString(), endsAt: nextReset(start).toISOString() };
}

export function validateChallengeEdit(e: ChallengeEdit, now = new Date()): { ok: true; value: { weekKey: string; theme: ChallengeTheme; title: string | null; brief: string | null; votingOpen: boolean } } | { ok: false; problems: ChallengeProblem[] } {
  const problems: ChallengeProblem[] = [];
  if (!isSundayKey(e.weekKey) || !schedulableWeeks(now).includes(e.weekKey)) problems.push("week");
  if (!(CHALLENGE_THEMES as readonly string[]).includes(e.theme)) problems.push("theme");
  const title = (e.title ?? "").replace(/\s+/g, " ").trim();
  const brief = (e.brief ?? "").replace(/[ \t]+/g, " ").trim();
  if (title.length > TITLE_MAX) problems.push("title");
  if (brief.length > BRIEF_MAX) problems.push("brief");
  if (problems.length) return { ok: false, problems };
  return { ok: true, value: { weekKey: e.weekKey, theme: e.theme as ChallengeTheme, title: title || null, brief: brief || null, votingOpen: e.votingOpen !== false } };
}

// ---------- Creator search (staff "Creators" tab) ----------

export const CREATOR_FILTERS = ["all", "arcade", "marketplace", "verified"] as const;
export type CreatorFilter = (typeof CREATOR_FILTERS)[number];
export const CREATOR_PAGE = 25;
export const CREATOR_QUERY_MAX = 80;
export const DEFAULT_CREATOR_NAME = "Cravio Creator";

export type StaffCreator = {
  userId: string;
  name: string;
  verified: boolean;
  publishedArcadeCount: number;
  listings: number;
  paidListings: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The search text, trimmed and clamped, without control characters. Empty means "no search". */
export function cleanCreatorQuery(q: unknown): string {
  if (typeof q !== "string") return "";
  return q.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, CREATOR_QUERY_MAX);
}

/** The text for a SQL ILIKE pattern: %, _ and \ match themselves. */
export function ilikePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export const isUuid = (s: string) => UUID_RE.test(s);

/**
 * Everyone a staff member may verify: anyone with a creator profile, a published Arcade creation
 * or a Marketplace listing. Then search (name contains the text, or the exact user id), filter,
 * sort (most active first) and one page. No emails are involved anywhere.
 */
export function mergeCreators(
  rows: {
    profiles: readonly { user_id: string; display_name: string | null; verified: boolean | null }[];
    publishedOwners: readonly string[];
    listings: readonly { seller_id: string; price_cents: number | null }[];
  },
  opts: { q?: string; filter?: CreatorFilter; offset?: number; limit?: number } = {},
): { total: number; creators: StaffCreator[] } {
  const byId = new Map<string, StaffCreator>();
  const get = (id: string) => {
    let c = byId.get(id);
    if (!c) {
      c = { userId: id, name: DEFAULT_CREATOR_NAME, verified: false, publishedArcadeCount: 0, listings: 0, paidListings: 0 };
      byId.set(id, c);
    }
    return c;
  };
  for (const p of rows.profiles) {
    const c = get(p.user_id);
    c.name = p.display_name?.trim() || DEFAULT_CREATOR_NAME;
    c.verified = p.verified === true;
  }
  for (const id of rows.publishedOwners) get(id).publishedArcadeCount += 1;
  for (const l of rows.listings) {
    const c = get(l.seller_id);
    c.listings += 1;
    if ((l.price_cents ?? 0) > 0) c.paidListings += 1;
  }
  const q = cleanCreatorQuery(opts.q).toLowerCase();
  const filter = opts.filter ?? "all";
  const list = [...byId.values()].filter((c) => {
    if (q && !(c.name.toLowerCase().includes(q) || c.userId.toLowerCase() === q)) return false;
    if (filter === "arcade") return c.publishedArcadeCount > 0;
    if (filter === "marketplace") return c.listings > 0;
    if (filter === "verified") return c.verified;
    return true;
  });
  list.sort((a, b) => b.publishedArcadeCount + b.listings - (a.publishedArcadeCount + a.listings) || a.name.localeCompare(b.name) || a.userId.localeCompare(b.userId));
  const limit = Math.max(1, Math.min(100, Math.floor(opts.limit ?? CREATOR_PAGE)));
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  return { total: list.length, creators: list.slice(offset, offset + limit) };
}
