// What the builder's floating preview controls offer, and how its keyboard shortcuts map to actions.
import type { StudioId } from "./studios";

export type PreviewDevice = "desktop" | "tablet" | "phone";
export const PREVIEW_DEVICES: PreviewDevice[] = ["desktop", "tablet", "phone"];
/** The preview's width for each device (desktop fills the space). */
export const DEVICE_WIDTH: Record<PreviewDevice, number | null> = { desktop: null, tablet: 768, phone: 390 };
/** The CSS max-width for the preview frame. */
export const deviceMaxWidth = (d: PreviewDevice): string => (DEVICE_WIDTH[d] ? `${DEVICE_WIDTH[d]}px` : "100%");
export type PreviewTheme = "auto" | "light" | "dark";
export const PREVIEW_THEMES: PreviewTheme[] = ["auto", "light", "dark"];

/**
 * One tap flips what the preview shows: light ↔ dark. Flipping back to the system's own look
 * returns to "auto" (the clean default: the creation decides), never a forced copy of it.
 */
export function nextPreviewTheme(t: PreviewTheme, systemDark = false): PreviewTheme {
  const system = systemDark ? "dark" : "light";
  const shown = t === "auto" ? system : t;
  const next = shown === "dark" ? "light" : "dark";
  return next === system ? "auto" : next;
}

/** The frame's background before the creation paints: its forced theme, else a quiet neutral. */
export function previewFrameBg(t: PreviewTheme): string {
  return t === "dark" ? "bg-[#0b0814]" : t === "light" ? "bg-white" : "bg-foreground/[0.04]";
}

/**
 * Device sizes and element picking make sense for web apps and games that fill the window;
 * notes, drawing and shapes for anything visual on a page. Songs, videos and podcasts get neither.
 */
export function previewControlsFor(
  studio: StudioId,
  hasCanvas: boolean,
): { devices: boolean; inspect: boolean; annotate: boolean; magic: boolean } {
  const web = studio === "apps";
  return {
    devices: web && !hasCanvas,
    inspect: web,
    annotate: web || studio === "slides" || studio === "3d",
    // One-tap palette, sounds and confetti suit web apps and games.
    magic: web,
  };
}

export type ShortcutAction =
  | "fullscreen"
  | "inspect"
  | "desktop"
  | "phone"
  | "tablet"
  | "exit"
  | "text"
  | "draw"
  | "shape";

/**
 * The action for a key press, or null. Shortcuts never fire while typing, with modifier keys
 * (those belong to the browser), or for controls the creation doesn't offer.
 */
export function shortcutFor(
  e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
  opts: {
    typing: boolean;
    devices: boolean;
    inspect: boolean;
    fullscreen: boolean;
    picking: boolean;
    annotate?: boolean;
    /** A drawing tool is in use. */
    tool?: boolean;
  },
): ShortcutAction | null {
  if (e.key === "Escape") return opts.picking || opts.fullscreen || opts.tool ? "exit" : null;
  if (opts.typing || e.ctrlKey || e.metaKey || e.altKey) return null;
  switch (e.key.toLowerCase()) {
    case "f":
      return "fullscreen";
    case "i":
      return opts.inspect ? "inspect" : null;
    case "1":
      return opts.devices ? "desktop" : null;
    case "2":
      return opts.devices ? "phone" : null;
    case "3":
      return opts.devices ? "tablet" : null;
    case "t":
      return opts.annotate ? "text" : null;
    case "d":
      return opts.annotate ? "draw" : null;
    case "s":
      return opts.annotate ? "shape" : null;
    default:
      return null;
  }
}

export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.tagName !== "string") return false;
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
}

/** A script for the preview that applies the chosen theme (dark class, data-theme and color-scheme). */
export function themeHook(theme: PreviewTheme): string {
  if (theme === "auto") return "";
  const dark = theme === "dark";
  return `<script>(function(){function a(){var r=document.documentElement;r.classList.toggle("dark",${dark});r.classList.toggle("light",${!dark});r.setAttribute("data-theme","${theme}");r.style.colorScheme="${theme}"}a();document.addEventListener("DOMContentLoaded",a)})();</script>`;
}

const THEME_KEY = "cravio_preview_theme";
const SHORTCUTS_KEY = "cravio_preview_shortcuts";

export function loadPreviewTheme(): PreviewTheme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}
export function savePreviewTheme(theme: PreviewTheme) {
  try {
    if (theme === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}
export function loadShortcuts(): boolean {
  try {
    return localStorage.getItem(SHORTCUTS_KEY) !== "off";
  } catch {
    return true;
  }
}
export function saveShortcuts(on: boolean) {
  try {
    if (on) localStorage.removeItem(SHORTCUTS_KEY);
    else localStorage.setItem(SHORTCUTS_KEY, "off");
  } catch {
    /* ignore */
  }
}
