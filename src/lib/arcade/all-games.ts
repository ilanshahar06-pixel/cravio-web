// "All games" in the Arcade holds the catalog and every published community creation together;
// search, the category pills and the Favorites heart filter both the same way.

import type { ArcadeCategory } from "@/lib/arcade-catalog";

export type CommunityGameLike = {
  id: string;
  name: string;
  category: string;
  tagline?: string | null;
  creator_name: string;
};

/**
 * The published creations to show in "All games": matching the search (name, creator or tagline),
 * the category pill ("favorites": only hearted ones), featured creations first, otherwise as listed.
 */
export function filterCommunity<T extends CommunityGameLike>(
  games: T[],
  q: string,
  cat: ArcadeCategory | "all" | "favorites",
  isFavorite: (id: string) => boolean,
  featuredIds: readonly string[] = [],
): T[] {
  const s = q.trim().toLowerCase();
  const featured = new Set(featuredIds);
  return games
    .filter((g) => (cat === "all" ? true : cat === "favorites" ? isFavorite(g.id) : g.category === cat))
    .filter(
      (g) =>
        !s ||
        g.name.toLowerCase().includes(s) ||
        g.creator_name.toLowerCase().includes(s) ||
        (g.tagline ?? "").toLowerCase().includes(s),
    )
    .map((g, i) => ({ g, i }))
    .sort((a, b) => Number(featured.has(b.g.id)) - Number(featured.has(a.g.id)) || a.i - b.i)
    .map(({ g }) => g);
}
