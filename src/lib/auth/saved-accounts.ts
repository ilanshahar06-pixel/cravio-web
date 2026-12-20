/**
 * Accounts used on this device ("cravio_saved_accounts"), for a 1-tap account switcher.
 *
 * Each entry keeps the account's latest refresh token, exactly like the signed-in session the
 * browser already keeps; it never leaves this device. Switching never signs the current
 * account out (that would revoke its token): it stores its newest token, then resumes the
 * other account's session. Signing out deliberately drops that account's token.
 */
export const SAVED_ACCOUNTS_KEY = "cravio_saved_accounts";
export const MAX_SAVED = 5;

export type SavedAccount = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: string;
  /** Latest refresh token for a 1-tap switch; empty after a sign-out. */
  token: string;
  lastUsed: number;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function loadSaved(storage: StorageLike | null): SavedAccount[] {
  try {
    const raw = JSON.parse(storage?.getItem(SAVED_ACCOUNTS_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (a): a is SavedAccount =>
          !!a && typeof a === "object" && typeof a.id === "string" && typeof a.email === "string",
      )
      .map((a) => ({
        id: a.id,
        email: a.email.slice(0, 200),
        name: typeof a.name === "string" ? a.name.slice(0, 80) : "",
        avatarUrl: typeof a.avatarUrl === "string" ? a.avatarUrl : null,
        provider: typeof a.provider === "string" ? a.provider : "email",
        token: typeof a.token === "string" ? a.token : "",
        lastUsed: typeof a.lastUsed === "number" ? a.lastUsed : 0,
      }))
      .sort((a, b) => b.lastUsed - a.lastUsed)
      .slice(0, MAX_SAVED);
  } catch {
    return [];
  }
}

function save(storage: StorageLike | null, list: SavedAccount[]) {
  try {
    storage?.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
  } catch {
    /* storage blocked */
  }
}

/** Records (or refreshes) the signed-in account and its newest token. */
export function rememberAccount(
  storage: StorageLike | null,
  account: Omit<SavedAccount, "lastUsed">,
  now: number,
): SavedAccount[] {
  const list = loadSaved(storage).filter((a) => a.id !== account.id);
  const next = [{ ...account, lastUsed: now }, ...list];
  save(storage, next);
  return next;
}

/** Keeps the account on the list (for a quick sign-in later) but forgets its token. */
export function dropToken(storage: StorageLike | null, id: string): SavedAccount[] {
  const next = loadSaved(storage).map((a) => (a.id === id ? { ...a, token: "" } : a));
  save(storage, next);
  return next;
}

/** Removes an account from this device entirely. */
export function forgetAccount(storage: StorageLike | null, id: string): SavedAccount[] {
  const next = loadSaved(storage).filter((a) => a.id !== id);
  save(storage, next);
  return next;
}

/** The accounts to offer in the switcher: every saved one but the current, newest first. */
export function otherAccounts(list: SavedAccount[], currentId: string | null): SavedAccount[] {
  return list.filter((a) => a.id !== currentId);
}
