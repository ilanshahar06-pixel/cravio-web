import { z } from "zod";
import { cleanMediaUrl, photographicVisual } from "../video/spec";

/**
 * Cravio Slide: a presentation described as data. The model writes the deck as JSON and Cravio's
 * presenter (runtime.ts) shows it, so every deck gets the same navigation, presenter mode and
 * filmstrip support.
 */
export const SLIDE_LAYOUTS = ["title", "subtitle", "bullets", "split", "stat"] as const;
export type SlideLayout = (typeof SLIDE_LAYOUTS)[number];
export const SLIDE_THEMES = ["neon", "purple", "slate"] as const;
export type SlideTheme = (typeof SLIDE_THEMES)[number];
export type SlideAspect = "16:9" | "9:16";

export type SlideColumn = { heading: string; points: string[] };

export type Slide = {
  layout: SlideLayout;
  title: string;
  /** A line under the title (title, subtitle and stat slides). */
  subtitle?: string;
  /** One emoji that sets the slide's mood (older decks; new decks use photographs). */
  emoji?: string;
  /** An English description of a photograph for the slide's background. */
  visual?: string;
  /** The photograph Cravio found or made for `visual`. */
  photo?: string;
  /** Bullet cards. */
  bullets?: string[];
  /** The two sides of a comparison. */
  left?: SlideColumn;
  right?: SlideColumn;
  /** A big number with what it means. */
  stat?: { value: string; label: string };
  /** What the speaker says, shown in presenter mode. */
  notes: string;
};

export type SlidesSpec = {
  title: string;
  theme: SlideTheme;
  aspect: SlideAspect;
  slides: Slide[];
  summary: string;
};

/** Slide counts the studio offers as presets. */
export const SLIDE_COUNT_PRESETS = [3, 5, 10, 15] as const;
export const MAX_SLIDES = 20;
const MAX_BULLETS = 6;
const MAX_POINTS = 5;

export const SLIDES_DATA_ID = "cravio-slides-data";

const cleanText = (v: unknown, max: number, fallback = "") =>
  typeof v === "string"
    ? Array.from(v, (ch) => (ch < " " || ch === "<" || ch === ">" ? " " : ch))
        .join("")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max) || fallback
    : fallback;

const cleanList = (v: unknown, maxItems: number, maxLen: number) =>
  (Array.isArray(v) ? v : [])
    .map((x) => cleanText(x, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);

/** The first emoji-like grapheme of a string, if any. */
function cleanEmoji(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const m = v.trim().match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*/u);
  return m ? m[0] : undefined;
}

const RawSlide = z
  .object({
    layout: z.unknown().optional(),
    title: z.unknown().optional(),
    subtitle: z.unknown().optional(),
    emoji: z.unknown().optional(),
    visual: z.unknown().optional(),
    photo: z.unknown().optional(),
    bullets: z.unknown().optional(),
    left: z.unknown().optional(),
    right: z.unknown().optional(),
    stat: z.unknown().optional(),
    notes: z.unknown().optional(),
  })
  .passthrough();
const RawSpec = z
  .object({
    title: z.unknown().optional(),
    theme: z.unknown().optional(),
    aspect: z.unknown().optional(),
    slides: z.array(RawSlide).min(1),
    summary: z.unknown().optional(),
  })
  .passthrough();

function cleanColumn(v: unknown, fallback: string): SlideColumn {
  const o = (v && typeof v === "object" ? v : {}) as { heading?: unknown; points?: unknown };
  return {
    heading: cleanText(o.heading, 60, fallback),
    points: cleanList(o.points, MAX_POINTS, 120),
  };
}

/** One slide, cleaned. A layout without its content falls back to a simpler one. */
export function sanitizeSlide(raw: z.infer<typeof RawSlide>, index: number): Slide {
  let layout: SlideLayout = SLIDE_LAYOUTS.includes(raw.layout as SlideLayout)
    ? (raw.layout as SlideLayout)
    : index === 0
      ? "title"
      : "bullets";
  const title = cleanText(raw.title, 90, `#${index + 1}`);
  const subtitle = cleanText(raw.subtitle, 160) || undefined;
  const notes = cleanText(raw.notes, 600);
  const emoji = cleanEmoji(raw.emoji);
  const visual = photographicVisual(cleanText(raw.visual, 300));
  const photo = cleanMediaUrl(raw.photo);
  const base = {
    title,
    notes,
    ...(emoji && !visual ? { emoji } : {}),
    ...(visual ? { visual } : {}),
    ...(visual && photo ? { photo } : {}),
  };

  if (layout === "split") {
    const left = cleanColumn(raw.left, "A");
    const right = cleanColumn(raw.right, "B");
    if (left.points.length || right.points.length) return { layout, ...base, left, right };
    layout = "bullets";
  }
  if (layout === "stat") {
    const s = (raw.stat && typeof raw.stat === "object" ? raw.stat : {}) as {
      value?: unknown;
      label?: unknown;
    };
    const value = cleanText(typeof s.value === "number" ? String(s.value) : s.value, 16);
    if (value) {
      return {
        layout,
        ...base,
        stat: { value, label: cleanText(s.label, 80) },
        ...(subtitle ? { subtitle } : {}),
      };
    }
    layout = "bullets";
  }
  if (layout === "bullets") {
    const bullets = cleanList(raw.bullets, MAX_BULLETS, 140);
    if (bullets.length) return { layout, ...base, bullets };
    layout = "subtitle";
  }
  return { layout, ...base, ...(subtitle ? { subtitle } : {}) };
}

/** Checks and cleans a deck from the model (or from an old deck). Throws if it has no slides. */
export function sanitizeSlidesSpec(input: unknown, aspect: SlideAspect = "16:9"): SlidesSpec {
  const raw = RawSpec.parse(input);
  const slides = raw.slides.slice(0, MAX_SLIDES).map(sanitizeSlide);
  const theme = SLIDE_THEMES.includes(raw.theme as SlideTheme) ? (raw.theme as SlideTheme) : "neon";
  const keptAspect = raw.aspect === "9:16" || raw.aspect === "16:9" ? raw.aspect : aspect;
  return {
    title: cleanText(raw.title, 80, slides[0]?.title ?? "Cravio Slide"),
    theme,
    aspect: keptAspect,
    slides,
    summary: cleanText(raw.summary, 400),
  };
}

/** The deck's shape from the studio's canvas: tall canvases get phone slides. */
export function aspectForCanvas(canvas: { w: number; h: number } | null | undefined): SlideAspect {
  return canvas && canvas.h > canvas.w ? "9:16" : "16:9";
}

/** How many slides the request asks for ("10 slides", "15 שקופיות"), within 1-20, or null. */
export function requestedSlideCount(request: string): number | null {
  const m = request.match(
    /(\d{1,2})\s*(?:-?\s*)(?:slides?|שקופיות|שקופית|שקפים|slajd\w*|слайд\w*|diapositivas?|شرائح|شريحة)/iu,
  );
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= MAX_SLIDES ? n : null;
}

/** The deck stored in a Cravio Slide page, or null when the code is not one. */
export function readSlidesSpec(html: string | null | undefined): SlidesSpec | null {
  if (!html || !html.includes(SLIDES_DATA_ID)) return null;
  const m = html.match(new RegExp(`<script[^>]+id="${SLIDES_DATA_ID}"[^>]*>([\\s\\S]*?)</script>`));
  if (!m?.[1]) return null;
  try {
    const data = JSON.parse(m[1]) as { deck?: unknown };
    return sanitizeSlidesSpec(data.deck);
  } catch {
    return null;
  }
}
