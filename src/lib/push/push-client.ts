// Browser side of Web Push: subscribe this browser with the server's VAPID key, or unsubscribe it.
import { notifyWorker } from "@/lib/notifications";
import { fromB64url } from "./webpush";

export type PushSupport = "ok" | "unsupported" | "ios-install";

/** Whether this browser can get push alerts. iPhone Safari only can from a Home Screen app. */
export function pushSupport(nav: Navigator | undefined = typeof navigator === "undefined" ? undefined : navigator, win: (Window & typeof globalThis) | undefined = typeof window === "undefined" ? undefined : window): PushSupport {
  if (!nav || !win) return "unsupported";
  const ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  const standalone = win.matchMedia?.("(display-mode: standalone)").matches || (nav as Navigator & { standalone?: boolean }).standalone === true;
  if (!("serviceWorker" in nav) || !("PushManager" in win) || typeof Notification === "undefined") return ios && !standalone ? "ios-install" : "unsupported";
  return "ok";
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  const reg = await notifyWorker();
  return (await reg?.pushManager?.getSubscription().catch(() => null)) ?? null;
}

/** Asks permission (on the person's tap) and subscribes. Returns the subscription to save, or why not. */
export async function subscribePush(publicKey: string): Promise<PushSubscription | "blocked" | "unsupported"> {
  if (pushSupport() !== "ok") return "unsupported";
  const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (permission !== "granted") return "blocked";
  const reg = await notifyWorker();
  if (!reg) return "unsupported";
  await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(publicKey) as BufferSource });
}

/** Unsubscribes this browser; returns the endpoint so the server can forget it. */
export async function unsubscribePush(): Promise<string | null> {
  const sub = await currentPushSubscription();
  if (!sub) return null;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => false);
  return endpoint;
}
