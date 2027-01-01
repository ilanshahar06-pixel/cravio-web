// The owner can look at a staff member's temporary password again, on the device where it was
// made: it is kept in this browser only (never on the server) until the member sets their own
// password, the owner hides it, or a week passes. Pure apart from the storage it is given.

export const TEMP_PASSWORDS_KEY = "cravio:staff-temp-passwords";
export const TEMP_PASSWORD_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type KeptTempPassword = { name: string; username: string | null; password: string; at: number };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function readAll(store: Store): Record<string, KeptTempPassword> {
  try {
    const raw = JSON.parse(store.getItem(TEMP_PASSWORDS_KEY) ?? "{}") as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Record<string, KeptTempPassword> = {};
    for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
      const e = v as Partial<KeptTempPassword> | null;
      if (e && typeof e.password === "string" && typeof e.at === "number" && typeof e.name === "string")
        out[id] = { name: e.name, username: typeof e.username === "string" ? e.username : null, password: e.password, at: e.at };
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(store: Store, all: Record<string, KeptTempPassword>) {
  try {
    if (Object.keys(all).length) store.setItem(TEMP_PASSWORDS_KEY, JSON.stringify(all));
    else store.removeItem(TEMP_PASSWORDS_KEY);
  } catch {
    /* storage full or blocked: the password is still shown once */
  }
}

export function keepTempPassword(store: Store, userId: string, entry: Omit<KeptTempPassword, "at">, now = Date.now()) {
  writeAll(store, { ...readAll(store), [userId]: { ...entry, at: now } });
}

export function keptTempPassword(store: Store, userId: string, now = Date.now()): KeptTempPassword | null {
  const e = readAll(store)[userId];
  return e && now - e.at < TEMP_PASSWORD_TTL_MS ? e : null;
}

export function forgetTempPassword(store: Store, userId: string) {
  const all = readAll(store);
  delete all[userId];
  writeAll(store, all);
}

/**
 * Drops passwords that are no longer needed: the member set their own (or is gone from the
 * list), or the week is over. Returns the ids still kept.
 */
export function pruneTempPasswords(store: Store, members: ReadonlyArray<{ userId: string; mustChangePassword?: boolean }>, now = Date.now()): string[] {
  const all = readAll(store);
  const waiting = new Set(members.filter((m) => m.mustChangePassword).map((m) => m.userId));
  const kept: Record<string, KeptTempPassword> = {};
  for (const [id, e] of Object.entries(all)) if (waiting.has(id) && now - e.at < TEMP_PASSWORD_TTL_MS) kept[id] = e;
  writeAll(store, kept);
  return Object.keys(kept);
}
