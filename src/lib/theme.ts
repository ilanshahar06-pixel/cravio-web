// Light / dark / automatic appearance. The choice lives in localStorage ("cravio_theme"); a tiny
// script in <head> applies it before the first paint, so a refresh never flashes the wrong theme.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { coreText, withCore } from "@/lib/i18n-core";

export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";
export const THEME_MODES: ThemeMode[] = ["dark", "light", "system"];
export const THEME_KEY = "cravio_theme";
/** Until the person chooses, Cravio follows the device (light by day, dark by night, like other apps). */
export const DEFAULT_THEME: ThemeMode = "system";
export const THEME_EVENT = "cravio:theme";
/** Browser bar colors for each theme. */
export const THEME_COLOR: Record<ResolvedTheme, string> = { dark: "#0e0919", light: "#f4f2fb" };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const isThemeMode = (v: unknown): v is ThemeMode => v === "dark" || v === "light" || v === "system";

export function readTheme(store: Pick<Storage, "getItem"> | null | undefined): ThemeMode {
  try {
    const v = store?.getItem(THEME_KEY);
    return isThemeMode(v) ? v : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function writeTheme(store: Store | null | undefined, mode: ThemeMode): void {
  try {
    if (mode === DEFAULT_THEME) store?.removeItem(THEME_KEY);
    else store?.setItem(THEME_KEY, mode);
  } catch {
    /* storage blocked: the choice still applies for this visit */
  }
}

export function resolveTheme(mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  return mode === "system" ? (systemPrefersDark ? "dark" : "light") : mode;
}

/** The one-tap header switch: from whatever shows now to the other one. */
export function toggledTheme(resolved: ResolvedTheme): ThemeMode {
  return resolved === "dark" ? "light" : "dark";
}

type RootLike = {
  classList: { add(c: string): void; remove(...c: string[]): void; toggle(c: string, on?: boolean): boolean };
  dataset: Record<string, string | undefined>;
  style: { colorScheme: string };
};

/** Puts the theme on <html>: class "dark" or "light", data-theme, and the native color scheme. */
export function applyThemeTo(root: RootLike, resolved: ResolvedTheme): void {
  root.classList.remove("dark", "light");
  root.classList.add(resolved);
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
}

const prefersDark = () =>
  typeof window === "undefined" || !window.matchMedia ? true : window.matchMedia("(prefers-color-scheme: dark)").matches;

/** Applies a mode in the browser, with a short cross-fade (not on first load). */
export function applyTheme(mode: ThemeMode, animate = true): ResolvedTheme {
  const resolved = resolveTheme(mode, prefersDark());
  if (typeof document === "undefined") return resolved;
  const root = document.documentElement;
  if (animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("theme-switching");
    window.setTimeout(() => root.classList.remove("theme-switching"), 420);
  }
  applyThemeTo(root as unknown as RootLike, resolved);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[resolved]);
  return resolved;
}

export function getTheme(): ThemeMode {
  return readTheme(typeof window === "undefined" ? null : window.localStorage);
}

/** Saves and applies a mode, and tells open screens about it. */
export function setTheme(mode: ThemeMode): void {
  if (typeof window === "undefined") return;
  writeTheme(window.localStorage, mode);
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
}

/** In "system" mode, follows the device when it switches between light and dark. */
export function watchSystemTheme(): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const on = () => {
    if (getTheme() === "system") {
      applyTheme("system");
      window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: "system" }));
    }
  };
  mq.addEventListener?.("change", on);
  return () => mq.removeEventListener?.("change", on);
}

/** Runs in <head> before anything paints (kept tiny and dependency-free). */
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(m!=="light"&&m!=="dark")m="system";var d=m==="system"?!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches):m==="dark";var r=d?"dark":"light",h=document.documentElement;h.classList.remove("dark","light");h.classList.add(r);h.dataset.theme=r;h.style.colorScheme=r;}catch(e){}})();`;

/** CSS variables both themes must define (checked by the tests). */
export const THEME_VARS = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground",
  "accent", "accent-foreground", "destructive", "border", "input", "ring",
  "purple", "mint", "pink", "sun", "cream",
  "shadow-toy", "shadow-glow", "shadow-neon",
] as const;

export type ThemeCopy = { title: string; hint: string; dark: string; light: string; system: string; toLight: string; toDark: string; /** The header button: opens the three choices. */ menu: string };
export const THEME_COPY: Record<Lang, ThemeCopy> = withCore(localized({
  he: { title: "מראה", hint: "אוטומטי מתאים את עצמו להגדרת המכשיר.", dark: "🌙 כהה", light: "☀️ בהיר", system: "⚙️ אוטומטי", toLight: "עבור למצב בהיר", toDark: "עבור למצב כהה", menu: "מראה: כהה, בהיר או אוטומטי" },
  en: { title: "Appearance", hint: "Automatic follows your device setting.", dark: "🌙 Dark", light: "☀️ Light", system: "⚙️ Auto", toLight: "Switch to light mode", toDark: "Switch to dark mode", menu: "Appearance: dark, light or auto" },
  ar: { title: "المظهر", hint: "التلقائي يتبع إعداد جهازك.", dark: "🌙 داكن", light: "☀️ فاتح", system: "⚙️ تلقائي", toLight: "التبديل إلى الوضع الفاتح", toDark: "التبديل إلى الوضع الداكن", menu: "المظهر: داكن أو فاتح أو تلقائي" },
  ru: { title: "Оформление", hint: "Авто следует настройке устройства.", dark: "🌙 Тёмная", light: "☀️ Светлая", system: "⚙️ Авто", toLight: "Включить светлую тему", toDark: "Включить тёмную тему", menu: "Оформление: тёмное, светлое или авто" },
  es: { title: "Apariencia", hint: "Automático sigue el ajuste de tu dispositivo.", dark: "🌙 Oscuro", light: "☀️ Claro", system: "⚙️ Auto", toLight: "Cambiar a modo claro", toDark: "Cambiar a modo oscuro", menu: "Apariencia: oscuro, claro o auto" },
}), {
  title: "מראה",
  dark: (l) => `🌙 ${coreText("כהה", l)}`,
  light: (l) => `☀️ ${coreText("בהיר", l)}`,
  system: (l) => `⚙️ ${coreText("אוטומטי", l)}`,
  menu: (l) => `${coreText("מראה", l)}: ${coreText("כהה", l)} / ${coreText("בהיר", l)} / ${coreText("אוטומטי", l)}`,
});
export const themeCopy = (lang: string): ThemeCopy => THEME_COPY[lang as Lang] ?? THEME_COPY.en;
