import { useEffect, useState, type RefObject } from "react";

/** Latest message of one kind from the preview iframe, read through `read` (the iframe is untrusted). */
export function usePreviewState<T>(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  key: string,
  read: (v: unknown) => T | null,
  resetOn: unknown,
): T | null {
  const [state, setState] = useState<T | null>(null);
  useEffect(() => {
    setState(null);
    const onMsg = (e: MessageEvent) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const raw = (e.data as Record<string, unknown> | null)?.[key];
      if (raw === undefined) return;
      const next = read(raw);
      if (next) setState(next);
    };
    // A creation may report before this listener exists, so ask it again now and whenever the preview reloads.
    const ask = () => sendPreviewCommand(iframeRef, { type: "report" });
    const onLoad = (e: Event) => {
      if (e.target === iframeRef.current) ask();
    };
    window.addEventListener("message", onMsg);
    document.addEventListener("load", onLoad, true);
    ask();
    return () => {
      window.removeEventListener("message", onMsg);
      document.removeEventListener("load", onLoad, true);
    };
  }, [iframeRef, key, read, resetOn]);
  return state;
}

export type PreviewCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "seek"; t: number }
  | { type: "go"; index: number }
  | { type: "report" };

/** Sends a command to the running creation. The preview has an opaque origin, so "*" is the only target. */
export function sendPreviewCommand(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  cmd: PreviewCommand,
): void {
  iframeRef.current?.contentWindow?.postMessage({ __cravioCmd: cmd }, "*");
}
