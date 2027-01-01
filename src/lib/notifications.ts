import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** What the "your build is ready" system notification says, in each language. */
export const BUILD_NOTICE_COPY: Record<Lang, { title: string; body: string }> = localized({
  he: { title: "✅ היצירה שלך מוכנה! ⚡", body: "קרביו סיים לבנות את הפרויקט – לחץ לצפייה" },
  en: {
    title: "✅ Your creation is ready! ⚡",
    body: "Cravio finished building your project – tap to view",
  },
  ar: { title: "✅ إبداعك جاهز! ⚡", body: "انتهى كرافيو من بناء مشروعك – اضغط للعرض" },
  ru: {
    title: "✅ Ваше творение готово! ⚡",
    body: "Cravio закончил сборку проекта – нажмите, чтобы открыть",
  },
  es: {
    title: "✅ ¡Tu creación está lista! ⚡",
    body: "Cravio terminó de construir tu proyecto – toca para verlo",
  },
});

export const NOTIFY_VIBRATE = [200, 100, 200];

/** The notification for one finished build: text, vibration, and where a tap goes. */
export function buildNotice(projectId: string, lang: Lang) {
  const copy = BUILD_NOTICE_COPY[lang] ?? BUILD_NOTICE_COPY.en;
  const url = `/build/${projectId}`;
  return {
    title: copy.title,
    options: {
      body: copy.body,
      icon: "/favicon.png",
      badge: "/badge-96.png",
      tag: `cravio-build-${projectId}`,
      vibrate: NOTIFY_VIBRATE,
      data: { url },
    } as NotificationOptions & { vibrate: number[] },
    url,
  };
}

const supported = () => typeof window !== "undefined" && typeof Notification !== "undefined";

let worker: Promise<ServiceWorkerRegistration | null> | null = null;

/** Registers the small notifications worker once. Resolves null where it is not available. */
export function notifyWorker(): Promise<ServiceWorkerRegistration | null> {
  if (worker) return worker;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    worker = Promise.resolve(null);
    return worker;
  }
  worker = navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => null);
  return worker;
}

/**
 * Called when a build prompt is sent: asks once, quietly, whether Cravio may notify
 * when the build is ready. A refusal or an unsupported browser changes nothing else.
 */
export function askBuildNotifications() {
  if (!supported()) return;
  void notifyWorker();
  if (Notification.permission !== "default") return;
  try {
    const asked = Notification.requestPermission();
    if (asked && typeof asked.catch === "function") asked.catch(() => {});
  } catch {
    // Old Safari: callback-only API, or no permission prompt here.
  }
}

/**
 * Shows the vibrating "ready" notification when the app is in the background.
 * Returns whether a notification was shown.
 */
export async function notifyBuildReady(projectId: string, lang: Lang): Promise<boolean> {
  if (!supported() || typeof document === "undefined") return false;
  if (document.visibilityState !== "hidden") return false;
  if (Notification.permission !== "granted") return false;
  const { title, options, url } = buildNotice(projectId, lang);
  const reg = await notifyWorker();
  if (reg) {
    try {
      await reg.showNotification(title, options);
      return true;
    } catch {
      // fall through to a page notification
    }
  }
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      n.close();
      if (location.pathname !== url) location.assign(url);
    };
    return true;
  } catch {
    return false;
  }
}

/** Moves the open page when a notification tap is routed to it by the worker. */
export function onNotificationOpen(go: (url: string) => void): () => void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return () => {};
  const onMessage = (e: MessageEvent) => {
    const d = e.data as { type?: string; url?: string } | null;
    if (d?.type === "cravio-open" && typeof d.url === "string" && d.url.startsWith("/")) go(d.url);
  };
  navigator.serviceWorker.addEventListener("message", onMessage);
  return () => navigator.serviceWorker.removeEventListener("message", onMessage);
}
