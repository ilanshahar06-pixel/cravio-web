import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ARCADE_CATEGORIES, ARCADE_GAMES, filterGames, type ArcadeGame } from "@/lib/arcade-catalog";
import { filterCommunity } from "./all-games";
import { SHELF_COPY, SHELF_PREVIEW, buildShelves, findShelf, itemKey, parseArcadeView, searchActive, shelfPreview, viewParam } from "./shelves";

const G = (id: string, category: ArcadeGame["category"], extra: Partial<ArcadeGame> = {}): ArcadeGame => ({
  id, name: id, category, creator: "Cravio", hue: 200, lines: 100, builtAt: "2026-01-01", publishedAt: "2026-01-02", weeklyGrowth: 0, weeksInTop5: 0, difficulty: 2, maxCombo: 10, ...extra,
});
const C = (id: string, category = "space") => ({ id, name: `Creation ${id}`, category, creator_name: "Dana", tagline: null });

describe("arcade shelves", () => {
  const games = [G("flag", "action", { flagship: true }), G("s1", "space", { weeklyGrowth: 50 }), G("s2", "space", { weeklyGrowth: 10 }), G("r1", "racing", { weeklyGrowth: 30 })];

  it("orders shelves: picks, community second, categories with games, favorites — and leaves out empty ones", () => {
    const ids = buildShelves({ games, community: [C("p1")], likedGames: new Set(["r1"]) }).map((s) => s.id);
    expect(ids).toEqual(["featured", "community", "cat:space", "cat:racing", "cat:action", "favorites"]);
    expect(ids.indexOf("community")).toBe(1);
    const bare = buildShelves({ games, community: [] }).map((s) => s.id);
    expect(bare).not.toContain("community");
    expect(bare[1]).toBe("cat:space");
    expect(bare).not.toContain("favorites");
    expect(bare).not.toContain("cat:puzzle");
    expect(buildShelves({ games: [], community: [] })).toEqual([]);
  });

  it("picks of the week: flagship first, then featured creations, then the week's top games, once each", () => {
    const featured = findShelf(buildShelves({ games, community: [C("p1"), C("p2")], featuredIds: ["p2"] }), "featured")!;
    expect(featured.items.map(itemKey)).toEqual(["g:flag", "p:p2", "g:s1", "g:r1", "g:s2"]);
    expect(shelfPreview(featured).map(itemKey)).toEqual(["g:flag", "p:p2", "g:s1"]);
  });

  it("the main screen shows at most 3 cards per shelf; View all has all of them", () => {
    expect(SHELF_PREVIEW).toBe(3);
    for (const s of buildShelves({ games: ARCADE_GAMES, community: [C("a"), C("b"), C("c"), C("d")] })) {
      expect(shelfPreview(s).length).toBeLessThanOrEqual(3);
      expect(shelfPreview(s).length).toBeGreaterThan(0);
      expect(shelfPreview(s)).toEqual(s.items.slice(0, 3));
    }
    const space = findShelf(buildShelves({ games: ARCADE_GAMES, community: [] }), "cat:space")!;
    expect(space.items.length).toBe(ARCADE_GAMES.filter((g) => g.category === "space").length);
    expect(space.items.every((it) => it.kind === "game" && it.game.category === "space")).toBe(true);
  });

  it("community: featured first; favorites: only hearted games and creations", () => {
    const shelves = buildShelves({ games, community: [C("p1"), C("p2"), C("p3")], featuredIds: ["p3"], likedGames: new Set(["s2"]), likedCommunity: new Set(["p1"]) });
    expect(findShelf(shelves, "community")!.items.map(itemKey)).toEqual(["p:p3", "p:p1", "p:p2"]);
    expect(findShelf(shelves, "favorites")!.items.map(itemKey)).toEqual(["g:s2", "p:p1"]);
  });

  it("the real catalog fills a shelf for every category that has games", () => {
    const shelves = buildShelves({ games: ARCADE_GAMES, community: [] });
    for (const cat of ARCADE_CATEGORIES) {
      const has = ARCADE_GAMES.some((g) => g.category === cat);
      expect(!!findShelf(shelves, `cat:${cat}`), cat).toBe(has);
    }
  });
});

describe("sub-screens and search", () => {
  it("?view= opens a shelf, the weekly challenge or the Hall of Fame; anything else is the main screen", () => {
    expect(parseArcadeView("hall")).toEqual({ kind: "hall" });
    expect(parseArcadeView("challenge")).toEqual({ kind: "challenge" });
    expect(parseArcadeView("featured")).toEqual({ kind: "shelf", id: "featured" });
    expect(parseArcadeView("cat:space")).toEqual({ kind: "shelf", id: "cat:space" });
    for (const bad of ["cat:nope", "cat:", "admin", "", 3, null, undefined]) expect(parseArcadeView(bad)).toBeNull();
    for (const v of ["hall", "challenge", "community", "favorites", "cat:racing"]) expect(viewParam(parseArcadeView(v)!)).toBe(v);
  });

  it("an emptied shelf's sub-screen finds nothing (shows the empty note)", () => {
    expect(findShelf(buildShelves({ games: [], community: [] }), "favorites")).toBeNull();
  });

  it("typing or a filter swaps the shelves for results", () => {
    expect(searchActive("", null, "all")).toBe(false);
    expect(searchActive("   ", null, "all")).toBe(false);
    expect(searchActive("neon", null, "all")).toBe(true);
    expect(searchActive("", "new", "all")).toBe(true);
    expect(searchActive("", null, "space")).toBe(true);
    // The results use the same search as before: names and creators, games and creations.
    expect(filterGames(ARCADE_GAMES, ARCADE_GAMES[0]!.name.slice(0, 4), "all").length).toBeGreaterThan(0);
    expect(filterCommunity([C("x"), C("y", "racing")], "", "racing", () => false).map((c) => c.id)).toEqual(["y"]);
  });

  it("copy in five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const v of Object.values(SHELF_COPY[l])) expect(v.trim(), l).not.toBe("");
    expect(SHELF_COPY.he).toMatchObject({ featured: "מומלצים השבוע", viewAll: "הצג הכל", backToArcade: "חזרה לארקייד", weekly: "אתגר השבוע", hall: "היכל התהילה" });
  });

  it("the page keeps its deep links and hides tags until search or Filters is opened", () => {
    const page = readFileSync(new URL("../../routes/arcade.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/normalizeChallengeCode\(s\.challenge\)/);
    expect(page).toMatch(/to: "\/arcade\/flagship"/);
    expect(page).toMatch(/\{filtersOpen && \(/);
    expect(page).toMatch(/<WeeklyChallengeBanner \/>/);
    expect(page).toMatch(/<ChampionBanner/);
    expect(page).toMatch(/<ResetCountdown/);
    expect(page).toMatch(/<FeaturedPicksShelf \/>/);
  });
});
