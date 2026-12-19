// Split View: the code (or chat) pane next to the live preview, and the phone tabs.

export const SPLIT_KEY = "cravio_split_ratio";
export const SPLIT_MIN = 0.25;
export const SPLIT_MAX = 0.75;
export const SPLIT_DEFAULT = 0.5;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** Keeps the side pane between 25% and 75% of the width. */
export function clampRatio(r: number): number {
  if (!Number.isFinite(r)) return SPLIT_DEFAULT;
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, r));
}

export function loadRatio(storage?: StorageLike | null): number {
  try {
    const raw = storage?.getItem(SPLIT_KEY);
    return raw ? clampRatio(Number(raw)) : SPLIT_DEFAULT;
  } catch {
    return SPLIT_DEFAULT;
  }
}

export function saveRatio(r: number, storage?: StorageLike | null) {
  try {
    storage?.setItem(SPLIT_KEY, clampRatio(r).toFixed(3));
  } catch {
    // Storage blocked: the ratio still works for this visit.
  }
}

/**
 * The side pane's share for a pointer at `x`. The side pane sits at the start of the row:
 * the left edge in left-to-right pages, the right edge in right-to-left ones.
 */
export function ratioAt(x: number, left: number, width: number, rtl: boolean): number {
  if (width <= 0) return SPLIT_DEFAULT;
  const fromLeft = (x - left) / width;
  return clampRatio(rtl ? 1 - fromLeft : fromLeft);
}

/** Arrow keys move the divider by 2%; Home and End jump to the limits. */
export function ratioForKey(r: number, key: string, rtl: boolean): number | null {
  const step = 0.02;
  const grow = rtl ? "ArrowLeft" : "ArrowRight";
  const shrink = rtl ? "ArrowRight" : "ArrowLeft";
  if (key === grow) return clampRatio(r + step);
  if (key === shrink) return clampRatio(r - step);
  if (key === "Home") return SPLIT_MIN;
  if (key === "End") return SPLIT_MAX;
  return null;
}

/** The builder's views: the live preview, the code, and the build stream (writing). */
export type MobileTab = "preview" | "code" | "stream";
export const MOBILE_TABS: MobileTab[] = ["preview", "code", "stream"];
/** Desktop shows the stream beside the main view, so only preview and code switch there. */
export function viewsFor(phone: boolean): MobileTab[] {
  return phone ? MOBILE_TABS : ["preview", "code"];
}
/** The main pane's view on desktop (the stream is always beside it). */
export function mainView(view: MobileTab): "preview" | "code" {
  return view === "code" ? "code" : "preview";
}
export type CodeTab = "html" | "css" | "js" | "full";

/** The creation's code cut into its parts, for the HTML, CSS and JavaScript tabs. */
export function splitCode(full: string): Record<CodeTab, string> {
  const css = Array.from(full.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi))
    .map((m) => m[1]!.trim())
    .filter(Boolean)
    .join("\n\n");
  const js = Array.from(
    full.matchAll(
      /<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/(?:ld\+)?json)[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  )
    .map((m) => m[1]!.trim())
    .filter(Boolean)
    .join("\n\n");
  const html = full
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "<!-- CSS -->")
    .replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, "<!-- JS -->");
  return { html, css, js, full };
}
