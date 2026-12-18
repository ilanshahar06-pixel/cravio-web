/** A saved checkpoint of a creation (projects.versions). */
export type Version = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };

export const MAX_VERSIONS = 20;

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

/** Adds the code being replaced as a checkpoint; favorites are kept, then the last 20 others. */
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
  const favs = next.filter((v) => v.favorite);
  const rest = next.filter((v) => !v.favorite).slice(-MAX_VERSIONS);
  return [...favs, ...rest].sort((a, b) => a.at.localeCompare(b.at));
}
