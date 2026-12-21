// How many of Cravio's answers the person has read in each creation, kept on the account
// (user metadata "cravio_seen"), so reading on one device clears the unread badge on the others.

export type SeenMap = Record<string, [count: number, at: number]>;
/** Creations remembered; the least recently read are forgotten first. */
export const MAX_SEEN_PROJECTS = 150;

export function readSeenMap(metadata: unknown): SeenMap {
  const raw = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>).cravio_seen : null;
  if (!raw || typeof raw !== "object") return {};
  const out: SeenMap = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v) && typeof v[0] === "number" && typeof v[1] === "number") out[id] = [v[0], v[1]];
  }
  return out;
}

export function seenFor(map: SeenMap, projectId: string): number {
  return map[projectId]?.[0] ?? 0;
}

/** The map with this creation read up to `count` (never lower than before), trimmed to size. */
export function withSeen(map: SeenMap, projectId: string, count: number, now = Date.now()): SeenMap {
  const next: SeenMap = { ...map, [projectId]: [Math.max(count, seenFor(map, projectId)), now] };
  const ids = Object.keys(next);
  if (ids.length <= MAX_SEEN_PROJECTS) return next;
  ids.sort((a, b) => next[b]![1] - next[a]![1]);
  return Object.fromEntries(ids.slice(0, MAX_SEEN_PROJECTS).map((id) => [id, next[id]!]));
}
