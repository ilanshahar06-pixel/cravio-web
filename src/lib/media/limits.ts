// Free and Pro limits for Cravio's media studios. The server uses `generate` to tell the model how
// long a piece may be; the studios use `download` to cut what a Free account can download.
import type { Lang } from "../i18n";
import { localized } from "@/lib/langs";

export type MediaKind = "video" | "music" | "podcast";
export type Plan = "free" | "pro";

export type MediaLimit = {
  /** The longest piece Cravio will make, in seconds. */
  generate: number;
  /** The longest part that can be downloaded, in seconds. */
  download: number;
  /** Pro-only extras for this kind. */
  extras: readonly string[];
};

const MIN = 60;

export const MEDIA_LIMITS: Record<MediaKind, Record<Plan, MediaLimit>> = {
  video: {
    free: { generate: 30 * MIN, download: 10 * MIN, extras: [] },
    pro: { generate: 40 * MIN, download: 40 * MIN, extras: ["fullDownload"] },
  },
  music: {
    free: { generate: 5 * MIN, download: 5 * MIN, extras: [] },
    pro: { generate: 12 * MIN, download: 12 * MIN, extras: ["hiResCover", "lyricVideo"] },
  },
  podcast: {
    free: { generate: 35 * MIN, download: 10 * MIN, extras: [] },
    pro: {
      generate: 35 * MIN,
      download: 35 * MIN,
      extras: ["videoStudio", "avatars", "audiogram"],
    },
  },
};

export function mediaLimit(kind: MediaKind, isPro: boolean): MediaLimit {
  return MEDIA_LIMITS[kind][isPro ? "pro" : "free"];
}

/** How many seconds of a piece this plan may download. */
export function downloadSeconds(kind: MediaKind, isPro: boolean, length: number): number {
  return Math.max(0, Math.min(length, mediaLimit(kind, isPro).download));
}

/** True when a Free download will be shorter than the piece. */
export function isTrimmed(kind: MediaKind, isPro: boolean, length: number): boolean {
  return downloadSeconds(kind, isPro, length) < length;
}

/** Keeps the timed items (lines, scenes) that start inside the download window. */
export function withinWindow<T extends { start: number }>(items: T[], seconds: number): T[] {
  return items.filter((it) => it.start < seconds);
}

/** The note under a studio's downloads when the Free plan cuts them. */
export const MEDIA_LIMIT_COPY: Record<Lang, { trimmed: (min: number) => string; upgrade: string }> =
  localized({
    he: {
      trimmed: (m) => `במסלול החינמי ההורדה כוללת את ${m} הדקות הראשונות`,
      upgrade: "שדרגו ל-Pro להורדה המלאה",
    },
    en: {
      trimmed: (m) => `On the Free plan, downloads include the first ${m} minutes`,
      upgrade: "Upgrade to Pro for the full download",
    },
    ar: {
      trimmed: (m) => `في الخطة المجانية يشمل التنزيل أول ${m} دقائق`,
      upgrade: "قم بالترقية إلى Pro للتنزيل الكامل",
    },
    ru: {
      trimmed: (m) => `В бесплатном плане скачиваются первые ${m} минут`,
      upgrade: "Перейдите на Pro, чтобы скачать целиком",
    },
    es: {
      trimmed: (m) => `En el plan Free, la descarga incluye los primeros ${m} minutos`,
      upgrade: "Pásate a Pro para la descarga completa",
    },
  });

/** The download window and its note, for a studio page. Pro gets no cap (null). */
export function downloadPolicy(kind: MediaKind, isPro: boolean, lang: Lang) {
  const lim = mediaLimit(kind, isPro);
  const c = MEDIA_LIMIT_COPY[lang] ?? MEDIA_LIMIT_COPY.en;
  return isPro
    ? { cap: null, note: "" }
    : { cap: lim.download, note: `${c.trimmed(Math.round(lim.download / MIN))} · ${c.upgrade}` };
}
