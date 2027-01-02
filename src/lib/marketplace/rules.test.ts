import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { canSellPaid, dollarsToCents, editPriceProblem, filterListings, formatListingPrice, listingAction, MARKET_CATEGORIES, MARKET_COPY, MAX_PRICE_CENTS, validateListing, type Listing } from "./rules";

const L = (o: Partial<Listing>): Listing => ({ id: "x", title: "Neon kit", description: "", category: "kit", priceCents: 0, cover: null, sellerId: "s", sellerName: "Ava", sellerVerified: true, slug: null, createdAt: "2026-12-20T00:00:00Z", ...o });

describe("marketplace prices", () => {
  test("one full price, or Free", () => {
    expect(formatListingPrice(0, "en", "Free")).toBe("Free");
    expect(formatListingPrice(1200, "en", "Free")).toBe("$12");
    expect(formatListingPrice(499, "en", "Free")).toBe("$4.99");
    expect(formatListingPrice(-5, "en", "Free")).toBe("Free");
  });
  test("no discount, coupon or sale wording anywhere in the copy", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const all = JSON.stringify(MARKET_COPY[l]);
      expect(all).not.toMatch(/coupon|promo code|% off|discount code|קופון|cupón|купон|كوبون/i);
    }
    const src = readFileSync(new URL("../../routes/marketplace.tsx", import.meta.url), "utf8");
    expect(src).not.toMatch(/line-through|strikethrough|compareAt|originalPrice/);
  });
});

describe("selling", () => {
  test("only verified creators can set a price", () => {
    expect(canSellPaid(true)).toBe(true);
    expect(canSellPaid(false)).toBe(false);
    expect(validateListing({ title: "Kit", description: "", category: "kit", priceCents: 500 }, false)).toEqual(["verifiedOnly"]);
    expect(validateListing({ title: "Kit", description: "", category: "kit", priceCents: 0 }, false)).toEqual([]);
    expect(validateListing({ title: "Kit", description: "", category: "kit", priceCents: 500 }, true)).toEqual([]);
  });
  test("titles, categories and price bounds", () => {
    expect(validateListing({ title: "x", description: "", category: "kit", priceCents: 0 }, true)).toContain("title");
    expect(validateListing({ title: "Ok", description: "", category: "music", priceCents: 0 }, true)).toContain("category");
    expect(validateListing({ title: "Ok", description: "", category: "app", priceCents: MAX_PRICE_CENTS + 1 }, true)).toContain("price");
    expect(validateListing({ title: "Ok", description: "", category: "app", priceCents: 1.5 }, true)).toContain("price");
    expect(validateListing({ title: "Ok", description: "d".repeat(1201), category: "app", priceCents: 0 }, true)).toContain("description");
    expect(MARKET_CATEGORIES).toEqual(["template", "kit", "game", "app"]);
  });
});

describe("editing a price", () => {
  test("above zero needs a verified creator; free and unchanged are always fine", () => {
    expect(editPriceProblem(0, 500, false)).toBe("verifiedOnly");
    expect(editPriceProblem(0, 500, true)).toBeNull();
    expect(editPriceProblem(500, 0, false)).toBeNull();
    expect(editPriceProblem(500, 500, false)).toBeNull();
  });
  test("in range and whole cents only", () => {
    expect(editPriceProblem(0, MAX_PRICE_CENTS, true)).toBeNull();
    for (const bad of [MAX_PRICE_CENTS + 1, -1, 1.5, NaN]) expect(editPriceProblem(0, bad, true)).toBe("price");
  });
  test("typed dollars", () => {
    expect(dollarsToCents("4.99")).toBe(499);
    expect(dollarsToCents("0")).toBe(0);
    expect(dollarsToCents("")).toBeNaN();
    expect(dollarsToCents("x")).toBeNaN();
  });
});

describe("browsing and buying", () => {
  const list = [L({ id: "1", category: "game", title: "Space Race", createdAt: "2026-12-21T00:00:00Z" }), L({ id: "2", category: "kit", description: "neon buttons", createdAt: "2026-12-22T00:00:00Z" }), L({ id: "3", category: "app", title: "Timer", sellerName: "Noa", createdAt: "2026-12-19T00:00:00Z" })];
  test("category filter and search, newest first", () => {
    expect(filterListings(list, "all", "").map((l) => l.id)).toEqual(["2", "1", "3"]);
    expect(filterListings(list, "game", "").map((l) => l.id)).toEqual(["1"]);
    expect(filterListings(list, "all", "NEON").map((l) => l.id)).toEqual(["2"]);
    expect(filterListings(list, "all", "noa").map((l) => l.id)).toEqual(["3"]);
    expect(filterListings([], "all", "")).toEqual([]);
  });
  test("free items can be claimed; paid ones say checkout is coming; owned shows as owned", () => {
    expect(listingAction({ priceCents: 0, sellerVerified: false }, false)).toBe("getFree");
    expect(listingAction({ priceCents: 900, sellerVerified: true }, false)).toBe("checkoutSoon");
    expect(listingAction({ priceCents: 900, sellerVerified: false }, false)).toBe("unavailable");
    expect(listingAction({ priceCents: 900, sellerVerified: true }, true)).toBe("owned");
  });
});

describe("marketplace migration", () => {
  const sql = readFileSync(new URL("../../../supabase/migrations/20261225091000_creator_marketplace.sql", import.meta.url), "utf8");
  test("listings and entitlements with RLS, owner policies and grants", () => {
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.marketplace_listings");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.marketplace_entitlements");
    expect(sql).toContain("category IN ('template', 'kit', 'game', 'app')");
    expect(sql).toContain("USING (status = 'published')");
    expect(sql).toMatch(/FOR UPDATE TO authenticated USING \(seller_id = auth\.uid\(\)\) WITH CHECK \(seller_id = auth\.uid\(\)\)/);
    expect(sql).toContain("UNIQUE (listing_id, buyer_id)");
    expect(sql).toContain("marketplace_listings_project_uniq ON public.marketplace_listings (project_id)");
    expect(sql).toContain("only verified creators can sell paid listings");
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|ALL)[^;]*marketplace_entitlements[^;]*TO (anon|authenticated)/);
    expect(sql.replace(/--[^\n]*/g, "")).not.toMatch(/discount|coupon/i); // only the header comment mentions them
  });
});

describe("marketplace: hardening", () => {
  test("errors are typed codes and never show database text", async () => {
    const { marketErrorCode, marketDbError, marketErrorText, MARKET_COPY } = await import("./rules");
    expect(marketErrorCode("MARKET_NOT_READY")).toBe("notReady");
    expect(marketErrorCode("verifiedOnly")).toBe("verifiedOnly");
    expect(marketErrorCode("insert or update on table violates")).toBe("failed");
    expect(marketDbError({ code: "PGRST205", message: "Could not find the table" })).toBe("notReady");
    expect(marketDbError({ message: "paid listings need a verified creator" })).toBe("verifiedOnly");
    expect(marketDbError({ message: "duplicate key" })).toBe("alreadyListed");
    for (const lang of ["he", "en", "ar", "ru", "es"] as const)
      for (const code of ["notReady", "checkoutSoon", "alreadyListed", "notFound", "failed", "verifiedOnly"] as const)
        expect(marketErrorText(code, MARKET_COPY[lang])).not.toMatch(/table|duplicate key|Error/);
  });
  test("full price only: one price, no discount formatting", async () => {
    const { formatListingPrice } = await import("./rules");
    expect(formatListingPrice(1200, "en", "Free")).toBe("$12");
    expect(formatListingPrice(499, "en", "Free")).toBe("$4.99");
    expect(formatListingPrice(0, "en", "Free")).toBe("Free");
    expect(formatListingPrice(-5, "en", "Free")).toBe("Free");
    expect(formatListingPrice(1200, "en", "Free")).not.toMatch(/%|off|~~/i);
  });
  test("the verified-creator gate applies to any paid price", async () => {
    const { validateListing } = await import("./rules");
    const draft = { title: "My kit", description: "A kit", category: "templates", priceCents: 100 };
    expect(validateListing(draft, false)).toContain("verifiedOnly");
    expect(validateListing(draft, true)).not.toContain("verifiedOnly");
    expect(validateListing({ ...draft, priceCents: 0 }, false)).not.toContain("verifiedOnly");
  });
});
