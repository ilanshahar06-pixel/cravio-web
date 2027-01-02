// Keeps device-side choices in step with the account, so every device the person signs in
// on looks and behaves the same: AI instructions and memories, text size, sounds, haptics,
// battery saver, the welcome tour, and the list of signed-in devices.
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  getTextSize,
  hapticsEnabled,
  liteMode,
  loadPersonal,
  savePersonal,
  setHaptics,
  setLiteMode,
  setTextSize,
  type TextSize,
} from "./device-prefs";
import { sanitizePersonal, type PersonalContext } from "./prefs-core";
import { setSystemSounds, systemSoundsEnabled } from "./sound";
import { getTheme, isThemeMode, setTheme, type ThemeMode } from "./theme";
import { getPersonalSync, savePersonalSync } from "./sync.functions";

// ---------- Experience settings (user metadata "cravio_device_prefs") ----------

export type ExperiencePrefs = {
  textSize: TextSize;
  lite: boolean;
  haptics: boolean;
  sounds: boolean;
  /**
   * Only kept when saved with `themeV: 2`. Before Auto became the default, "dark" was saved for
   * everyone who never chose; such old values are ignored, so the device's own setting wins.
   */
  theme?: ThemeMode;
};

/** Marks a synced theme as a real choice (saved after Auto became the default). */
export const THEME_SYNC_VERSION = 2;

export function readExperiencePrefs(metadata: unknown): ExperiencePrefs | null {
  const raw =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>).cravio_device_prefs
      : null;
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  return {
    textSize: p.textSize === "sm" || p.textSize === "lg" ? p.textSize : "md",
    lite: p.lite === true,
    haptics: p.haptics === true,
    sounds: p.sounds === true,
    ...(isThemeMode(p.theme) && p.themeV === THEME_SYNC_VERSION ? { theme: p.theme } : {}),
  };
}

function currentExperience(): ExperiencePrefs {
  return {
    textSize: getTextSize(),
    lite: liteMode(),
    haptics: hapticsEnabled(),
    sounds: systemSoundsEnabled(),
    theme: getTheme(),
  };
}

function applyExperience(p: ExperiencePrefs) {
  if (getTextSize() !== p.textSize) setTextSize(p.textSize);
  if (liteMode() !== p.lite) setLiteMode(p.lite);
  if (hapticsEnabled() !== p.haptics) setHaptics(p.haptics);
  if (systemSoundsEnabled() !== p.sounds) setSystemSounds(p.sounds);
  if (p.theme && getTheme() !== p.theme) setTheme(p.theme);
}

let experienceTimer: ReturnType<typeof setTimeout> | undefined;
/** Saves this device's experience settings to the account (after a short pause, so quick changes send once). */
export function pushExperiencePrefs() {
  clearTimeout(experienceTimer);
  experienceTimer = setTimeout(() => {
    void supabase.auth
      .updateUser({ data: { cravio_device_prefs: { ...currentExperience(), themeV: THEME_SYNC_VERSION } } })
      .catch(() => null);
  }, 600);
}

// ---------- AI instructions and memories ----------

/** Reads the account's instructions and memories into this device. Returns them, or null when offline. */
export async function pullPersonal(user: User): Promise<PersonalContext | null> {
  try {
    const res = await getPersonalSync();
    let remote = res.personal;
    if (!res.available) {
      // Before the sync table exists, the account keeps them in its metadata.
      const meta = (user.user_metadata as Record<string, unknown> | undefined)?.cravio_personal;
      remote = meta ? sanitizePersonal(meta) : null;
    }
    const local = loadPersonal(user.id);
    const localEmpty = !local.about && !local.style && local.memories.length === 0;
    if (remote) {
      savePersonal(user.id, remote);
      return remote;
    }
    // Nothing on the account yet: this device's copy becomes the account's.
    if (!localEmpty) await pushPersonal(user.id, local);
    return local;
  } catch {
    return null;
  }
}

/** Saves instructions and memories on this device and on the account. */
export async function pushPersonal(userId: string, value: PersonalContext): Promise<boolean> {
  const clean = sanitizePersonal(value);
  savePersonal(userId, clean);
  try {
    const res = await savePersonalSync({ data: { personal: clean } });
    if (!res.stored) {
      const { error } = await supabase.auth.updateUser({ data: { cravio_personal: clean } });
      if (error) return false;
    }
    return true;
  } catch {
    return false;
  }
}

// ---------- Signed-in devices (user metadata "cravio_devices") ----------

export type DeviceEntry = { id: string; name: string; lastSeen: number; revoked?: boolean };

const DEVICE_ID_KEY = "cravio_device_id";
const MAX_DEVICES = 10;
const DEVICE_TTL = 7 * 24 * 60 * 60 * 1000; // forgotten after 7 days without a visit
const SEEN_EVERY = 6 * 60 * 60 * 1000;

export function thisDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/** "Chrome · Windows" style name for this browser, from the user agent. */
export function deviceName(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /CriOS\/|Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Browser";
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac OS X/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux"
              : "";
  return os ? `${browser} · ${os}` : browser;
}

export function readDevices(metadata: unknown): DeviceEntry[] {
  const raw =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>).cravio_devices
      : null;
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((d): DeviceEntry[] => {
      if (!d || typeof d !== "object") return [];
      const e = d as Record<string, unknown>;
      if (typeof e.id !== "string" || !e.id || typeof e.lastSeen !== "number") return [];
      return [
        {
          id: e.id.slice(0, 64),
          name: typeof e.name === "string" ? e.name.slice(0, 60) : "",
          lastSeen: e.lastSeen,
          ...(e.revoked === true ? { revoked: true } : {}),
        },
      ];
    })
    .slice(0, MAX_DEVICES * 2);
}

/**
 * One entry per browser and system ("Safari · iPhone"): a browser that lost its storage, a
 * private window or an installed app used to get a new id each time and fill the list with
 * copies of the same device. Entries unseen for 7 days are dropped; a revoked entry is kept
 * until that device has signed itself out.
 */
export function dedupeDevices(list: DeviceEntry[], now: number): DeviceEntry[] {
  const seen = new Set<string>();
  return [...list]
    .filter((d) => now - d.lastSeen < DEVICE_TTL)
    .sort((a, b) => b.lastSeen - a.lastSeen)
    .filter((d) => {
      if (d.revoked) return true;
      const key = d.name || d.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_DEVICES);
}

/** The device list with this device's visit recorded, copies and old devices dropped, newest first. */
export function withThisDevice(
  list: DeviceEntry[],
  me: { id: string; name: string },
  now: number,
): DeviceEntry[] {
  // Older entries with this device's name are this same browser under an old id.
  const others = list.filter(
    (d) => d.id !== me.id && (d.revoked || !me.name || d.name !== me.name),
  );
  return dedupeDevices([{ id: me.id, name: me.name, lastSeen: now }, ...others], now);
}

async function writeDevices(list: DeviceEntry[]) {
  await supabase.auth.updateUser({ data: { cravio_devices: list } });
}

/** Signs a device out the next time it opens Cravio (or this one at once). */
export async function revokeDevice(id: string) {
  const { data } = await supabase.auth.getUser();
  const list = readDevices(data.user?.user_metadata).map((d) =>
    d.id === id ? { ...d, revoked: true } : d,
  );
  await writeDevices(list);
}

/** After "sign out of all other devices": only this device stays on the list. */
export async function keepOnlyThisDevice() {
  const { data } = await supabase.auth.getUser();
  const me = thisDeviceId();
  await writeDevices(readDevices(data.user?.user_metadata).filter((d) => d.id === me));
}

/** Returns true when this device was signed out from another device (and signs it out). */
async function checkDevice(user: User, record: boolean): Promise<boolean> {
  const id = thisDeviceId();
  if (!id) return false;
  const list = readDevices(user.user_metadata);
  const mine = list.find((d) => d.id === id);
  if (mine?.revoked) {
    await writeDevices(list.filter((d) => d.id !== id)).catch(() => null);
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    return true;
  }
  const now = Date.now();
  const name = deviceName();
  const messy = dedupeDevices(list, now).length !== list.length;
  if (
    (record || messy) &&
    (!mine || messy || now - mine.lastSeen > SEEN_EVERY || mine.name !== name)
  ) {
    await writeDevices(withThisDevice(list, { id, name }, now)).catch(() => null);
  }
  return false;
}

// ---------- Welcome tour ----------

export function onboardedOnAccount(user: User | null | undefined): boolean {
  return (user?.user_metadata as Record<string, unknown> | undefined)?.cravio_onboarded === true;
}
export function markOnboardedOnAccount() {
  void supabase.auth.updateUser({ data: { cravio_onboarded: true } }).catch(() => null);
}

// ---------- Start ----------

export const ACCOUNT_SYNCED_EVENT = "cravio:account-synced";
let syncedFor: string | null = null;

/** Brings this device in step with the account once per sign-in, and checks the device list on token refresh. */
export function startAccountSync(): () => void {
  const run = async (sessionUser: User) => {
    if (syncedFor === sessionUser.id) return;
    syncedFor = sessionUser.id;
    // The session saved in the browser can be days old: read the account as it is now.
    const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (data.user && data.user.id !== sessionUser.id) return;
    if (!data.user) {
      // Offline: try again on the next sign-in event or visit.
      syncedFor = null;
      return;
    }
    const user = data.user;
    if (await checkDevice(user, true)) return;
    const experience = readExperiencePrefs(user.user_metadata);
    if (experience) applyExperience(experience);
    else pushExperiencePrefs();
    await pullPersonal(user);
    window.dispatchEvent(new Event(ACCOUNT_SYNCED_EVENT));
  };
  const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user;
    if (!user) {
      syncedFor = null;
      return;
    }
    // Supabase asks not to await its own calls inside this callback.
    if (event === "INITIAL_SESSION" || event === "SIGNED_IN") setTimeout(() => void run(user), 0);
    else if (event === "TOKEN_REFRESHED") setTimeout(() => void checkDevice(user, false), 0);
  });
  // Coming back to the tab after a while picks up changes made on other devices.
  let lastPull = Date.now();
  const pull = async () => {
    const res = await supabase.auth.getUser().catch(() => null);
    const user = res?.data.user;
    // Still offline: the next return to the tab tries again.
    if (!user) return;
    lastPull = Date.now();
    if (await checkDevice(user, false).catch(() => null)) return;
    const experience = readExperiencePrefs(user.user_metadata);
    if (experience) applyExperience(experience);
    await pullPersonal(user).catch(() => null);
    window.dispatchEvent(new Event(ACCOUNT_SYNCED_EVENT));
  };
  // A phone that was just unlocked needs a moment before its network answers.
  let pullTimer: ReturnType<typeof setTimeout> | undefined;
  const onVisible = () => {
    clearTimeout(pullTimer);
    if (document.visibilityState !== "visible" || Date.now() - lastPull < 2 * 60 * 1000) return;
    pullTimer = setTimeout(() => void pull().catch(() => null), 600);
  };
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    sub.subscription.unsubscribe();
    clearTimeout(pullTimer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
