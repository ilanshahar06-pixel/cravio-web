// A creation's saved checkpoints (projects.versions). The last 10 are kept automatically, and up
// to 3 can be starred to stay forever.

/** A saved checkpoint of a creation. */
export type Version = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };

export const KEEP_RECENT_VERSIONS = 10;
export const MAX_STARRED_VERSIONS = 3;
/** @deprecated The old name of KEEP_RECENT_VERSIONS. */
export const MAX_VERSIONS = KEEP_RECENT_VERSIONS;

export function readVersions(value: unknown): Version[] {
  return Array.isArray(value)
    ? (value as unknown[]).filter(
        (v): v is Version =>
          !!v &&
          typeof v === "object" &&
          typeof (v as Version).code === "string" &&
          typeof (v as Version).id === "string",
      )
    : [];
}

/** All starred versions plus the latest unstarred ones, in their original order. */
export function trimVersions<V extends { favorite?: boolean }>(versions: V[]): V[] {
  const keep = new Set<V>([
    ...versions.filter((v) => v.favorite),
    ...versions.filter((v) => !v.favorite).slice(-KEEP_RECENT_VERSIONS),
  ]);
  return versions.filter((v) => keep.has(v));
}

/** Adds the code being replaced as a checkpoint; starred ones are kept, then the last 10 others. */
export function appendVersion(
  versions: Version[],
  code: string,
  prompt: string,
  at = new Date(),
): Version[] {
  const next: Version[] = [
    ...versions,
    { id: crypto.randomUUID(), code, at: at.toISOString(), prompt },
  ];
  return trimVersions(next).sort((a, b) => a.at.localeCompare(b.at));
}

/** Stars or unstars one version; refuses a 4th star. */
export function toggleStar<V extends { id: string; favorite?: boolean }>(
  versions: V[],
  id: string,
): { ok: true; versions: V[] } | { ok: false; reason: "limit" | "missing" } {
  const target = versions.find((v) => v.id === id);
  if (!target) return { ok: false, reason: "missing" };
  if (!target.favorite && versions.filter((v) => v.favorite).length >= MAX_STARRED_VERSIONS)
    return { ok: false, reason: "limit" };
  return { ok: true, versions: versions.map((v) => (v.id === id ? { ...v, favorite: !v.favorite } : v)) };
}
