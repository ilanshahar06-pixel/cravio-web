// Free-plan capture guard: a best-effort deterrent. A web page can see screen sharing started from
// the page itself, screenshot keys and the window losing focus; it can NOT see recorders that run
// outside the browser (OBS, Zoom, the phone's own screen recorder). Pro is never restricted.
import type { Lang } from "../i18n";
import { localized } from "@/lib/langs";

export type CaptureEvent = {
  key: string;
  code?: string;
  metaKey?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
};

/** The media studios whose previews the guard covers. */
export const GUARDED_STUDIOS = ["music", "video", "podcast"] as const;

export function isGuardedStudio(studio: string): boolean {
  return (GUARDED_STUDIOS as readonly string[]).includes(studio);
}

/** Screenshot shortcuts: PrintScreen, macOS ⌘⇧3/4/5 and Windows ⊞⇧S (seen as Meta+Shift+S). */
export function isScreenshotKey(e: CaptureEvent): boolean {
  if (e.key === "PrintScreen" || e.code === "PrintScreen") return true;
  if (e.metaKey && e.shiftKey && /^[345s]$/i.test(e.key)) return true;
  if (e.metaKey && e.shiftKey && /^(Digit[345]|KeyS)$/.test(e.code ?? "")) return true;
  return false;
}

/** How long the media stays covered after a screenshot key, in ms. */
export const SHOT_COVER_MS = 2500;

export const CAPTURE_COPY: Record<Lang, { banner: string; upgrade: string; watermark: string }> = localized({
  he: {
    banner: "צילום ושיתוף מסך מוגנים במסלול החינמי – שדרג ל-Pro להקלטה ושיתוף חופשיים",
    upgrade: "שדרג ל-Pro",
    watermark: "Cravio · Free",
  },
  en: {
    banner:
      "Screenshots and screen sharing are protected on the Free plan – upgrade to Pro to record and share freely",
    upgrade: "Upgrade to Pro",
    watermark: "Cravio · Free",
  },
  ar: {
    banner:
      "لقطات الشاشة ومشاركتها محمية في الخطة المجانية – قم بالترقية إلى Pro للتسجيل والمشاركة بحرية",
    upgrade: "الترقية إلى Pro",
    watermark: "Cravio · Free",
  },
  ru: {
    banner:
      "Скриншоты и демонстрация экрана защищены в бесплатном плане – перейдите на Pro, чтобы свободно записывать и делиться",
    upgrade: "Перейти на Pro",
    watermark: "Cravio · Free",
  },
  es: {
    banner:
      "Las capturas y el uso compartido de pantalla están protegidos en el plan Free – pásate a Pro para grabar y compartir libremente",
    upgrade: "Pásate a Pro",
    watermark: "Cravio · Free",
  },
});
