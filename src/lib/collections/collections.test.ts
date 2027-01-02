import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { schemaMissing } from "@/lib/community/admin";
import {
  COLLECTIONS_COPY,
  MAX_COLLECTION_ITEMS,
  assembleCollections,
  canEditCollection,
  cleanText,
  collectionTitleProblem,
  featuredShelf,
  isCollectionSlug,
  moveItem,
  normalizeItems,
  slugify,
  uniqueSlug,
  type CollectionRow,
} from "./collections";

describe("title and slug", () => {
  it("validates titles", () => {
    expect(collectionTitleProblem("")).toBe("empty");
    expect(collectionTitleProblem("   <b> </b> ")).toBe("empty");
    expect(collectionTitleProblem("x".repeat(61))).toBe("long");
    expect(collectionTitleProblem("Space games")).toBeNull();
    expect(collectionTitleProblem("משחקי חלל")).toBeNull();
  });

  it("cleans text: no tags, no direction tricks, single spaces", () => {
    expect(cleanText("  <script>x</script> Hi\u202e  there\n", 60)).toBe("x Hi there");
    expect(cleanText(42, 10)).toBe("");
  });

  it("makes URL-safe slugs and falls back for non-Latin titles", () => {
    expect(slugify("Space Games: Vol. 2!")).toBe("space-games-vol-2");
    expect(slugify("Café Déjà vu")).toBe("cafe-deja-vu");
    expect(slugify("משחקי חלל")).toBe("collection");
    expect(isCollectionSlug(slugify("x".repeat(80)))).toBe(true);
    expect(isCollectionSlug("-bad")).toBe(false);
  });

  it("keeps slugs unique per creator", () => {
    expect(uniqueSlug("games", [])).toBe("games");
    expect(uniqueSlug("games", ["games", "games-2"])).toBe("games-3");
  });
});

describe("items: ordering, dedupe and ownership", () => {
  const allowed = new Set(["a", "b", "c"]);
  it("keeps order, drops duplicates and creations that aren't the creator's published ones", () => {
    expect(normalizeItems("col", ["b", "x", "a", "b", "c"], allowed)).toEqual([
      { collection_id: "col", project_id: "b", position: 0 },
      { collection_id: "col", project_id: "a", position: 1 },
      { collection_id: "col", project_id: "c", position: 2 },
    ]);
  });

  it("caps the size of a collection", () => {
    const ids = Array.from({ length: 80 }, (_, i) => `p${i}`);
    expect(normalizeItems("col", ids, new Set(ids))).toHaveLength(MAX_COLLECTION_ITEMS);
  });

  it("moves items within bounds", () => {
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
  });

  it("only the owner edits", () => {
    expect(canEditCollection("u1", "u1")).toBe(true);
    expect(canEditCollection("u2", "u1")).toBe(false);
    expect(canEditCollection(null, "u1")).toBe(false);
  });
});

describe("assembling and featured picks", () => {
  const col = (id: string, o: Partial<CollectionRow> = {}): CollectionRow => ({ id, owner_id: "u1", title: id, description: null, slug: id, is_public: true, is_featured: false, sort_order: 0, ...o });
  const projects = [
    { id: "p1", name: "One", publish_slug: "one", is_published: true },
    { id: "p2", name: "Two", publish_slug: "two", is_published: false },
    { id: "p3", name: "Three", publish_slug: "three", is_published: true },
  ];
  const items = [
    { collection_id: "c1", project_id: "p3", position: 1 },
    { collection_id: "c1", project_id: "p1", position: 0 },
    { collection_id: "c1", project_id: "p2", position: 2 },
    { collection_id: "c2", project_id: "p2", position: 0 },
    { collection_id: "c3", project_id: "p1", position: 0 },
  ];

  it("public views show public collections with published creations only, in position order", () => {
    const cards = assembleCollections([col("c1"), col("c2"), col("c3", { is_public: false })], items, projects, { publicOnly: true });
    expect(cards.map((c) => c.id)).toEqual(["c1"]); // c2 is empty once drafts are removed, c3 is private
    expect(cards[0].items.map((i) => i.id)).toEqual(["p1", "p3"]);
  });

  it("the owner's view keeps drafts and private collections", () => {
    const cards = assembleCollections([col("c1"), col("c3", { is_public: false })], items, projects, { publicOnly: false });
    expect(cards.map((c) => c.id).sort()).toEqual(["c1", "c3"]);
    expect(cards.find((c) => c.id === "c1")!.items).toHaveLength(3);
  });

  it("Featured Picks: featured + public + non-empty, by curator order, at most three", () => {
    const cards = assembleCollections(
      [col("a", { is_featured: true, sort_order: 2 }), col("b", { is_featured: true, sort_order: 0 }), col("c"), col("d", { is_featured: true, sort_order: 1 }), col("e", { is_featured: true, sort_order: 3 })],
      ["a", "b", "c", "d", "e"].map((id) => ({ collection_id: id, project_id: "p1", position: 0 })),
      projects,
      { publicOnly: true },
    );
    expect(featuredShelf(cards).map((c) => c.id)).toEqual(["b", "d", "a"]);
  });
});

describe("missing tables, copy and migration", () => {
  it("missing tables are recognised", () => {
    expect(schemaMissing({ code: "42P01", message: 'relation "public.creator_collections" does not exist' })).toBe(true);
  });

  it("has the same text keys in all five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(COLLECTIONS_COPY[l]).sort()).toEqual(Object.keys(COLLECTIONS_COPY.en).sort());
      expect(Object.keys(COLLECTIONS_COPY[l].errors).sort()).toEqual(Object.keys(COLLECTIONS_COPY.en.errors).sort());
    }
  });

  it("enables RLS, limits public reads and keeps featuring on the server", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/20261230130000_creator_collections.sql", import.meta.url), "utf8");
    expect(sql).toMatch(/ALTER TABLE public\.creator_collections ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/ALTER TABLE public\.creator_collection_items ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/USING \(is_public OR owner_id = \(select auth\.uid\(\)\)\)/);
    const code = sql.replace(/--.*$/gm, "");
    // Browsers only read: every write goes through the server.
    expect(code).not.toMatch(/GRANT[^;]*(INSERT|UPDATE|DELETE|ALL)[^;]*TO[^;]*(anon|authenticated)/);
    expect(code).not.toMatch(/CREATE POLICY[^;]*FOR (INSERT|UPDATE|DELETE|ALL)/);
    // In a definer function current_user is the owner, so the guard must run as the caller.
    expect(code).toMatch(/creator_collections_guard\(\)\s+RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER/);
    expect(sql).toMatch(/NEW\.is_featured := false/);
    expect(sql).toMatch(/NEW\.is_featured := OLD\.is_featured/);
  });
});
