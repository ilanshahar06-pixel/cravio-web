import { describe, expect, test } from "bun:test";
import { ARCADE_GAMES } from "./arcade-catalog";
import { arcadeGameHtml } from "./arcade/games";
import { catalogGameIdInCode, catalogShotUrl } from "./arcade-art";
import { liveView, CARD_VIEW_H, CARD_VIEW_W, MEMORY_STORAGE_HOOK, NO_FOCUS_HOOK, NO_SCROLL_STYLE, cardPreviewDoc, cardScale } from "./card-preview";
import { frameLooksBlank } from "./time-machine/thumbnail";

describe("card previews never scroll and keep the app's shape", () => {
  test("the no-scroll style goes inside <head>, after the doctype, never before it", () => {
    const doc = cardPreviewDoc("<!DOCTYPE html><html><head><title>x</title></head><body>hi</body></html>");
    expect(doc.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(doc.indexOf(NO_SCROLL_STYLE)).toBeLessThan(doc.indexOf("<title>"));
    expect(cardPreviewDoc("<!doctype html><div>x</div>").startsWith("<!doctype html>" + NO_SCROLL_STYLE + MEMORY_STORAGE_HOOK + NO_FOCUS_HOOK)).toBe(true);
    expect(cardPreviewDoc("<div>x</div>")).toBe(NO_SCROLL_STYLE + MEMORY_STORAGE_HOOK + NO_FOCUS_HOOK + "<div>x</div>");
    // A card never takes focus or scrolls the page to itself.
    expect(NO_FOCUS_HOOK).toContain("HTMLElement.prototype.focus=n");
    expect(NO_FOCUS_HOOK).toContain("scrollIntoView=n");
    expect(NO_FOCUS_HOOK).toContain("autofocus");
    expect(NO_SCROLL_STYLE).toContain("overflow:hidden!important");
    expect(NO_SCROLL_STYLE).toContain("scrollbar-width:none");
  });

  test("a 16:9 desktop viewport covers the card without distortion", () => {
    expect(CARD_VIEW_W / CARD_VIEW_H).toBeCloseTo(16 / 9);
    expect(cardScale(320, 180)).toBeCloseTo(0.25);
    // A taller box: scaled by height, so no empty bands.
    expect(cardScale(320, 200) * CARD_VIEW_H).toBeGreaterThanOrEqual(200);
    expect(cardScale(0, 0)).toBe(0.25);
  });
});

describe("no card is a black box", () => {
  test("a remix of any catalog game is recognised and gets that game's real screenshot", () => {
    for (const g of ARCADE_GAMES) {
      const id = catalogGameIdInCode(arcadeGameHtml(g, "he"));
      expect(id).toBe(g.id);
      expect(catalogShotUrl(id!)).toBe(`/arcade/shots/${g.id}.jpg`);
    }
    expect(catalogGameIdInCode("<html><body>my app</body></html>")).toBeNull();
    expect(catalogGameIdInCode('<script>window.__CFG = {"id":"not-a-game"}</script>')).toBeNull();
    expect(catalogGameIdInCode(null)).toBeNull();
  });

  test("blank frames are rejected, real frames kept", () => {
    const frame = (w: number, h: number, paint: (x: number, y: number) => [number, number, number]) => {
      const a = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const [r, g, b] = paint(x, y);
        a.set([r, g, b, 255], (y * w + x) * 4);
      }
      return a;
    };
    expect(frameLooksBlank(frame(96, 60, () => [0, 0, 0]))).toBe(true); // black canvas
    expect(frameLooksBlank(frame(96, 60, () => [255, 255, 255]))).toBe(true); // empty page
    expect(frameLooksBlank(frame(96, 60, () => [7, 4, 15]))).toBe(true); // dark game bg, nothing drawn
    // A dark game with sprites (rows of invaders).
    expect(frameLooksBlank(frame(96, 60, (x, y) => (y > 10 && y < 30 && x % 8 < 5 && y % 6 < 3 ? [200, 60, 240] : [7, 4, 15])))).toBe(false);
    // An app page with a header and text.
    expect(frameLooksBlank(frame(96, 60, (x, y) => (y < 12 ? [90, 40, 200] : (y % 7 === 0 && x > 8 && x < 70 ? [40, 40, 40] : [250, 250, 250]))))).toBe(false);
    expect(frameLooksBlank(new Uint8ClampedArray(0))).toBe(true);
  });
});

test("a live card's screen has the card's own shape and fills it", () => {
  expect(liveView(160, 100)).toEqual({ width: 1280, height: 800, scale: 0.125 });
  expect(liveView(96, 96)).toEqual({ width: 960, height: 960, scale: 0.1 });
  expect(liveView(0, 0).scale).toBeGreaterThan(0);
});
