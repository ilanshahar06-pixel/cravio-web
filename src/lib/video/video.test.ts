import { describe, expect, test } from "bun:test";
import { sanitizeSlidesSpec } from "../slides/spec";
import { reelSystemPrompt, reelUserPrompt } from "./compose";
import {
  bestPexelsFile,
  CINEMATIC_STYLE,
  pexelsRequest,
  resolveFootage,
  stillUrl,
  withSlidePhotos,
} from "./footage";
import { renderReelPlayer } from "./player";
import { REEL_RUNTIME } from "./runtime";
import {
  cleanMediaUrl,
  MAX_REEL_SECONDS,
  photographicVisual,
  readReelSpec,
  reelAspect,
  reelTimeline,
  sanitizeReelSpec,
  stageSize,
} from "./spec";

const RAW = {
  title: "Night Kitchen",
  mood: "luxury",
  grade: "warm",
  accent: "#F59E0B",
  scenes: [
    {
      name: "Open",
      duration: 4,
      visual: "cartoon chef mascot, flat vector illustration of a restaurant kitchen at night",
      keywords: ["Chef", "kitchen"],
      headline: "Taste the night",
      caption: "Every dish tells a story",
      titleStyle: "cinema",
      motion: "push-in",
      transition: "fade",
    },
    {
      name: "Plate",
      duration: 0.5,
      visual: "close-up of hands plating salmon, steam, 50mm",
      headline: "",
      caption: "",
    },
    {
      name: "Chef",
      duration: 99,
      visual: "portrait of a chef",
      lowerThird: { name: "Dana", role: "Head chef" },
      titleStyle: "lower-third",
    },
  ],
};

describe("Cravio Reel spec", () => {
  test("cleans scenes, clamps durations and keeps the shape", () => {
    const spec = sanitizeReelSpec(RAW, "9:16");
    expect(spec.aspect).toBe("9:16");
    expect(spec.accent).toBe("#f59e0b");
    expect(spec.scenes.map((s) => s.duration)).toEqual([4, 2, 12]);
    expect(spec.scenes[2].lowerThird).toEqual({ name: "Dana", role: "Head chef" });
    expect(spec.scenes[0].keywords).toEqual(["chef", "kitchen"]);
    expect(spec.mood).toBe("luxury");
    expect(reelTimeline(spec).at(-1)?.end).toBe(18);
  });

  test("shot descriptions never ask for drawings", () => {
    const spec = sanitizeReelSpec(RAW);
    const v = spec.scenes[0].visual.toLowerCase();
    for (const w of ["cartoon", "mascot", "vector", "illustration"]) expect(v).not.toContain(w);
    expect(v).toContain("restaurant kitchen at night");
    expect(photographicVisual("anime girl, 3D render, low poly city")).toBe("girl, city");
  });

  test("a reel is never longer than the limit, and needs a scene", () => {
    const many = {
      scenes: Array.from({ length: 30 }, (_, i) => ({ visual: `shot ${i}`, duration: 12 })),
    };
    const spec = sanitizeReelSpec(many);
    expect(reelTimeline(spec).at(-1)!.end).toBeLessThanOrEqual(MAX_REEL_SECONDS);
    expect(() => sanitizeReelSpec({ scenes: [] })).toThrow();
    expect(() => sanitizeReelSpec({ scenes: [{}] })).toThrow();
  });

  test("media is only kept from known footage hosts", () => {
    expect(
      cleanMediaUrl("https://videos.pexels.com/video-files/1/1-hd_1920_1080_25fps.mp4"),
    ).not.toBeNull();
    expect(cleanMediaUrl("https://image.pollinations.ai/prompt/x?seed=1")).not.toBeNull();
    for (const bad of [
      "http://videos.pexels.com/a.mp4",
      "https://evil.example/a.mp4",
      "javascript:alert(1)",
      'https://images.pexels.com/a.jpg"onerror=x',
    ])
      expect(cleanMediaUrl(bad)).toBeNull();
    const spec = sanitizeReelSpec({
      scenes: [{ visual: "sea", media: { type: "video", url: "https://evil.example/x.mp4" } }],
    });
    expect(spec.scenes[0].media).toBeNull();
  });

  test("canvas shapes map to reel shapes and stage sizes", () => {
    expect(reelAspect({ w: 1080, h: 1920 })).toBe("9:16");
    expect(reelAspect({ w: 1080, h: 1080 })).toBe("1:1");
    expect(reelAspect(null)).toBe("16:9");
    expect(stageSize("16:9")).toEqual({ w: 1920, h: 1080 });
    expect(stageSize("9:16")).toEqual({ w: 1080, h: 1920 });
  });
});

describe("Cravio Reel footage", () => {
  test("stills are cinematic photographs, at the stage's shape", () => {
    const url = stillUrl("chef's hands plating salmon", "9:16", "warm");
    expect(cleanMediaUrl(url)).toBe(url);
    const u = new URL(url);
    const prompt = decodeURIComponent(u.pathname.split("/prompt/")[1]);
    expect(prompt).toContain("chef's hands plating salmon");
    expect(prompt).toContain(CINEMATIC_STYLE);
    expect(prompt).not.toMatch(/cartoon|illustration/);
    expect(Number(u.searchParams.get("height"))).toBeGreaterThan(
      Number(u.searchParams.get("width")),
    );
    expect(stillUrl("a", "16:9")).toBe(stillUrl("a", "16:9"));
  });

  test("the best Pexels file is the smallest one that is sharp enough", () => {
    const video = {
      video_files: [
        {
          link: "https://videos.pexels.com/a-sd.mp4",
          width: 960,
          height: 540,
          file_type: "video/mp4",
        },
        {
          link: "https://videos.pexels.com/a-hd.mp4",
          width: 1920,
          height: 1080,
          file_type: "video/mp4",
        },
        {
          link: "https://videos.pexels.com/a-4k.mp4",
          width: 3840,
          height: 2160,
          file_type: "video/mp4",
        },
      ],
    };
    expect(bestPexelsFile(video, "16:9")).toBe("https://videos.pexels.com/a-hd.mp4");
    expect(bestPexelsFile({ video_files: [video.video_files[0]] }, "16:9")).toBe(
      "https://videos.pexels.com/a-sd.mp4",
    );
    expect(bestPexelsFile({ video_files: [] }, "16:9")).toBeNull();
    expect(pexelsRequest({ keywords: ["city", "night"], visual: "" }, "9:16")).toContain(
      "orientation=portrait",
    );
  });

  test("with a key, scenes get stock footage with credit; without, photographic stills", async () => {
    const spec = sanitizeReelSpec(RAW);
    const calls: string[] = [];
    const fetcher = (async (url: string, init: RequestInit) => {
      calls.push(url);
      expect((init.headers as Record<string, string>).Authorization).toBe("k");
      return new Response(
        JSON.stringify({
          videos: [
            {
              duration: 15,
              user: { name: "Ana" },
              video_files: [
                {
                  link: `https://videos.pexels.com/${calls.length}.mp4`,
                  width: 1920,
                  height: 1080,
                  file_type: "video/mp4",
                },
              ],
            },
          ],
        }),
      );
    }) as unknown as typeof fetch;
    const withKey = await resolveFootage(spec, { pexelsKey: "k", fetcher });
    expect(
      withKey.scenes.every((s) => s.media?.type === "video" && s.media.credit === "Ana / Pexels"),
    ).toBe(true);
    expect(new Set(withKey.scenes.map((s) => s.media!.url)).size).toBe(spec.scenes.length);

    const noKey = await resolveFootage(spec, {
      fetcher: (() => {
        throw new Error("no network");
      }) as unknown as typeof fetch,
    });
    expect(
      noKey.scenes.every(
        (s) =>
          s.media?.type === "image" && s.media.url.startsWith("https://image.pollinations.ai/"),
      ),
    ).toBe(true);

    const failing = (async () => new Response("nope", { status: 500 })) as unknown as typeof fetch;
    const fallback = await resolveFootage(spec, { pexelsKey: "k", fetcher: failing });
    expect(fallback.scenes.every((s) => s.media?.type === "image")).toBe(true);
  });

  test("an edit keeps the footage of shots that did not change", async () => {
    const first = await resolveFootage(sanitizeReelSpec(RAW));
    const edited = sanitizeReelSpec({
      ...RAW,
      scenes: [...RAW.scenes, { name: "New", visual: "sunrise over the sea" }],
    });
    const again = await resolveFootage(edited, { previous: first });
    for (let i = 0; i < first.scenes.length; i++)
      expect(again.scenes[i].media).toEqual(first.scenes[i].media);
    expect(again.scenes[3].media?.url).toContain("sunrise");
  });
});

describe("Cravio Reel player", () => {
  test("renders a page that reads back, with safe data", async () => {
    const spec = await resolveFootage(
      sanitizeReelSpec({ ...RAW, title: "Hi </script><script>alert(1)</script>" }),
    );
    const html = renderReelPlayer({ spec, lang: "he" });
    expect(html).toContain('dir="rtl"');
    expect(html).not.toContain("<script>alert(1)");
    expect(html).toContain("__cravioVideo");
    const back = readReelSpec(html);
    expect(back?.title).toBe(spec.title);
    expect(back?.scenes.map((s) => s.media)).toEqual(spec.scenes.map((s) => s.media));
    expect(html).toContain("aspect-ratio:16 / 9");
  });

  test("the runtime is plain ES5 that parses", () => {
    expect(() => new Function(REEL_RUNTIME)).not.toThrow();
    expect(REEL_RUNTIME).not.toMatch(/`|\$\{|=>|\blet |\bconst /);
  });

  test("the director asks for photography, and edits do not show footage addresses", () => {
    expect(reelSystemPrompt()).toMatch(/Never cartoons/);
    const spec = sanitizeReelSpec({
      scenes: [{ visual: "sea", media: { type: "image", url: stillUrl("sea", "16:9") } }],
    });
    const prompt = reelUserPrompt("make it faster", spec, "16:9");
    expect(prompt).not.toContain("pollinations");
    expect(prompt).toContain("make it faster");
  });
});

describe("photographs on slides", () => {
  test("slides with a visual get a photo, keep it on edits, and drop the emoji", () => {
    const deck = sanitizeSlidesSpec({
      slides: [
        {
          layout: "title",
          title: "Hello",
          emoji: "🍕",
          visual: "rainy street in Tokyo at night, neon reflections",
        },
        { layout: "bullets", title: "List", bullets: ["a"], emoji: "📋" },
        { layout: "title", title: "Bad", visual: "x", photo: "https://evil.example/a.jpg" },
      ],
    });
    expect(deck.slides[0].emoji).toBeUndefined();
    expect(deck.slides[1].emoji).toBe("📋");
    expect(deck.slides[2].photo).toBeUndefined();
    const withPhotos = withSlidePhotos(deck.slides, "16:9");
    expect(withPhotos[0].photo).toContain("image.pollinations.ai");
    expect(withPhotos[1].photo).toBeUndefined();
    const reread = sanitizeSlidesSpec({ slides: withPhotos });
    expect(reread.slides[0].photo).toBe(withPhotos[0].photo);
    const kept = withSlidePhotos([{ visual: deck.slides[0].visual }], "16:9", withPhotos);
    expect(kept[0].photo).toBe(withPhotos[0].photo);
  });
});
