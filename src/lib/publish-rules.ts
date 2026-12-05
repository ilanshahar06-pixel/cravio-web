export const PUBLISH_CATEGORIES = ["space", "racing", "action", "arcade", "puzzle", "versus"] as const;
export type PublishCategory = (typeof PUBLISH_CATEGORIES)[number];

/** Turns any name into a short URL ending (latin letters, digits, dashes). Empty result means "pick a random one". */
export function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

/** Only Pro creators may lock Remix; everyone else is always open. */
export function effectiveRemixLock(wantsLock: boolean, isPro: boolean): boolean {
  return isPro && wantsLock;
}
