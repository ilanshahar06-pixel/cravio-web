import { describe, expect, it } from "vitest";
import { SHARE_VIEW_COPY, shareMetaFor } from "./share-view";

const IMG = "https://cravio-web.lovable.app/og-cravio.png";

describe("share page preview", () => {
  it("a shared creation shows its own name, line and picture", () => {
    const m = shareMetaFor({ name: "Space Run", tagline: "Fly fast", image: "https://x.supabase.co/a.png", ownerIsPro: false }, IMG);
    expect(m).toEqual({ title: "Space Run · Cravio", description: "Fly fast", image: "https://x.supabase.co/a.png" });
  });
  it("no picture: the usual Cravio picture", () => {
    expect(shareMetaFor({ name: "A", tagline: null, image: null, ownerIsPro: null }, IMG).image).toBe(IMG);
    expect(shareMetaFor({ name: "A", tagline: null, image: "javascript:alert(1)", ownerIsPro: null }, IMG).image).toBe(IMG);
  });
  it("missing or unshared: nothing about the creation", () => {
    const m = shareMetaFor(null, IMG);
    expect(m.title).toBe("יצירה משותפת · Cravio");
    expect(m.image).toBe(IMG);
  });
  it("white-label owners keep their name only", () => {
    expect(shareMetaFor({ name: "Mine", tagline: null, image: null, ownerIsPro: true }, IMG).title).toBe("Mine");
  });
  it("copy in 5 languages", () => {
    const keys = Object.keys(SHARE_VIEW_COPY.en).sort();
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(Object.keys(SHARE_VIEW_COPY[l]).sort()).toEqual(keys);
  });
});
