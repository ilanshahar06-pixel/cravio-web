// Footage for Cravio Reel scenes: real stock video from Pexels when the server has a key
// (PEXELS_API_KEY), else a photographic still made for the shot. Never drawings.
import type { ReelAspect, ReelMedia, ReelScene, ReelSpec } from "./spec";
import { cleanMediaUrl, stageSize } from "./spec";

/** The words that make a still look like a frame from a film, never an illustration. */
export const CINEMATIC_STYLE =
  "cinematic film still, photorealistic photograph, shot on ARRI Alexa with anamorphic lens, shallow depth of field, natural film grain, dramatic volumetric lighting, professional color grading, 8k, highly detailed, no text, no watermark";

const GRADE_WORDS: Record<ReelSpec["grade"], string> = {
  "teal-orange": "teal and orange grade",
  noir: "moody high-contrast black and white",
  warm: "warm golden hour tones",
  cool: "cool blue tones",
  neon: "neon magenta and cyan night lights",
  natural: "natural true-to-life colors",
};

/** A seed from the text, so the same shot always gets the same picture. */
function seedOf(text: string): number {
  return Array.from(text).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000000;
}

/** A photographic still for a shot, made on request by Pollinations (no key needed). */
export function stillUrl(
  visual: string,
  aspect: ReelAspect,
  grade: ReelSpec["grade"] = "natural",
): string {
  const { w, h } = stageSize(aspect);
  // Pollinations works best around 1 megapixel; the player scales up.
  const k = Math.sqrt((1024 * 1024) / (w * h));
  const prompt = `${visual}, ${GRADE_WORDS[grade]}, ${CINEMATIC_STYLE}`;
  const negative =
    "cartoon, illustration, drawing, anime, vector, clipart, 3d render, text, watermark, logo";
  const enc = (t: string) => encodeURIComponent(t).replace(/'/g, "%27");
  return `https://image.pollinations.ai/prompt/${enc(prompt)}?width=${Math.round((w * k) / 16) * 16}&height=${Math.round((h * k) / 16) * 16}&nologo=true&model=flux&seed=${seedOf(visual)}&negative_prompt=${enc(negative)}`;
}

type PexelsVideoFile = {
  link?: string;
  width?: number;
  height?: number;
  file_type?: string;
  quality?: string;
};
type PexelsVideo = {
  duration?: number;
  width?: number;
  height?: number;
  user?: { name?: string };
  video_files?: PexelsVideoFile[];
};

/** The best mp4 of a Pexels video for the stage: the smallest one at least ~1080p, else the largest. */
export function bestPexelsFile(video: PexelsVideo, aspect: ReelAspect): string | null {
  const target = aspect === "9:16" ? stageSize(aspect).h : stageSize(aspect).w;
  const files = (video.video_files ?? [])
    .filter((f) => f.link && (f.file_type ?? "video/mp4") === "video/mp4" && f.width && f.height)
    .map((f) => ({ link: f.link!, long: Math.max(f.width!, f.height!) }))
    .filter((f) => f.long <= 2560);
  if (!files.length) return null;
  const good = files.filter((f) => f.long >= target * 0.9).sort((a, b) => a.long - b.long);
  return cleanMediaUrl((good[0] ?? files.sort((a, b) => b.long - a.long)[0]).link);
}

const ORIENTATION: Record<ReelAspect, string> = {
  "16:9": "landscape",
  "9:16": "portrait",
  "1:1": "square",
};

/** Pexels search request for a scene. Exported for tests. */
export function pexelsRequest(
  scene: Pick<ReelScene, "keywords" | "visual">,
  aspect: ReelAspect,
): string {
  const query = (scene.keywords.length ? scene.keywords.join(" ") : scene.visual).slice(0, 80);
  return `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=${ORIENTATION[aspect]}&size=medium&per_page=6`;
}

async function pexelsFootage(
  scene: ReelScene,
  aspect: ReelAspect,
  key: string,
  used: Set<string>,
  fetcher: typeof fetch,
): Promise<ReelMedia | null> {
  try {
    const res = await fetcher(pexelsRequest(scene, aspect), {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { videos?: PexelsVideo[] };
    for (const v of body.videos ?? []) {
      // Long enough to cover the scene without looping too visibly.
      if ((v.duration ?? 0) < Math.min(scene.duration, 6)) continue;
      const url = bestPexelsFile(v, aspect);
      if (!url || used.has(url)) continue;
      used.add(url);
      return {
        type: "video",
        url,
        credit: `${(v.user?.name ?? "").slice(0, 50) || "Pexels"} / Pexels`,
      };
    }
  } catch {
    // No footage: the scene gets a still instead.
  }
  return null;
}

/**
 * Gives every scene its media. Scenes that already have media keep it (an edit does not change
 * shots that were not asked about); `previous` lends media to scenes with the same shot.
 */
export async function resolveFootage(
  spec: ReelSpec,
  opts: { pexelsKey?: string; previous?: ReelSpec | null; fetcher?: typeof fetch } = {},
): Promise<ReelSpec> {
  const fetcher = opts.fetcher ?? fetch;
  const known = new Map<string, ReelMedia>();
  for (const s of opts.previous?.scenes ?? []) if (s.media) known.set(s.visual, s.media);
  const used = new Set<string>();
  const scenes = await Promise.all(
    spec.scenes.map(async (scene) => {
      const reuse = scene.media ?? known.get(scene.visual);
      if (reuse) return { ...scene, media: reuse };
      const footage = opts.pexelsKey
        ? await pexelsFootage(scene, spec.aspect, opts.pexelsKey, used, fetcher)
        : null;
      return {
        ...scene,
        media: footage ?? {
          type: "image" as const,
          url: stillUrl(scene.visual, spec.aspect, spec.grade),
        },
      };
    }),
  );
  return { ...spec, scenes };
}

/**
 * Photographs for slides that describe one: a slide keeps its photo, takes the one an earlier
 * version had for the same description, or gets a new photographic still.
 */
export function withSlidePhotos<S extends { visual?: string; photo?: string }>(
  slides: S[],
  aspect: ReelAspect,
  previous: { visual?: string; photo?: string }[] = [],
): S[] {
  const known = new Map(
    previous.filter((p) => p.visual && p.photo).map((p) => [p.visual!, p.photo!]),
  );
  return slides.map((s) => {
    if (!s.visual || s.photo) return s;
    return { ...s, photo: known.get(s.visual) ?? stillUrl(s.visual, aspect, "natural") };
  });
}
