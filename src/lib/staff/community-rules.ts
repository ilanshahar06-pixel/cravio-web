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
