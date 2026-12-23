import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { getLikeCounts, getMyLikes, setLike } from "@/lib/likes/likes.functions";
import { likesCopy, mergeLikes, readLocalLikes, toggleLike, writeLocalLikes, type LikeKey, type LikeState } from "@/lib/likes/likes";
import { useI18n } from "@/lib/i18n";
import { haptic } from "@/lib/device-prefs";

const store = () => (typeof window === "undefined" ? null : window.localStorage);

/** Hearts for the Arcade: counts from the server, the viewer's own hearts, instant toggling. */
export function useLikes(keys: LikeKey[], viewerId: string | null) {
  const { lang } = useI18n();
  const countsFn = useServerFn(getLikeCounts);
  const mineFn = useServerFn(getMyLikes);
  const setFn = useServerFn(setLike);
  const sig = useMemo(() => [...keys].sort().join(","), [keys]);
  const counts = useQuery({ queryKey: ["like-counts", sig], enabled: keys.length > 0, staleTime: 60_000, queryFn: () => countsFn({ data: { keys: keys.slice(0, 200) } }) });
  const mine = useQuery({ queryKey: ["my-likes", viewerId, sig], enabled: !!viewerId && keys.length > 0, queryFn: () => mineFn({ data: { keys: keys.slice(0, 200) } }) });
  const [state, setState] = useState<LikeState>(() => ({ mine: readLocalLikes(store()), counts: {} }));
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    if (counts.data) setState((s) => ({ ...s, counts: { ...counts.data.counts, ...Object.fromEntries(Object.entries(s.counts).filter(([k]) => !(k in counts.data.counts))) } }));
  }, [counts.data]);
  useEffect(() => {
    if (!mine.data) return;
    // Hearts given on this device before signing in move to the account.
    const local = readLocalLikes(store());
    const server = new Set(mine.data.mine);
    for (const k of local) if (!server.has(k) && keys.includes(k)) void setFn({ data: { key: k, on: true } }).catch(() => {});
    setState((s) => ({ ...s, mine: mergeLikes(server, local) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine.data]);

  const toggle = useCallback(
    (key: LikeKey) => {
      haptic(8);
      const next = toggleLike(ref.current, key);
      const on = next.mine.has(key);
      ref.current = next;
      writeLocalLikes(store(), next.mine);
      setState(next);
      if (!viewerId) {
        toast(likesCopy(lang).signInToSync, { id: "likes-local" });
        return;
      }
      void setFn({ data: { key, on } })
        .then((r) => setState((s) => ({ ...s, counts: { ...s.counts, [key]: r.count } })))
        .catch(() => {
          /* the table may not exist yet: the heart stays on this device */
        });
    },
    [viewerId, setFn, lang],
  );
  return { mine: state.mine, counts: state.counts, toggle };
}
