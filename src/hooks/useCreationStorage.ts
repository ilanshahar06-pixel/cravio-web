import { useEffect, useRef, useState, type RefObject } from "react";
import {
  applyStorageMessage,
  loadCreationData,
  readStorageMessage,
  saveCreationData,
  storageScope,
  type CreationData,
} from "@/lib/creation-storage";

/**
 * Saved state for the creation shown in `frame`, kept under `scope`. Returns the data to seed the
 * page with (read once after hydration, and again when `version` changes, so a new version starts
 * from what was saved) and keeps every change the frame sends. Only messages from that frame,
 * from a sandboxed (opaque, "null") origin, naming this scope, within the limits, are kept.
 */
export function useCreationStorage(
  frame: RefObject<HTMLIFrameElement | null>,
  scope: string | null | undefined,
  version: unknown = null,
): { ready: boolean; seed: CreationData } {
  const [seed, setSeed] = useState<CreationData>({});
  const [ready, setReady] = useState(false);
  const live = useRef<CreationData>({});

  useEffect(() => {
    if (!scope) return;
    const data = loadCreationData(scope);
    live.current = data;
    setSeed(data);
    setReady(true);
  }, [scope, version]);

  useEffect(() => {
    if (!scope) return;
    const s = storageScope(scope);
    const onMessage = (e: MessageEvent) => {
      const win = frame.current?.contentWindow;
      if (!win || e.source !== win || e.origin !== "null") return;
      const msg = readStorageMessage(e.data, s);
      if (!msg) return;
      const next = applyStorageMessage(live.current, msg);
      if (!next) return;
      live.current = next;
      saveCreationData(scope, next);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, scope]);

  return { ready, seed };
}
