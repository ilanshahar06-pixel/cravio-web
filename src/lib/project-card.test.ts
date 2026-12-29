import { describe, expect, it } from "vitest";
import { PROJECT_CARD_COPY, fallbackHue, looksLikeGame, pickCardArt, quickOpenTarget } from "./project-card";

describe("Play / Open on a creation card", () => {
  it("published opens the public page; ready code plays here; no code has no button", () => {
    expect(quickOpenTarget({ code: "<html>", is_published: true, publish_slug: "neon-run" })).toEqual({ kind: "published", slug: "neon-run" });
    expect(quickOpenTarget({ code: "<html>", is_published: false, publish_slug: "neon-run" })).toEqual({ kind: "local" });
    expect(quickOpenTarget({ code: "<html>", is_published: true, publish_slug: null })).toEqual({ kind: "local" });
    expect(quickOpenTarget({ code: "<html>", is_published: true, publish_slug: "../evil" })).toEqual({ kind: "local" });
    expect(quickOpenTarget({ code: "   ", is_published: true, publish_slug: "x" })).toBeNull();
    expect(quickOpenTarget({ code: null, is_published: false, publish_slug: null })).toBeNull();
  });
  it("says Play for a game and Open otherwise", () => {
    expect(looksLikeGame("<canvas id=g></canvas><script>requestAnimationFrame(loop)</script>")).toBe(true);
    expect(looksLikeGame("<h1>Budget</h1>")).toBe(false);
    expect(PROJECT_CARD_COPY.he).toMatchObject({ play: "שחק", open: "פתח" });
    for (const l of ["en", "ar", "ru", "es"] as const) expect(PROJECT_CARD_COPY[l].play).not.toBe(PROJECT_CARD_COPY.he.play);
  });
});

describe("card picture fallback", () => {
  const base = { cover: false, thumb: false, thumbBroken: false, code: null as string | null };
  it("cover, then thumbnail, then the live creation", () => {
    expect(pickCardArt({ ...base, cover: true, thumb: true })).toBe("cover");
    expect(pickCardArt({ ...base, thumb: true, code: "<html>" })).toBe("thumb");
    expect(pickCardArt({ ...base, code: "<html>" })).toBe("live");
  });
  it("the designed fallback: no picture and no code, or a picture that failed or was black", () => {
    expect(pickCardArt(base)).toBe("fallback");
    expect(pickCardArt({ ...base, code: "  " })).toBe("fallback");
    expect(pickCardArt({ ...base, thumbBroken: true, code: "<html>" })).toBe("fallback");
  });
  it("a steady violet-to-magenta hue per creation", () => {
    expect(fallbackHue("abc")).toBe(fallbackHue("abc"));
    for (const id of ["a", "b", "f3c1-uuid", ""]) {
      expect(fallbackHue(id)).toBeGreaterThanOrEqual(255);
      expect(fallbackHue(id)).toBeLessThan(305);
    }
  });
});
