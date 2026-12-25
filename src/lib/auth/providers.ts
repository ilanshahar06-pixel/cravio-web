// Which sign-in providers are switched on for this project. Supabase's public settings endpoint
// lists them, so a button for a provider that isn't set up is hidden instead of sending people
// to a raw "provider is not enabled" error page.
/** Optional providers: GitHub. (Google and email are always offered; Sign in with Apple is not.) */
export type OptionalProvider = "github";
export type ProviderState = Record<OptionalProvider, boolean>;

/** Reads `external` from /auth/v1/settings; null when it can't be read. */
export function readProviders(settings: unknown): ProviderState | null {
  if (!settings || typeof settings !== "object") return null;
  const ext = (settings as { external?: unknown }).external;
  if (!ext || typeof ext !== "object") return null;
  const on = (k: string) => (ext as Record<string, unknown>)[k] === true;
  return { github: on("github") };
}

export async function fetchProviders(url: string, key: string): Promise<ProviderState | null> {
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, { headers: { apikey: key } });
    if (!res.ok) return null;
    return readProviders(await res.json());
  } catch {
    return null;
  }
}

/**
 * An auth error as shown to the person: the provider's own message when it is plain and
 * readable, otherwise the friendly fallback. Messages naming the hosting platform or holding
 * raw technical detail (URLs, stack traces, JSON) never reach the screen.
 */
export function friendlyAuthError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const text = msg.trim();
  if (!text || text.length > 160) return fallback;
  if (/lovable|supabase|https?:\/\/|[{}<>]|\bat\s+\S+\s*\(|stack|undefined|null/i.test(text)) return fallback;
  return text;
}
