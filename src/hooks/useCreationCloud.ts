import { useEffect, useRef, type RefObject } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useCreatorAccount } from "@/lib/creator-account";
import { storageScope } from "@/lib/creation-storage";
import {
  cloudReply,
  decodeCloudValue,
  deviceCloudOp,
  encodeCloudValue,
  fallsBackToDevice,
  mirrorToDevice,
  readCloudRequest,
  type CloudRequest,
  type CloudTarget,
} from "@/lib/cloud-state";
import { cloudStateOp } from "@/lib/cloud-state.functions";

// Once the server says the database update is missing, stop asking until the next page load.
let cloudMissing = false;

const deviceStore = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/**
 * Answers window.cravioCloud requests from the creation in `frame`. With a `target` and a signed-in
 * person, saves go to the cloud (and a copy stays on the device for offline use); otherwise, or
 * when the cloud is unavailable, they stay on this device. Only that frame's own (sandboxed,
 * "null"-origin) messages naming this scope are answered, and only to that frame.
 */
export function useCreationCloud(frame: RefObject<HTMLIFrameElement | null>, scope: string | null | undefined, target: CloudTarget | null | undefined): void {
  const { data: viewerId } = useCreatorAccount();
  const cloudFn = useServerFn(cloudStateOp);
  const ctx = useRef({ target, signedIn: !!viewerId, cloudFn });
  ctx.current = { target, signedIn: !!viewerId, cloudFn };

  useEffect(() => {
    if (!scope) return;
    const s = storageScope(scope);

    const answer = async (req: CloudRequest) => {
      const store = deviceStore();
      const device = () => {
        const r = deviceCloudOp(store, scope, req);
        return r.ok ? ({ ok: true, value: r.value, keys: r.keys, source: "device" } as const) : ({ ok: false, error: r.reason, source: "device" } as const);
      };
      let json: string | undefined;
      if (req.op === "set") {
        const enc = encodeCloudValue(req.value);
        if (!enc.ok) return { ok: false, error: enc.reason, source: "device" } as const;
        json = enc.json;
      }
      const { target: t, signedIn, cloudFn: fn } = ctx.current;
      if (!t || !signedIn || cloudMissing || (typeof navigator !== "undefined" && navigator.onLine === false)) return device();
      try {
        const r = await fn({ data: { target: t, scope: req.scope, op: req.op, key: req.key, json } });
        if (r.ok) {
          const value = r.json !== undefined ? decodeCloudValue(r.json) : undefined;
          mirrorToDevice(store, scope, req, { value });
          return { ok: true, value: req.op === "get" ? (value ?? null) : undefined, keys: r.keys, source: "cloud" } as const;
        }
        if (r.reason === "migration") cloudMissing = true;
        if (fallsBackToDevice(r.reason)) return device();
        return { ok: false, error: r.reason, source: "cloud" } as const;
      } catch {
        return device();
      }
    };

    const onMessage = (e: MessageEvent) => {
      const win = frame.current?.contentWindow;
      if (!win || e.source !== win || e.origin !== "null") return;
      const req = readCloudRequest(e.data, s);
      if (!req) return;
      void answer(req).then((r) => {
        // Answer the same frame only (it has no origin of its own to name, hence "*").
        if (frame.current?.contentWindow === win) win.postMessage(cloudReply(s, req, r), "*");
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, scope]);
}
