import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { recordCreationEvent } from "@/lib/analytics/creation-stats.functions";
import { onceKey } from "@/lib/analytics/creation-stats";

type Target = { kind: "publish"; slug: string } | { kind: "share"; shareId: string };

// Reported at most once per page load for each target and event (the server keeps one per day).
const sent = new Set<string>();

/** The random device id the play counter already uses (no personal data). */
function deviceId(): string | null {
  const key = "cravio.device";
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(key, id);
    }
    return /^[A-Za-z0-9_-]{6,64}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * Creator Stats: an "open" when a public creation's page loads, and a "play" once someone has
 * stayed with it for a few seconds. Fire and forget; never affects the page.
 */
export function useCreationEvents(target: Target | null, enabled = true): void {
  const fn = useServerFn(recordCreationEvent);
  const qc = useQueryClient();
  const id = target ? (target.kind === "publish" ? `p:${target.slug}` : `s:${target.shareId}`) : "";
  useEffect(() => {
    if (!target || !enabled) return;
    const device = deviceId();
    if (!device) return;
    const send = (event: "open" | "play") => {
      const k = onceKey(id, event);
      if (sent.has(k)) return;
      sent.add(k);
      void fn({ data: { target, event, deviceId: device } })
        .then((r) => {
          // The views counter on the page includes this visit right away.
          if (r.ok && event === "open" && target.kind === "publish") void qc.invalidateQueries({ queryKey: ["views", target.slug] });
        })
        .catch(() => {});
    };
    send("open");
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") send("play");
    }, 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, enabled, fn, qc]);
}
