// Neutral placeholders while it isn't known yet whether the person is signed in: never "guest" or
// "Sign in" for someone who turns out to be signed in. The same on the server and in the browser.
import { useEffect, useState, useSyncExternalStore } from "react";
import { loadSaved } from "@/lib/auth/saved-accounts";

const never = () => () => {};
/** False on the server and while the page hydrates, then true. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/**
 * An account query as the page should show it: pending until the first answer (offline there is no
 * answer to wait for), and while the page hydrates even if the answer is already in, because the
 * server drew it without one.
 */
export function useAccountView<T>(q: { data: T | undefined; isPending: boolean; fetchStatus: string }): { data: T | undefined; pending: boolean } {
  const hydrated = useHydrated();
  return hydrated ? { data: q.data, pending: q.isPending && q.fetchStatus !== "paused" } : { data: undefined, pending: true };
}

/**
 * In place of a name inside a greeting. With `guest` (the word shown when signed out) it takes the
 * room of the name that will most likely replace it, so the lines below don't move.
 */
export function NameSkeleton({ guest }: { guest?: string }) {
  const [room, setRoom] = useState<string | null>(null);
  useEffect(() => {
    if (!guest) return;
    const signedIn = document.documentElement.dataset.session === "in";
    const last = signedIn ? [...loadSaved(window.localStorage)].sort((a, b) => b.lastUsed - a.lastUsed)[0] : undefined;
    setRoom(signedIn ? last?.name || null : guest);
  }, [guest]);
  if (room)
    return (
      <span aria-hidden className="animate-pulse select-none rounded-full bg-foreground/15 box-decoration-clone" style={{ color: "transparent" }}>
        {room}
      </span>
    );
  return <span aria-hidden className="inline-block h-[0.62em] w-[2.6em] animate-pulse rounded-full bg-foreground/15 align-baseline" />;
}
