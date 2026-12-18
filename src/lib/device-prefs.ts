/**
 * Preferences kept on this device only: text size, battery saver, haptics, the
 * personal AI context, and a copy of the "save chat history" choice that local
 * chat storage reads without waiting for the network.
 */
import { EMPTY_PERSONAL, sanitizePersonal, type PersonalContext } from "./prefs-core";

export type TextSize = "sm" | "md" | "lg";
export const TEXT_SIZES: TextSize[] = ["sm", "md", "lg"];
const TEXT_SCALE: Record<TextSize, string> = { sm: "93.75%", md: "", lg: "112.5%" };

const TEXT_KEY = "cravio-text-size";
const LITE_KEY = "cravio-lite";
const HAPTICS_KEY = "cravio-haptics";
const SAVE_CHATS_KEY = "cravio-save-chats";
const personalKey = (userId: string) => `cravio_personal:${userId}`;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice still applies for this visit.
  }
}

export function getTextSize(): TextSize {
  const v = read(TEXT_KEY);
  return v === "sm" || v === "lg" ? v : "md";
}
export function setTextSize(size: TextSize) {
  write(TEXT_KEY, size === "md" ? null : size);
  applyDevicePrefs();
}

export function liteMode(): boolean {
  return read(LITE_KEY) === "on";
}
export function setLiteMode(on: boolean) {
  write(LITE_KEY, on ? "on" : null);
  applyDevicePrefs();
}

/** On unless the person turned haptics off (phones without vibration just ignore it). */
export function hapticsEnabled(): boolean {
  return read(HAPTICS_KEY) !== "off";
}
export function setHaptics(on: boolean) {
  write(HAPTICS_KEY, on ? "on" : "off");
}

/** A short vibration on phones that support it, when the person turned haptics on. */
export function haptic(pattern: number | number[] = [8]) {
  // Only in the browser, after hydration (never during server rendering).
  if (typeof navigator === "undefined" || typeof window === "undefined" || !hapticsEnabled()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not supported.
  }
}

/** Applies text size and battery saver to the page. Safe to call any time in the browser. */
export function applyDevicePrefs() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.fontSize = TEXT_SCALE[getTextSize()];
  root.classList.toggle("cravio-lite", liteMode());
}

/** Sent on window after "Delete all chat history", so open chat screens empty themselves. */
export const CHATS_CLEARED_EVENT = "cravio:chats-cleared";

/** False only after the person turned chat saving off (mirrors the account choice). */
export function chatSavingOn(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    return (storage ?? localStorage).getItem(SAVE_CHATS_KEY) !== "off";
  } catch {
    return true;
  }
}
export function mirrorChatSaving(on: boolean) {
  write(SAVE_CHATS_KEY, on ? null : "off");
}

export function loadPersonal(userId: string): PersonalContext {
  const raw = read(personalKey(userId));
  if (!raw) return { ...EMPTY_PERSONAL, memories: [] };
  try {
    return sanitizePersonal(JSON.parse(raw));
  } catch {
    return { ...EMPTY_PERSONAL, memories: [] };
  }
}
export function savePersonal(userId: string, value: PersonalContext) {
  const clean = sanitizePersonal(value);
  const empty = !clean.about && !clean.style && clean.memories.length === 0;
  write(personalKey(userId), empty ? null : JSON.stringify(clean));
}
