// Which sign-in providers are switched on for this project. Supabase's public settings endpoint
// lists them, so a button for a provider that isn't set up is hidden instead of sending people
// to a raw "provider is not enabled" error page.
export type OptionalProvider = "github" | "apple";
export type ProviderState = Record<OptionalProvider, boolean>;

/** Reads `external` from /auth/v1/settings; null when it can't be read. */
export function readProviders(settings: unknown): ProviderState | null {
  if (!settings || typeof settings !== "object") return null;
  const ext = (settings as { external?: unknown }).external;
  if (!ext || typeof ext !== "object") return null;
  const on = (k: string) => (ext as Record<string, unknown>)[k] === true;
  return { github: on("github"), apple: on("apple") };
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
