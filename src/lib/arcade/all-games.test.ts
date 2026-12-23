import { describe, expect, test } from "bun:test";
import { filterCommunity } from "./all-games";
import { creationLink } from "@/lib/creation-link";
import { SHARE_PAGE_COPY } from "@/lib/share-page";

const games = [
  { id: "a", name: "Neon Racer", category: "racing", tagline: "drift at night", creator_name: "Dana" },
  { id: "b", name: "Star Wars-ish", category: "space", tagline: null, creator_name: "Omer" },
  { id: "c", name: "Block Party", category: "puzzle", tagline: "stack the neon", creator_name: "Lior" },
];

describe("All games holds community creations under the same filters", () => {
  test("all, by category, and by search over name, creator and tagline", () => {
    expect(filterCommunity(games, "", "all", () => false).map((g) => g.id)).toEqual(["a", "b", "c"]);
    expect(filterCommunity(games, "", "space", () => false).map((g) => g.id)).toEqual(["b"]);
    expect(filterCommunity(games, "omer", "all", () => false).map((g) => g.id)).toEqual(["b"]);
    expect(filterCommunity(games, "NEON", "all", () => false).map((g) => g.id)).toEqual(["a", "c"]);
    expect(filterCommunity(games, "neon", "racing", () => false).map((g) => g.id)).toEqual(["a"]);
  });
  test("favorites shows only hearted creations, search still applies", () => {
    const fav = (id: string) => id !== "b";
    expect(filterCommunity(games, "", "favorites", fav).map((g) => g.id)).toEqual(["a", "c"]);
    expect(filterCommunity(games, "block", "favorites", fav).map((g) => g.id)).toEqual(["c"]);
  });
  test("featured creations come first, the rest keep their order", () => {
    expect(filterCommunity(games, "", "all", () => false, ["c"]).map((g) => g.id)).toEqual(["c", "a", "b"]);
  });
});

describe("links for creations seen outside My Creations", () => {
  test("a published creation without share fields links to its public page", () => {
    expect(creationLink({ id: "x", name: "X", is_published: true, publish_slug: "neon" }, "https://c.app")).toEqual({ url: "https://c.app/p/neon", isPublic: true });
    expect(creationLink({ id: "x", name: "X", is_published: false, publish_slug: null }, "https://c.app")).toEqual({ url: "https://c.app/build/x", isPublic: false });
  });
});

describe("player exit and private-link note in every language", () => {
  test("filled in he, en, ar, ru, es", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      expect(SHARE_PAGE_COPY[lang].exit.length).toBeGreaterThan(1);
      expect(SHARE_PAGE_COPY[lang].privateNote.length).toBeGreaterThan(10);
    }
  });
});
