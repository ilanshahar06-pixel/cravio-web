// Neutral placeholders while it isn't known yet whether the person is signed in: never "guest" or
// "Sign in" for someone who turns out to be signed in. The same on the server and in the browser.
import { useEffect, useState } from "react";
import { loadSaved } from "@/lib/auth/saved-accounts";

/** True until an account query has its first answer (offline there is no answer to wait for). */
export const accountPending = (q: { isPending: boolean; fetchStatus: string }) => q.isPending && q.fetchStatus !== "paused";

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
