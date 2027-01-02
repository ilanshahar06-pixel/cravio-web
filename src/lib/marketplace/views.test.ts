import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Listing } from "./rules";
import { MARKET_SORTS, MARKET_TABS, MARKET_VIEW_COPY, isMarketSort, isMarketTab, listingsForTab, manageErrorCode, myProducts, sortListings } from "./views";

const L = (id: string, priceCents: number, createdAt: string, extra: Partial<Listing> = {}): Listing => ({
  id, title: `T ${id}`, description: "", category: "game", priceCents, cover: null, sellerId: "s1", sellerName: "Seller", sellerVerified: true, slug: null, createdAt, ...extra,
});
const list = [
  L("a", 500, "2026-12-01T00:00:00Z"),
  L("b", 0, "2026-12-03T00:00:00Z"),
  L("c", 1200, "2026-12-02T00:00:00Z"),
  L("d", 0, "2026-12-04T00:00:00Z"),
  L("e", 500, "2026-12-05T00:00:00Z"),
];
const ids = (x: { id: string }[]) => x.map((l) => l.id).join("");

describe("marketplace sort (client side)", () => {
  it("newest first", () => expect(ids(sortListings(list, "newest"))).toBe("edbca"));
  it("price low to high, same price newest first", () => expect(ids(sortListings(list, "priceAsc"))).toBe("dbeac"));
  it("price high to low", () => expect(ids(sortListings(list, "priceDesc"))).toBe("ceadb"));
  it("free first, then newest within each group", () => expect(ids(sortListings(list, "freeFirst"))).toBe("dbeca"));
  it("never changes the original list and survives a bad date", () => {
    const copy = [...list];
    sortListings(list, "priceDesc");
    expect(list).toEqual(copy);
    expect(ids(sortListings([L("x", 0, "nope"), L("y", 0, "2026-01-01T00:00:00Z")], "newest"))).toBe("yx");
  });
  it("knows its tabs and sorts", () => {
    expect(MARKET_SORTS).toEqual(["newest", "priceAsc", "priceDesc", "freeFirst"]);
    expect(isMarketSort("freeFirst")).toBe(true);
    expect(isMarketSort("rating")).toBe(false);
    expect(isMarketTab("manage")).toBe(true);
    expect(isMarketTab("admin")).toBe(false);
  });
});

describe("tabs", () => {
  it("My items: claimed or bought, plus the person's own listings (hidden ones too), once each", () => {
    const published = [L("a", 0, "2026-12-01T00:00:00Z", { sellerId: "other" }), L("b", 0, "2026-12-02T00:00:00Z", { sellerId: "me" }), L("c", 0, "2026-12-03T00:00:00Z", { sellerId: "other" })];
    const sellerOwn = [L("b", 0, "2026-12-02T00:00:00Z", { sellerId: "me" }), L("h", 0, "2026-12-05T00:00:00Z", { sellerId: "me" })];
    expect(ids(myProducts(published, new Set(["a"]), "me", sellerOwn))).toBe("abh");
    // Signed out: nothing is "mine".
    expect(myProducts(published, new Set(), null, sellerOwn)).toEqual([]);
    // Another seller's rows never leak into "My items".
    expect(ids(myProducts([], new Set(), "me", [L("z", 0, "2026-12-01T00:00:00Z", { sellerId: "other" })]))).toBe("");
  });

  it("filters by category and search before sorting", () => {
    const mixed = [L("a", 0, "2026-12-01T00:00:00Z", { category: "app", title: "Budget" }), L("b", 300, "2026-12-02T00:00:00Z", { title: "Space game" }), L("c", 0, "2026-12-03T00:00:00Z", { title: "Snake", sellerName: "Neon" })];
    expect(ids(listingsForTab(mixed, "game", "", "newest"))).toBe("cb");
    expect(ids(listingsForTab(mixed, "all", "neon", "newest"))).toBe("c");
    expect(ids(listingsForTab(mixed, "all", "", "priceDesc"))).toBe("bca");
  });

  it("server error codes become friendly messages, never raw text", () => {
    expect(manageErrorCode("MARKET_NOT_READY")).toBe("notReady");
    expect(manageErrorCode("notReady")).toBe("notReady");
    expect(manageErrorCode("underReview")).toBe("underReview");
    expect(manageErrorCode("price")).toBe("price");
    expect(manageErrorCode("SAFETY_BLOCKED")).toBe("safety");
    expect(manageErrorCode('relation "marketplace_listings" does not exist')).toBe("failed");
  });

  it("copy in all five languages for every tab and sort", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = MARKET_VIEW_COPY[l];
      for (const t of MARKET_TABS) expect(c.tabs[t], `${l}.${t}`).toBeTruthy();
      for (const s of MARKET_SORTS) expect(c.sorts[s], `${l}.${s}`).toBeTruthy();
    }
    expect(MARKET_VIEW_COPY.he.tabs).toEqual({ discover: "גלה", mine: "המוצרים שלי", manage: "הניהול שלי" });
  });

  it("the seller's update checks ownership and never lets a held listing be shown by its seller", () => {
    const src = readFileSync(new URL("./marketplace.functions.ts", import.meta.url), "utf8");
    const fn = src.slice(src.indexOf("export const updateMyListing"));
    expect(fn).toMatch(/cur\.seller_id !== context\.userId\) throw new Error\("notFound"\)/);
    expect(fn).toMatch(/if \(mod !== "approved"\) throw new Error\("underReview"\)/);
    expect(fn).toMatch(/runSafetyReview/);
    expect(fn).toMatch(/\.eq\("seller_id", context\.userId\)/);
    // No new columns: only fields the listings table already has.
    expect(fn).not.toMatch(/rating|stars/);
  });
});
