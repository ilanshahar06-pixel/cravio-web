import { z } from "zod";

/**
 * Cravio Reel: a video described as data. The model writes scenes (what the shot shows, the words
 * on screen, the subtitle line), Cravio finds real footage or a photographic still for each shot
 * (footage.ts), and the cinematic player (runtime.ts) plays it with camera moves, colour grading,
 * film grain, kinetic titles, word-by-word subtitles and a music bed. No drawings, no cartoons.
 */
export const REEL_ASPECTS = ["16:9", "9:16", "1:1"] as const;
export type ReelAspect = (typeof REEL_ASPECTS)[number];
export const REEL_MOODS = ["epic", "calm", "dark", "uplifting", "luxury", "tech"] as const;
export type ReelMood = (typeof REEL_MOODS)[number];
export const REEL_GRADES = ["teal-orange", "noir", "warm", "cool", "neon", "natural"] as const;
export type ReelGrade = (typeof REEL_GRADES)[number];
export const REEL_MOTIONS = [
  "push-in",
  "pull-out",
  "pan-left",
  "pan-right",
  "rise",
  "drift",
] as const;
export type ReelMotion = (typeof REEL_MOTIONS)[number];
export const REEL_TRANSITIONS = ["fade", "flash", "blur", "cut", "slide"] as const;
export type ReelTransition = (typeof REEL_TRANSITIONS)[number];
export const REEL_TITLE_STYLES = ["cinema", "bold", "minimal", "lower-third"] as const;
export type ReelTitleStyle = (typeof REEL_TITLE_STYLES)[number];

export type ReelMedia = {
  type: "image" | "video";
  url: string;
  /** "Name / Pexels" for stock footage, so the creator is credited. */
  credit?: string;
};

export type ReelScene = {
  name: string;
  /** Seconds. */
  duration: number;
  /** An English description of the shot, as a cinematographer would write it. */
  visual: string;
  /** English search words for stock footage. */
  keywords: string[];
  headline: string;
  kicker: string;
  /** The subtitle line, shown word by word. */
  caption: string;
  titleStyle: ReelTitleStyle;
  motion: ReelMotion;
  transition: ReelTransition;
  lowerThird: { name: string; role: string } | null;
  media: ReelMedia | null;
};

export type ReelSpec = {
  title: string;
  aspect: ReelAspect;
  mood: ReelMood;
  grade: ReelGrade;
  music: boolean;
  /** An accent colour for titles and bars, as #rrggbb. */
  accent: string;
  scenes: ReelScene[];
  summary: string;
};

export const REEL_DATA_ID = "cravio-reel-data";
export const MAX_SCENES = 12;
export const MIN_SCENE = 2;
export const MAX_SCENE = 12;
export const MAX_REEL_SECONDS = 120;
/** Hosts the player loads pictures and footage from. Anything else is dropped. */
export const MEDIA_HOSTS = [
  "image.pollinations.ai",
  "videos.pexels.com",
  "images.pexels.com",
  "player.vimeo.com",
] as const;

const cleanText = (v: unknown, max: number, fallback = "") =>
  typeof v === "string"
    ? Array.from(v, (ch) => (ch < " " || ch === "<" || ch === ">" ? " " : ch))
        .join("")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max) || fallback
    : fallback;

const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** An https address on one of the media hosts, or null. */
export function cleanMediaUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 2000 || /[\s"'<>\\]/.test(v)) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return (MEDIA_HOSTS as readonly string[]).includes(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

function cleanMedia(v: unknown): ReelMedia | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const url = cleanMediaUrl(o.url);
  if (!url) return null;
  const credit = cleanText(o.credit, 80);
  return { type: o.type === "video" ? "video" : "image", url, ...(credit ? { credit } : {}) };
}

/** Words that would turn a shot into a drawing. They are removed from shot descriptions. */
const DRAWN =
  /\b(cartoon(ish|y)?|anime|manga|clip ?art|vector|flat (design|illustration)|illustrat(ed|ion)|drawing|drawn|doodle|sketch(ed)?|chibi|kawaii|emoji|mascot|comic|svg|2d|pixel art|low ?poly|3d render(ed)?|claymation|pixar|disney)\b/gi;

/** A shot description that asks for a photograph, never a drawing. */
export function photographicVisual(visual: string): string {
  return visual
    .replace(DRAWN, "")
    .replace(/\s+/g, " ")
    .replace(/\s*,[\s,]*/g, ", ")
    .replace(/^[\s,]+|[\s,]+$/g, "")
    .trim();
}

const RawSpec = z.object({ scenes: z.array(z.unknown()).min(1) }).passthrough();

/** Checks and cleans a reel from the model (or from an old page). Throws if it has no scenes. */
export function sanitizeReelSpec(input: unknown, aspect?: ReelAspect): ReelSpec {
  const raw = RawSpec.parse(input) as Record<string, unknown> & { scenes: unknown[] };
  let total = 0;
  const scenes: ReelScene[] = [];
  for (const [i, s] of raw.scenes.slice(0, MAX_SCENES).entries()) {
    const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const visual = photographicVisual(cleanText(o.visual, 300));
    const headline = cleanText(o.headline, 70);
    const caption = cleanText(o.caption, 160);
    if (!visual && !headline && !caption) continue;
    let duration = Number(o.duration);
    duration = Number.isFinite(duration) ? Math.min(MAX_SCENE, Math.max(MIN_SCENE, duration)) : 5;
    if (total + duration > MAX_REEL_SECONDS) break;
    total += duration;
    const lt =
      o.lowerThird && typeof o.lowerThird === "object"
        ? (o.lowerThird as Record<string, unknown>)
        : null;
    const ltName = lt ? cleanText(lt.name, 40) : "";
    const keywords = (Array.isArray(o.keywords) ? o.keywords : [])
      .map((k) => cleanText(k, 30).toLowerCase())
      .filter(Boolean)
      .slice(0, 5);
    scenes.push({
      name: cleanText(o.name, 40, `#${i + 1}`),
      duration: Math.round(duration * 10) / 10,
      visual: visual || "cinematic city lights at night, shallow depth of field",
      keywords: keywords.length
        ? keywords
        : visual
            .split(/[\s,]+/)
            .filter((w) => w.length > 3)
            .slice(0, 3),
      headline,
      kicker: cleanText(o.kicker, 60),
      caption,
      titleStyle: pick(REEL_TITLE_STYLES, o.titleStyle, i === 0 ? "cinema" : "bold"),
      motion: pick(REEL_MOTIONS, o.motion, REEL_MOTIONS[i % REEL_MOTIONS.length]),
      transition: pick(REEL_TRANSITIONS, o.transition, "fade"),
      lowerThird: ltName ? { name: ltName, role: cleanText(lt!.role, 60) } : null,
      media: cleanMedia(o.media),
    });
  }
  if (!scenes.length) throw new Error("a reel needs at least one scene");
  const accent =
    typeof raw.accent === "string" && /^#[0-9a-f]{6}$/i.test(raw.accent)
      ? raw.accent.toLowerCase()
      : "#a855f7";
  return {
    title: cleanText(raw.title, 80, "Cravio Reel"),
    aspect: aspect ?? pick(REEL_ASPECTS, raw.aspect, "16:9"),
    mood: pick(REEL_MOODS, raw.mood, "epic"),
    grade: pick(REEL_GRADES, raw.grade, "teal-orange"),
    music: raw.music !== false,
    accent,
    scenes,
    summary: cleanText(raw.summary, 400),
  };
}

/** The reel shape that fits the studio's canvas. */
export function reelAspect(canvas: { w: number; h: number } | null | undefined): ReelAspect {
  if (!canvas) return "16:9";
  const r = canvas.w / canvas.h;
  return r < 0.8 ? "9:16" : r > 1.25 ? "16:9" : "1:1";
}

/** Pixel size of the stage for an aspect (the long side is 1920, like a 1080p export). */
export function stageSize(aspect: ReelAspect): { w: number; h: number } {
  return aspect === "9:16"
    ? { w: 1080, h: 1920 }
    : aspect === "1:1"
      ? { w: 1080, h: 1080 }
      : { w: 1920, h: 1080 };
}

/** When each scene starts and ends. */
export function reelTimeline(
  spec: Pick<ReelSpec, "scenes">,
): { name: string; start: number; end: number }[] {
  let t = 0;
  return spec.scenes.map((s) => {
    const start = t;
    t += s.duration;
    return { name: s.name, start, end: t };
  });
}

/** The reel stored in a Cravio Reel page, or null when the code is not one. */
export function readReelSpec(html: string | null | undefined): ReelSpec | null {
  if (!html || !html.includes(REEL_DATA_ID)) return null;
  const m = html.match(new RegExp(`<script[^>]+id="${REEL_DATA_ID}"[^>]*>([\\s\\S]*?)</script>`));
  if (!m?.[1]) return null;
  try {
    const data = JSON.parse(m[1]) as { reel?: unknown };
    const spec = sanitizeReelSpec(data.reel);
    return spec;
  } catch {
    return null;
  }
}
