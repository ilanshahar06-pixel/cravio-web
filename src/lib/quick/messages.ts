// Chat message extras: build metadata (duration, credits), local 👍/👎 feedback and links.

export type MessageMeta = { ms?: number; credits?: number };

/** Keeps only sane numbers (the meta is shown, never trusted for anything else). */
export function cleanMeta(meta: unknown): MessageMeta | undefined {
  if (!meta || typeof meta !== "object") return undefined;
  const m = meta as Record<string, unknown>;
  const out: MessageMeta = {};
  if (typeof m.ms === "number" && Number.isFinite(m.ms) && m.ms >= 0 && m.ms <= 6 * 3600_000)
    out.ms = Math.round(m.ms);
  if (
    typeof m.credits === "number" &&
    Number.isFinite(m.credits) &&
    m.credits >= 0 &&
    m.credits <= 1000
  )
    out.credits = m.credits;
  return out.ms === undefined && out.credits === undefined ? undefined : out;
}

/** "12s", "1m 05s", "1h 02m". */
export function formatDuration(ms: number | undefined): string | null {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export type Feedback = "up" | "down";

/** A stable key for a message: its place and a short hash of its text. */
export function messageKey(index: number, content: string): string {
  let h = 2166136261;
  for (let i = 0; i < Math.min(content.length, 2000); i++) {
    h ^= content.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${index}:${(h >>> 0).toString(36)}`;
}

const FEEDBACK_KEY = (projectId: string) => `cravio:feedback:${projectId}`;
type Store = Pick<Storage, "getItem" | "setItem">;

export function readFeedback(store: Store | null, projectId: string): Record<string, Feedback> {
  try {
    const raw = store?.getItem(FEEDBACK_KEY(projectId));
    const v = raw ? (JSON.parse(raw) as unknown) : {};
    return v && typeof v === "object" ? (v as Record<string, Feedback>) : {};
  } catch {
    return {};
  }
}

/** Sets (or, when the same value is set again, clears) a message's feedback. */
export function toggleFeedback(
  current: Record<string, Feedback>,
  key: string,
  value: Feedback,
): Record<string, Feedback> {
  const next = { ...current };
  if (next[key] === value) delete next[key];
  else next[key] = value;
  return next;
}

export function writeFeedback(
  store: Store | null,
  projectId: string,
  fb: Record<string, Feedback>,
) {
  try {
    store?.setItem(FEEDBACK_KEY(projectId), JSON.stringify(fb));
  } catch {
    // ignore
  }
}

/** A link that opens the creation's chat at this message. */
export function messageLink(origin: string, projectId: string, index: number): string {
  return `${origin}/build/${projectId}#msg-${index}`;
}

export function readMessageHash(hash: string): number | null {
  const m = /^#msg-(\d{1,4})$/.exec(hash);
  return m ? Number(m[1]) : null;
}

/** The text put in the prompt bar when replying to (quoting) an answer. */
export function quoteFor(content: string, max = 600): string {
  const clean = content
    .replace(/```[\s\S]*?```/g, "[…]")
    .replace(/\s+\n/g, "\n")
    .trim();
  const cut = clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
  return `${cut
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n")}\n\n`;
}
