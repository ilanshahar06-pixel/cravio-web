import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { projectZip } from "@/lib/project-export.server";
import { canAccessListing, listingAction, MARKET_COPY, marketDbError, marketErrorCode, marketErrorText, ownsListing } from "./rules";

const LANGS = ["he", "en", "ar", "ru", "es"] as const;
const NEW_KEYS = ["cloneToEdit", "cloning", "cloned", "downloadZip", "includesNote", "notOwned"] as const;

describe("notOwned error", () => {
  it("is a known code, never 'failed'", () => {
    expect(marketErrorCode("notOwned")).toBe("notOwned");
    expect(marketErrorCode(" notOwned ")).toBe("notOwned");
    expect(marketErrorCode("permission denied for table projects")).toBe("failed");
  });

  it("has its own message in all five languages", () => {
    for (const l of LANGS) {
      const c = MARKET_COPY[l];
      const t = marketErrorText("notOwned", c);
      expect(t).toBe(c.notOwned);
      expect(t.length).toBeGreaterThan(10);
      expect(t).not.toBe(c.unavailable);
    }
  });

  it("missing tables still read as 'opens soon'", () => {
    expect(marketDbError({ code: "42P01", message: 'relation "public.marketplace_entitlements" does not exist' })).toBe("notReady");
  });
});

describe("ownership gate", () => {
  it("allows someone with an entitlement", () => {
    expect(canAccessListing({ userId: "buyer", sellerId: "seller", hasEntitlement: true })).toBe(true);
  });

  it("allows the seller", () => {
    expect(canAccessListing({ userId: "seller", sellerId: "seller", hasEntitlement: false })).toBe(true);
  });

  it("rejects everyone else, and anyone signed out", () => {
    expect(canAccessListing({ userId: "stranger", sellerId: "seller", hasEntitlement: false })).toBe(false);
    expect(canAccessListing({ userId: null, sellerId: "seller", hasEntitlement: true })).toBe(false);
    expect(canAccessListing({ userId: "", sellerId: "", hasEntitlement: false })).toBe(false);
    expect(canAccessListing({ userId: "x", sellerId: null, hasEntitlement: false })).toBe(false);
  });

  it("the detail sheet shows owned for the library or the seller only", () => {
    const paid = { priceCents: 1200, sellerVerified: true };
    expect(listingAction(paid, ownsListing(false, "seller", "seller"))).toBe("owned");
    expect(listingAction(paid, ownsListing(true, "seller", "buyer"))).toBe("owned");
    expect(listingAction(paid, ownsListing(false, "seller", "stranger"))).toBe("checkoutSoon");
    expect(listingAction(paid, ownsListing(false, "seller", null))).toBe("checkoutSoon");
  });
});

describe("server functions", () => {
  const src = readFileSync(new URL("./marketplace.functions.ts", import.meta.url), "utf8");
  const owned = src.slice(src.indexOf("async function ownedSource"));

  it("both functions require sign-in and go through the same ownership check", () => {
    for (const name of ["cloneMarketplaceListing", "getOwnedListingExport"]) {
      const body = src.slice(src.indexOf(`export const ${name}`)).split("export const")[1];
      expect(body).toMatch(/\.middleware\(\[requireSupabaseAuth\]\)/);
      expect(body).toMatch(/listingId: z\.string\(\)\.uuid\(\)/);
      expect(body).toMatch(/ownedSource\(/);
    }
  });

  it("checks the entitlement for the caller and throws notOwned before reading any code", () => {
    expect(owned).toMatch(/\.eq\("buyer_id", userId\)/);
    expect(owned).toMatch(/\.eq\("listing_id", listingId\)/);
    expect(owned.indexOf('throw new Error("notOwned")')).toBeGreaterThan(0);
    expect(owned.indexOf('throw new Error("notOwned")')).toBeLessThan(owned.indexOf('.from("projects")'));
  });

  it("copies only the code and public title/tagline into an unpublished project of the caller", () => {
    expect(owned).toMatch(/\.from\("projects"\)\.select\("code, tagline"\)/);
    const clone = src.slice(src.indexOf("export const cloneMarketplaceListing"), src.indexOf("export const getOwnedListingExport"));
    expect(clone).toMatch(/owner_id: context\.userId/);
    expect(clone).toMatch(/is_published: false/);
    expect(clone).not.toMatch(/messages|chat|secret|settings|seller_id/);
    expect(clone).toMatch(/recordEvent\(d, src\.projectId, "remix"/);
  });

  it("the ZIP export needs ownership, not a Pro plan", () => {
    const exp = src.slice(src.indexOf("export const getOwnedListingExport"));
    expect(exp).not.toMatch(/isProActive|user_credits|pro_until/);
    expect(exp).toMatch(/return \{ title: src\.title, zipBase64: projectZipBase64\(src\.title, src\.code\) \}/);
  });
});

describe("ZIP keeps the standalone HTML intact", () => {
  it("script and style order is unchanged, byte for byte", () => {
    const code = '<!DOCTYPE html><html><head><style>a{}</style><script src="https://cdn.example/lib.js"></script><script>window.A=1</script></head><body><script>console.log(window.A)</script><style>b{}</style></body></html>';
    const files = unzipSync(projectZip("Neon kit", code));
    expect(strFromU8(files["index.html"])).toBe(code);
    expect(JSON.parse(strFromU8(files["project.json"]))).toMatchObject({ name: "Neon kit", format: "standalone-html" });
  });
});

describe("copy", () => {
  it("every new text exists in all five languages", () => {
    for (const l of LANGS) for (const k of NEW_KEYS) expect(MARKET_COPY[l][k], `${l}.${k}`).toBeTruthy();
    expect(MARKET_COPY.he.cloneToEdit).toBe("שכפל לעריכה");
    expect(MARKET_COPY.he.downloadZip).toBe("הורד ZIP");
    expect(MARKET_COPY.en.cloneToEdit).toBe("Clone to editor");
    expect(MARKET_COPY.en.downloadZip).toBe("Download ZIP");
  });
});
