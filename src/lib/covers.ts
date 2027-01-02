// Project cover images: what a creation card shows behind it on "My creations".
// A cover is stored in projects.cover_url as either an https image address (uploaded to the
// "covers" storage bucket, or pasted) or "gradient:<id>" for one of Cravio's neon presets.

export const COVER_BUCKET = "covers";
export const MAX_COVER_BYTES = 2 * 1024 * 1024;
export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_COVER_URL = 2000;

export const COVER_GRADIENTS = {
  aurora:
    "radial-gradient(120% 90% at 15% 10%, #7c3aed 0%, transparent 55%), radial-gradient(90% 80% at 90% 90%, #06b6d4 0%, transparent 60%), #0e0919",
  nebula:
    "radial-gradient(100% 80% at 80% 15%, #db2777 0%, transparent 55%), radial-gradient(110% 90% at 10% 95%, #6d28d9 0%, transparent 60%), #0b0716",
  ocean:
    "radial-gradient(110% 90% at 20% 90%, #0ea5e9 0%, transparent 55%), radial-gradient(90% 80% at 85% 10%, #4f46e5 0%, transparent 60%), #070b18",
  ember:
    "radial-gradient(100% 90% at 85% 85%, #f97316 0%, transparent 50%), radial-gradient(100% 80% at 10% 10%, #a21caf 0%, transparent 60%), #120812",
} as const;

export type CoverGradient = keyof typeof COVER_GRADIENTS;
export const COVER_GRADIENT_IDS = Object.keys(COVER_GRADIENTS) as CoverGradient[];

export type Cover =
  | { kind: "image"; url: string }
  | { kind: "gradient"; id: CoverGradient; css: string };

/** An https address that is safe to put in an <img src>: no spaces, quotes or angle brackets. */
export function isCoverUrl(value: string): boolean {
  if (value.length > MAX_COVER_URL || /[\s"'<>\\]/.test(value)) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !!u.hostname && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** Checks a value before it is saved; null removes the cover. */
export function isCoverValue(value: string | null): boolean {
  if (value === null) return true;
  if (value.startsWith("gradient:")) return Object.hasOwn(COVER_GRADIENTS, value.slice(9));
  return isCoverUrl(value);
}

/** What a stored cover_url shows, or null for none (or anything unexpected). */
export function parseCover(value: unknown): Cover | null {
  if (typeof value !== "string" || !value) return null;
  if (value.startsWith("gradient:")) {
    const id = value.slice(9);
    return Object.hasOwn(COVER_GRADIENTS, id)
      ? { kind: "gradient", id: id as CoverGradient, css: COVER_GRADIENTS[id as CoverGradient] }
      : null;
  }
  return isCoverUrl(value) ? { kind: "image", url: value } : null;
}

/** Why a picked file cannot be a cover, or null when it can. */
export function coverFileProblem(file: { type: string; size: number }): "type" | "size" | null {
  if (!(COVER_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > MAX_COVER_BYTES) return "size";
  return null;
}

/** The storage path of a cover this person uploaded, so it can be removed when replaced. */
export function ownCoverPath(url: string | null | undefined, userId: string): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${COVER_BUCKET}/`;
  const at = url.indexOf(marker);
  if (at < 0) return null;
  const path = decodeURIComponent(url.slice(at + marker.length).split("?")[0]);
  return path.startsWith(`${userId}/`) && !path.includes("..") ? path : null;
}

/** A missing cover_url column (before the database update) reads as this. */
export function coverColumnMissing(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message: unknown }).message)
        : String(error ?? "");
  return /cover_url/.test(msg);
}

/** A launch cover for the Arcade card: PNG, JPG, WebP or an animated GIF, up to 2MB, uploaded as is. */
export const LAUNCH_COVER_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export function launchCoverProblem(file: { type: string; size: number }): "type" | "size" | null {
  if (!(LAUNCH_COVER_TYPES as readonly string[]).includes(file.type)) return "type";
  return file.size > MAX_COVER_BYTES ? "size" : null;
}

/**
 * What a creation's card shows, everywhere: the creator's own cover (an image, or a "gradient:<id>"
 * colour) first, then the automatic screenshot, then nothing (the card shows the creation itself).
 */
export function cardArtOf(cover: unknown, thumbnail: string | null | undefined): string | null {
  return parseCover(cover)?.kind === "gradient" ? String(cover) : cardImageOf(cover, thumbnail);
}

/** Like cardArtOf, but only ever an image address (for places that can't draw a gradient). */
export function cardImageOf(cover: unknown, thumbnail: string | null | undefined): string | null {
  const c = parseCover(cover);
  if (c?.kind === "image") return c.url;
  return thumbnail || null;
}
