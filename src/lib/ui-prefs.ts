/**
 * Browser-only preferences: they live in this browser (localStorage), work for guests too and
 * never touch the account or the database. Read only after hydration (useUiPrefs starts from
 * the defaults on the server and on the first client render, then reads the stored choice).
 */
import { useEffect, useState } from "react";
import { DEFAULT_VOICE, VOICE_IDS, VOICE_SPEEDS, type VoiceId, type VoiceSpeed } from "./voice/voices";

export type Accent = "purple" | "cyan" | "pink" | "gold";
export const ACCENTS: readonly Accent[] = ["purple", "cyan", "pink", "gold"];
export type StartScreen = "home" | "projects" | "arcade";
export const START_SCREENS: readonly StartScreen[] = ["home", "projects", "arcade"];
export type EnterKey = "send" | "newline";
export type DefaultModel = "fast" | "smart";

export type UiPrefs = {
  reduceMotion: boolean;
  highContrast: boolean;
  accent: Accent;
  arcadeMute: boolean;
  startScreen: StartScreen;
  defaultModel: DefaultModel;
  followUps: boolean;
  enterKey: EnterKey;
  /** The voice Cravio reads answers and talks with. */
  voice: VoiceId;
  voiceSpeed: VoiceSpeed;
};

export const DEFAULT_UI_PREFS: UiPrefs = {
  reduceMotion: false,
  highContrast: false,
  accent: "purple",
  arcadeMute: false,
  startScreen: "home",
  defaultModel: "fast",
  followUps: true,
  enterKey: "send",
  voice: DEFAULT_VOICE,
  voiceSpeed: "normal",
};

export const UI_PREFS_KEY = "cravio_ui_prefs";
/** Sent on window whenever the preferences change, so open screens follow at once. */
export const UI_PREFS_EVENT = "cravio:ui-prefs";

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

/** Stored text to preferences: anything missing, unknown or broken falls back to the default. */
export function parseUiPrefs(raw: string | null | undefined): UiPrefs {
  let o: Record<string, unknown> = {};
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (v && typeof v === "object" && !Array.isArray(v)) o = v as Record<string, unknown>;
  } catch {
    // Broken JSON: defaults.
  }
  const d = DEFAULT_UI_PREFS;
  return {
    reduceMotion: bool(o.reduceMotion, d.reduceMotion),
    highContrast: bool(o.highContrast, d.highContrast),
    accent: oneOf(o.accent, ACCENTS, d.accent),
    arcadeMute: bool(o.arcadeMute, d.arcadeMute),
    startScreen: oneOf(o.startScreen, START_SCREENS, d.startScreen),
    defaultModel: oneOf(o.defaultModel, ["fast", "smart"] as const, d.defaultModel),
    followUps: bool(o.followUps, d.followUps),
    enterKey: oneOf(o.enterKey, ["send", "newline"] as const, d.enterKey),
    voice: oneOf(o.voice, VOICE_IDS, d.voice),
    voiceSpeed: oneOf(o.voiceSpeed, Object.keys(VOICE_SPEEDS) as VoiceSpeed[], d.voiceSpeed),
  };
}

export function readUiPrefs(): UiPrefs {
  try {
    return parseUiPrefs(localStorage.getItem(UI_PREFS_KEY));
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

export function writeUiPrefs(patch: Partial<UiPrefs>): UiPrefs {
  const next = parseUiPrefs(JSON.stringify({ ...readUiPrefs(), ...patch }));
  try {
    localStorage.setItem(UI_PREFS_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the choice still applies for this visit.
  }
  applyUiPrefs(next);
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(UI_PREFS_EVENT, { detail: next }));
  return next;
}

/** The classes and attribute the page's CSS reads (see styles.css). Purple is the default look. */
export function uiPrefsClasses(p: UiPrefs): { reduceMotion: boolean; contrast: boolean; accent: Accent | null } {
  return { reduceMotion: p.reduceMotion, contrast: p.highContrast, accent: p.accent === "purple" ? null : p.accent };
}

/** Puts the preferences on <html>. Browser only, after hydration; safe to call any time. */
export function applyUiPrefs(p: UiPrefs = readUiPrefs()) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const c = uiPrefsClasses(p);
  root.classList.toggle("cravio-reduce-motion", c.reduceMotion);
  root.classList.toggle("cravio-contrast", c.contrast);
  if (c.accent) root.dataset.accent = c.accent;
  else delete root.dataset.accent;
}

/** The current preferences in a component: defaults first, the stored choice after hydration. */
export function useUiPrefs(): UiPrefs {
  const [prefs, setPrefs] = useState<UiPrefs>(DEFAULT_UI_PREFS);
  useEffect(() => {
    setPrefs(readUiPrefs());
    const on = () => setPrefs(readUiPrefs());
    window.addEventListener(UI_PREFS_EVENT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(UI_PREFS_EVENT, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  return prefs;
}

/**
 * Where the first page of a visit should go for the chosen start screen, or null to stay.
 * Only from the plain home page, once per visit; "My creations" only when signed in.
 */
export function startScreenTarget(
  p: Pick<UiPrefs, "startScreen">,
  at: { pathname: string; search: string; hash: string },
  signedIn: boolean,
  alreadyDone: boolean,
): "/projects" | "/arcade" | null {
  if (alreadyDone || at.pathname !== "/" || at.search !== "" || at.hash !== "") return null;
  if (p.startScreen === "arcade") return "/arcade";
  if (p.startScreen === "projects" && signedIn) return "/projects";
  return null;
}

/**
 * Keys a "reset browser preferences" clears: look and feel kept on this device. Never sign-in,
 * saved accounts, drafts, creations, scores or the cookie answer.
 */
export const RESETTABLE_KEYS: readonly string[] = [
  UI_PREFS_KEY,
  "cravio_theme",
  "cravio-text-size",
  "cravio-lite",
  "cravio-haptics",
  "cravio_holiday_decor",
  "cravio_sfx_muted",
  "cravio_split_ratio",
  "cravio_chat_hidden",
  "cravio_preview_theme",
  "cravio_dock_minimized",
  "cravio_annotation_color",
  "cravio_advisory_sidebar",
];

/** Temporary data a "clear search history" removes: searches and recent picks on this device. */
export const TEMP_KEYS: readonly string[] = ["cravio_arcade_searches", "cravio_recent_presets"];

export function removeKeys(keys: readonly string[], storage: Pick<Storage, "removeItem"> | null): number {
  if (!storage) return 0;
  let n = 0;
  for (const k of keys) {
    try {
      storage.removeItem(k);
      n += 1;
    } catch {
      // Blocked: skip.
    }
  }
  return n;
}

/** Runs in <head> before paint, so a chosen accent, contrast or calm motion never flashes. */
export const UI_PREFS_INIT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(UI_PREFS_KEY)})||"null");if(!p||typeof p!=="object")return;var r=document.documentElement;if(p.reduceMotion===true)r.classList.add("cravio-reduce-motion");if(p.highContrast===true)r.classList.add("cravio-contrast");if(p.accent==="cyan"||p.accent==="pink"||p.accent==="gold")r.setAttribute("data-accent",p.accent);}catch(e){}})();`;
