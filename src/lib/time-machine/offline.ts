// Offline safeguard: what is typed in a prompt bar is kept on the device, so a lost connection
// (or a closed tab) never loses it. Drafts are per page and expire after a week.

export const DRAFT_PREFIX = "cravio:prompt-draft:";
export const DRAFT_TTL_MS = 7 * 24 * 3600 * 1000;
export const MAX_DRAFT = 20_000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** One draft per page: the path without query or hash, e.g. "/build/<id>". */
export function draftKey(scope: string): string {
  const path = (scope.split(/[?#]/)[0] || "/").slice(0, 200);
  return DRAFT_PREFIX + path;
}

export function saveDraft(
  store: Store | null | undefined,
  scope: string,
  text: string,
  now = Date.now(),
): void {
  if (!store) return;
  try {
    if (!text.trim()) store.removeItem(draftKey(scope));
    else
      store.setItem(draftKey(scope), JSON.stringify({ text: text.slice(0, MAX_DRAFT), at: now }));
  } catch {
    // A full or blocked storage just means no draft.
  }
}

export function readDraft(
  store: Store | null | undefined,
  scope: string,
  now = Date.now(),
): string {
  if (!store) return "";
  try {
    const raw = store.getItem(draftKey(scope));
    if (!raw) return "";
    const d = JSON.parse(raw) as { text?: unknown; at?: unknown };
    if (typeof d.text !== "string" || typeof d.at !== "number" || now - d.at > DRAFT_TTL_MS) {
      store.removeItem(draftKey(scope));
      return "";
    }
    return d.text;
  } catch {
    return "";
  }
}

export function clearDraft(store: Store | null | undefined, scope: string): void {
  try {
    store?.removeItem(draftKey(scope));
  } catch {
    // ignore
  }
}

/** The device's storage, or null where there is none (server render, private mode). */
export function browserStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
