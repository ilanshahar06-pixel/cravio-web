import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { ARCADE_GAMES } from "./arcade-catalog";
import { ART_SCENES, arcadeCardImage, gameArtSvg, gameArtUrl, sceneFor, communityCardArt, communityHue, titleCardBackground } from "./arcade-art";

describe("arcade cover art", () => {
  test("every catalog game has its own scene, the flagship its own", () => {
    for (const g of ARCADE_GAMES) expect(ART_SCENES[g.id]).toBeTruthy();
    const scenes = ARCADE_GAMES.map((g) => sceneFor(g));
    expect(new Set(scenes).size).toBe(ARCADE_GAMES.length);
    expect(sceneFor(ARCADE_GAMES.find((g) => g.flagship)!)).toBe("flagship");
  });
  test("art is well-formed SVG, stable, and different per game", () => {
    const svgs = ARCADE_GAMES.map((g) => gameArtSvg(g));
    for (const s of svgs) {
      expect(s.startsWith("<svg")).toBe(true);
      expect(s.endsWith("</svg>")).toBe(true);
      expect(s).not.toContain("NaN");
      expect(s).not.toContain("undefined");
      expect((s.match(/<g\b/g) ?? []).length).toBe((s.match(/<\/g>/g) ?? []).length);
    }
    expect(new Set(svgs).size).toBe(svgs.length);
    expect(gameArtSvg(ARCADE_GAMES[3]!)).toBe(gameArtSvg(ARCADE_GAMES[3]!));
    expect(gameArtUrl(ARCADE_GAMES[0]!).startsWith("data:image/svg+xml")).toBe(true);
  });
  test("community creations get a scene from their name, else a stable one", () => {
    expect(sceneFor({ id: "x1", name: "Super Snake", hue: 10 })).toBe("snake");
    expect(sceneFor({ id: "x2", name: "מרוץ מכוניות", hue: 10 })).toBe("road");
    const s = sceneFor({ id: "abc", name: "Qwerty", hue: 10 });
    expect(s).toBe(sceneFor({ id: "abc", name: "Qwerty", hue: 99 }));
    expect(s).not.toBe("flagship");
  });
  test("an uploaded cover or screenshot wins over drawn art", () => {
    const g = { id: "p1", name: "My game", hue: 200 };
    expect(arcadeCardImage(g, "https://x/cover.png")).toEqual({ src: "https://x/cover.png", drawn: false });
    expect(arcadeCardImage(g, "  ").drawn).toBe(true);
    expect(arcadeCardImage(g, null).src.startsWith("data:image/svg+xml")).toBe(true);
  });
});

describe("real gameplay screenshots", () => {
  test("every catalog game has a captured frame on disk; others have none", async () => {
    const { existsSync, statSync } = await import("node:fs");
    const { catalogShotUrl } = await import("./arcade-art");
    for (const g of ARCADE_GAMES) {
      const url = catalogShotUrl(g.id)!;
      expect(url).toBe(`/arcade/shots/${g.id}.jpg`);
      const file = fileURLToPath(new URL(`../../public${url}`, import.meta.url));
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(3000);
    }
    expect(catalogShotUrl("some-user-project")).toBeNull();
  });
});

describe("community card art", () => {
  test("shows the creator's own image when there is one", () => {
    expect(communityCardArt("https://x.test/cover.png")).toEqual({ kind: "image", src: "https://x.test/cover.png" });
  });
  test("falls back to a title card, never drawn art for another game's name", () => {
    expect(communityCardArt(null)).toEqual({ kind: "title" });
    expect(communityCardArt(undefined)).toEqual({ kind: "title" });
    expect(communityCardArt("   ")).toEqual({ kind: "title" });
  });
  test("uses a stable hue per creation", () => {
    expect(communityHue("abc")).toBe(communityHue("abc"));
    expect(communityHue("abc")).toBeGreaterThanOrEqual(0);
    expect(communityHue("abc")).toBeLessThan(360);
    expect(titleCardBackground(communityHue("abc"))).toBe(titleCardBackground(communityHue("abc")));
    expect(titleCardBackground(400)).toContain(" 40)");
    expect(titleCardBackground(-20)).toContain(" 340)");
  });
});
