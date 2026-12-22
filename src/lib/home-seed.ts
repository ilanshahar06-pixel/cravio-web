// Text for the home page's prompt box, left by another page (e.g. "Remix in Studio" in the
// Arcade). It only fills the box: the person still presses send, so nothing is built by itself.
const KEY = "cravio_home_seed";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const browser = (): Store | null => {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
};

export function saveHomeSeed(text: string, store: Store | null = browser()): void {
  try {
    store?.setItem(KEY, text.slice(0, 2000));
  } catch {
    /* ignore */
  }
}

export function takeHomeSeed(store: Store | null = browser()): string | null {
  try {
    const v = store?.getItem(KEY) ?? null;
    store?.removeItem(KEY);
    return v && v.trim() ? v : null;
  } catch {
    return null;
  }
}
