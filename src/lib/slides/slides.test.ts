import { describe, expect, test } from "bun:test";
import { slidesSystemPrompt, slidesUserPrompt } from "./compose";
import { renderSlidesDeck } from "./player";
import {
  aspectForCanvas,
  MAX_SLIDES,
  readSlidesSpec,
  requestedSlideCount,
  sanitizeSlide,
  sanitizeSlidesSpec,
  SLIDES_DATA_ID,
} from "./spec";

const sample = {
  title: "Launch <b>plan</b>",
  theme: "purple",
  summary: "Made it",
  slides: [
    { layout: "title", title: "Launch plan", subtitle: "Q3", emoji: "🚀 go", notes: "Hello" },
    { layout: "bullets", title: "Why", bullets: ["One", "", "Two", 3] },
    {
      layout: "split",
      title: "Before / after",
      left: { heading: "Before", points: ["Slow"] },
      right: { heading: "After", points: ["Fast"] },
    },
    { layout: "stat", title: "Users", stat: { value: 12000, label: "in a month" } },
    { layout: "weird", title: "Thanks" },
  ],
};

describe("slides spec", () => {
  test("cleans a deck", () => {
    const d = sanitizeSlidesSpec(sample);
    expect(d.title).toBe("Launch  b plan /b".replace(/\s+/g, " "));
    expect(d.theme).toBe("purple");
    expect(d.aspect).toBe("16:9");
    expect(d.slides.map((s) => s.layout)).toEqual([
      "title",
      "bullets",
      "split",
      "stat",
      "subtitle",
    ]);
    expect(d.slides[0].emoji).toBe("🚀");
    expect(d.slides[1].bullets).toEqual(["One", "Two"]);
    expect(d.slides[3].stat).toEqual({ value: "12000", label: "in a month" });
  });
  test("layouts without content fall back", () => {
    expect(sanitizeSlide({ layout: "split", title: "x" }, 2).layout).toBe("subtitle");
    expect(sanitizeSlide({ layout: "stat", title: "x", bullets: ["a"] }, 2).layout).toBe("bullets");
    expect(sanitizeSlide({ title: "x" }, 0).layout).toBe("title");
  });
  test("unknown themes, empty decks and long decks", () => {
    expect(sanitizeSlidesSpec({ ...sample, theme: "rainbow" }).theme).toBe("neon");
    expect(() => sanitizeSlidesSpec({ slides: [] })).toThrow();
    const many = { slides: Array.from({ length: 40 }, (_, i) => ({ title: `S${i}` })) };
    expect(sanitizeSlidesSpec(many).slides.length).toBe(MAX_SLIDES);
  });
  test("aspect from the canvas", () => {
    expect(aspectForCanvas({ w: 1080, h: 1920 })).toBe("9:16");
    expect(aspectForCanvas({ w: 1920, h: 1080 })).toBe("16:9");
    expect(aspectForCanvas(null)).toBe("16:9");
    expect(sanitizeSlidesSpec(sample, "9:16").aspect).toBe("9:16");
  });
  test("slide counts in requests", () => {
    expect(requestedSlideCount("a deck with 10 slides")).toBe(10);
    expect(requestedSlideCount("מצגת של 15 שקופיות על חלל")).toBe(15);
    expect(requestedSlideCount("презентация на 5 слайдов")).toBe(5);
    expect(requestedSlideCount("3 diapositivas")).toBe(3);
    expect(requestedSlideCount("99 slides")).toBeNull();
    expect(requestedSlideCount("a pitch")).toBeNull();
  });
});

describe("slides deck page", () => {
  test("embeds the deck and reads it back", () => {
    const d = sanitizeSlidesSpec(sample);
    const html = renderSlidesDeck({ spec: d, lang: "he" });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(SLIDES_DATA_ID);
    expect(html).toContain("theme-purple");
    expect(html).not.toContain("<b>plan");
    expect(readSlidesSpec(html)).toEqual(d);
    expect(readSlidesSpec("<html></html>")).toBeNull();
  });
  test("script data cannot close its tag", () => {
    const d = sanitizeSlidesSpec({
      slides: [{ title: "x", notes: "</script><script>alert(1)</script>" }],
    });
    const html = renderSlidesDeck({ spec: d, lang: "en" });
    expect(html.match(/<\/script>/g)?.length).toBe(2);
  });
  test("speaks the filmstrip protocol", () => {
    const html = renderSlidesDeck({ spec: sanitizeSlidesSpec(sample), lang: "en" });
    expect(html).toContain("__cravioSlides");
    expect(html).toContain("__cravioCmd");
  });
});

describe("slides prompts", () => {
  test("system prompt lists the layouts and themes", () => {
    const s = slidesSystemPrompt();
    for (const w of ["title", "subtitle", "bullets", "split", "stat", "neon", "purple", "slate"])
      expect(s).toContain(w);
  });
  test("user prompt carries the deck and the count", () => {
    expect(slidesUserPrompt("10 slides about Mars")).toContain("exactly 10 slides");
    const d = sanitizeSlidesSpec(sample);
    const p = slidesUserPrompt("make it shorter", d);
    expect(p).toContain("Current deck");
    expect(p).not.toContain('"summary"');
  });
});

describe("slides QR code", () => {
  test("the deck embeds the real QR encoder, not the old placeholder", async () => {
    const { renderSlidesDeck } = await import("./player");
    const { sanitizeSlidesSpec } = await import("./spec");
    const html = renderSlidesDeck({ spec: sanitizeSlidesSpec({ title: "QR", slides: [{ title: "a" }] }), lang: "en", url: "https://cravio.app/p/qr" });
    expect(html).toContain("function cravioQr(");
    expect(html).toContain("cravioQrSvg(url, 4)");
    expect(html).toContain('"url":"https://cravio.app/p/qr"');
    expect(html).not.toContain("not a real code");
  });
});
