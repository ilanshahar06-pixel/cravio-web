// Hall of Fame: creations are ranked by weekly velocity (new plays plus new likes in the current
// week). Weeks run from Sunday 00:00 UTC; at each reset the week's Top 5 is crowned and stored,
// and creators keep their streak badges for good.

export const DAY = 86_400_000;
export const WEEK = 7 * DAY;
export const TOP = 5;

/** The Sunday 00:00 UTC that starts the week of `at`, as YYYY-MM-DD. */
export function weekStart(at: Date | number = Date.now()): string {
  const d = new Date(typeof at === "number" ? at : at.getTime());
  const day = d.getUTCDay(); // 0 = Sunday
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - day * DAY;
  return new Date(start).toISOString().slice(0, 10);
}

export function addWeeks(week: string, n: number): string {
  return new Date(Date.parse(`${week}T00:00:00Z`) + n * WEEK).toISOString().slice(0, 10);
}

/** When the current week's ranking resets (the next Sunday 00:00 UTC), in ms. */
export function nextReset(at: number = Date.now()): number {
  return Date.parse(`${addWeeks(weekStart(at), 1)}T00:00:00Z`);
}

/** Days, hours and minutes left, for the countdown. */
export function countdown(ms: number): { d: number; h: number; m: number } {
  const t = Math.max(0, Math.floor(ms / 60_000));
  return { d: Math.floor(t / 1440), h: Math.floor((t % 1440) / 60), m: t % 60 };
}

export type Velocity = { project_id: string; plays: number; likes: number };

export function velocityOf(v: { plays: number; likes: number }): number {
  return Math.max(0, Math.floor(v.plays)) + Math.max(0, Math.floor(v.likes));
}

/**
 * The week's ranking: highest velocity first; ties go to more likes, then to the earlier
 * publish (it got there first). Creations with no activity are not ranked.
 */
export function rankWeek<T extends Velocity>(
  rows: T[],
  publishedAt: (id: string) => string | null | undefined,
  max = TOP,
): (T & { velocity: number; rank: number })[] {
  return rows
    .map((r) => ({ ...r, velocity: velocityOf(r) }))
    .filter((r) => r.velocity > 0)
    .sort(
      (a, b) =>
        b.velocity - a.velocity ||
        b.likes - a.likes ||
        (publishedAt(a.project_id) ?? "9").localeCompare(publishedAt(b.project_id) ?? "9") ||
        a.project_id.localeCompare(b.project_id),
    )
    .slice(0, max)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

/** Week-over-week growth in percent; null when there is nothing to compare with. */
export function growthPct(thisWeek: number, lastWeek: number): number | null {
  if (lastWeek <= 0) return thisWeek > 0 ? null : 0;
  return Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
}

/** Total weeks in the Top 5, the longest run of weeks in a row, and the run still going. */
export function streaks(
  weeks: string[],
  current = weekStart(),
): { total: number; best: number; current: number } {
  const sorted = [...new Set(weeks)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const w of sorted) {
    run = prev && addWeeks(prev, 1) === w ? run + 1 : 1;
    best = Math.max(best, run);
    prev = w;
  }
  // A run is still going if its last week is the one just crowned (the week before this one).
  const going = prev && (prev === addWeeks(current, -1) || prev === current) ? run : 0;
  return { total: sorted.length, best, current: going };
}

export type BadgeId = "finalist" | "twoWeeks" | "threeWeeks" | "legend";

/** Badges are earned for good: they follow the best run ever, not only the current one. */
export function badgesFor(weeks: string[], current = weekStart()): BadgeId[] {
  const s = streaks(weeks, current);
  const out: BadgeId[] = [];
  if (s.total >= 1) out.push("finalist");
  if (s.best >= 2) out.push("twoWeeks");
  if (s.best >= 3) out.push("threeWeeks");
  if (s.best >= 4) out.push("legend");
  return out;
}

export const BADGE_EMOJI: Record<BadgeId, string> = {
  finalist: "🏆",
  twoWeeks: "🔥",
  threeWeeks: "⚡",
  legend: "👑",
};

/** Lines of code in a creation, ignoring blank lines. */
export function linesOfCode(code: string | null | undefined): number {
  if (!code) return 0;
  return code.split("\n").filter((l) => l.trim()).length;
}
