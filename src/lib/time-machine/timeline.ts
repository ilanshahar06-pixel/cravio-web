// Version Time Machine: the creation's saved versions as checkpoints on one slider, oldest
// first, ending at "now" (the current code). Restoring never deletes anything: the server keeps
// the current code as a version before it goes back.

export type SavedVersion = {
  id: string;
  code: string;
  at: string;
  prompt?: string;
  favorite?: boolean;
};

export type Checkpoint = {
  /** The version id, or "now" for the current code. */
  id: string;
  code: string;
  at: number;
  prompt: string;
  favorite: boolean;
  now: boolean;
};

function isVersion(v: unknown): v is SavedVersion {
  const o = v as SavedVersion | null;
  return !!o && typeof o.id === "string" && typeof o.code === "string" && typeof o.at === "string";
}

/** The checkpoints, oldest first, with the current code last (when there is any). */
export function buildTimeline(
  versions: unknown,
  currentCode: string | null | undefined,
  now = Date.now(),
): Checkpoint[] {
  const list = Array.isArray(versions) ? versions.filter(isVersion) : [];
  const points: Checkpoint[] = list
    .map((v) => {
      const at = Date.parse(v.at);
      return {
        id: v.id,
        code: v.code,
        at: Number.isFinite(at) ? at : 0,
        prompt: typeof v.prompt === "string" ? v.prompt : "",
        favorite: !!v.favorite,
        now: false,
      };
    })
    .filter((p) => p.code)
    .sort((a, b) => a.at - b.at);
  if (currentCode)
    points.push({ id: "now", code: currentCode, at: now, prompt: "", favorite: false, now: true });
  return points;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["week", 7 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

/** "5 minutes ago" in the person's language (just now under a minute). */
export function relativeTime(at: number, now: number, locale: string, justNow: string): string {
  const secs = Math.round((now - at) / 1000);
  if (secs < 60) return justNow;
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (secs >= size) return fmt.format(-Math.floor(secs / size), unit);
  }
  return justNow;
}

/** Where a checkpoint sits on the bar, 0–100 (evenly spaced, so close builds stay apart). */
export function tickPercent(index: number, count: number): number {
  if (count <= 1) return 100;
  return (index / (count - 1)) * 100;
}
