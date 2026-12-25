// The share poster: a Dark Glass, neon-accented image of a creation (cover, title, tagline,
// creator, and a real QR code to its link) in three formats, drawn on a canvas in the browser.
// This module is the pure part: sizes, layout, text wrapping, file names. Browser- and Node-safe.

import { localized } from "@/lib/langs";

export type PosterRatio = "square" | "story" | "wide";
export const POSTER_RATIOS: PosterRatio[] = ["square", "story", "wide"];

export const POSTER_SIZE: Record<PosterRatio, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  wide: { width: 1600, height: 900 },
};

export type Box = { x: number; y: number; w: number; h: number };
export type PosterLayout = {
  width: number;
  height: number;
  pad: number;
  cover: Box;
  qr: Box;
  /** Where the text column starts, its width, and the first baseline. */
  text: { x: number; y: number; w: number };
  titleSize: number;
  taglineSize: number;
  metaSize: number;
};

/** Where everything goes, per format. Every box stays inside the poster. */
export function posterLayout(ratio: PosterRatio): PosterLayout {
  const { width, height } = POSTER_SIZE[ratio];
  if (ratio === "wide") {
    const pad = 64;
    const coverW = Math.round(width * 0.52);
    const cover = { x: pad, y: pad, w: coverW, h: height - pad * 2 };
    const textX = pad * 2 + coverW;
    const textW = width - textX - pad;
    const qrSize = 220;
    return {
      width, height, pad, cover,
      qr: { x: width - pad - qrSize, y: height - pad - qrSize, w: qrSize, h: qrSize },
      text: { x: textX, y: pad + 70, w: textW },
      titleSize: 64, taglineSize: 32, metaSize: 26,
    };
  }
  if (ratio === "story") {
    const pad = 80;
    const cover = { x: pad, y: 220, w: width - pad * 2, h: Math.round((width - pad * 2) * 0.8) };
    const qrSize = 300;
    return {
      width, height, pad, cover,
      qr: { x: Math.round((width - qrSize) / 2), y: height - pad - qrSize - 90, w: qrSize, h: qrSize },
      text: { x: pad, y: cover.y + cover.h + 110, w: width - pad * 2 },
      titleSize: 80, taglineSize: 40, metaSize: 32,
    };
  }
  const pad = 64;
  const cover = { x: pad, y: pad, w: width - pad * 2, h: 560 };
  const qrSize = 230;
  return {
    width, height, pad, cover,
    qr: { x: width - pad - qrSize, y: height - pad - qrSize, w: qrSize, h: qrSize },
    text: { x: pad, y: cover.y + cover.h + 90, w: width - pad * 3 - qrSize },
    titleSize: 64, taglineSize: 32, metaSize: 28,
  };
}

/** Splits text into at most `maxLines` lines that fit `maxWidth` (by `measure`); adds "…" if cut. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i]!;
    if (measure(next) <= maxWidth || !line) {
      line = next;
      continue;
    }
    lines.push(line);
    line = words[i]!;
    if (lines.length === maxLines) {
      line = "";
      const last = lines[maxLines - 1]!;
      let cut = last;
      while (cut.length > 1 && measure(`${cut}…`) > maxWidth) cut = cut.slice(0, -1);
      lines[maxLines - 1] = `${cut.trimEnd()}…`;
      return lines;
    }
  }
  if (line) lines.push(line);
  // A single very long word still has to fit.
  return lines.map((l) => {
    if (measure(l) <= maxWidth) return l;
    let cut = l;
    while (cut.length > 1 && measure(`${cut}…`) > maxWidth) cut = cut.slice(0, -1);
    return `${cut}…`;
  });
}

/** A safe download name: "cravio-<title>-story.png". */
export function posterFileName(title: string, ratio: PosterRatio): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "cravio"}-${ratio}.png`;
}

/** The link the poster's QR code opens: only an http(s) address (never javascript: or data:). */
export function posterUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Whether the text runs right-to-left (Hebrew, Arabic, Persian, Urdu…), for canvas direction. */
export function isRtlText(text: string): boolean {
  const m = /[\p{L}]/u.exec(text);
  return !!m && /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(m[0]);
}

export type PosterCopy = {
  create: string;
  title: string;
  square: string;
  story: string;
  wide: string;
  download: string;
  share: string;
  by: string;
  scan: string;
  rendering: string;
  failed: string;
};

export const POSTER_COPY = localized<PosterCopy>({
  he: { create: "צור פוסטר לשיתוף", title: "פוסטר לשיתוף", square: "ריבוע 1:1", story: "סטורי 9:16", wide: "רחב 16:9", download: "הורד PNG", share: "שתף", by: "מאת", scan: "סרקו כדי לשחק", rendering: "מכין פוסטר…", failed: "לא הצלחנו ליצור את הפוסטר" },
  en: { create: "Create Share Poster", title: "Share poster", square: "Square 1:1", story: "Story 9:16", wide: "Wide 16:9", download: "Download PNG", share: "Share", by: "by", scan: "Scan to play", rendering: "Making your poster…", failed: "Couldn't make the poster" },
  ar: { create: "أنشئ ملصقًا للمشاركة", title: "ملصق المشاركة", square: "مربع 1:1", story: "قصة 9:16", wide: "عريض 16:9", download: "تنزيل PNG", share: "مشاركة", by: "بواسطة", scan: "امسح لتلعب", rendering: "جارٍ إعداد الملصق…", failed: "تعذّر إنشاء الملصق" },
  ru: { create: "Создать постер", title: "Постер для шеринга", square: "Квадрат 1:1", story: "Сторис 9:16", wide: "Широкий 16:9", download: "Скачать PNG", share: "Поделиться", by: "автор", scan: "Сканируй и играй", rendering: "Готовим постер…", failed: "Не удалось создать постер" },
  es: { create: "Crear póster para compartir", title: "Póster para compartir", square: "Cuadrado 1:1", story: "Historia 9:16", wide: "Ancho 16:9", download: "Descargar PNG", share: "Compartir", by: "por", scan: "Escanea para jugar", rendering: "Preparando tu póster…", failed: "No se pudo crear el póster" },
});
