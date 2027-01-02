// Pictures sent with a build request, kept with the creation's chat as small thumbnails so the
import { localized } from "@/lib/langs";
import { isVideoId } from "@/lib/video-store";
// stream can show them and the person can attach them again with one tap.

export type ChatImage = {
  name: string;
  mime: string;
  dataUrl: string;
  /** A still of a video: the id of the video itself, kept on the device (video-store.ts). */
  video?: string;
};

/** Thumbnails are at most this many pixels on their long side (sharp enough to build from again). */
export const THUMB_MAX_SIDE = 1024;
/** One thumbnail's data URL may not be longer than this. */
export const MAX_THUMB_CHARS = 260_000;
/** All thumbnails in one creation's chat together; the oldest give way first. */
export const MAX_CHAT_IMAGE_CHARS = 2_600_000;
export const MAX_IMAGES_PER_MESSAGE = 6;

const IMAGE_URL = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;

/** Only real, small image data URLs with a sane name survive. */
export function cleanChatImages(list: unknown): ChatImage[] {
  if (!Array.isArray(list)) return [];
  const out: ChatImage[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const { name, mime, dataUrl, video } = raw as Record<string, unknown>;
    if (typeof dataUrl !== "string" || dataUrl.length > MAX_THUMB_CHARS || !IMAGE_URL.test(dataUrl))
      continue;
    const type = dataUrl.slice(5, dataUrl.indexOf(";"));
    out.push({
      name: (typeof name === "string" && name.trim() ? name.trim() : "image").slice(0, 120),
      mime: typeof mime === "string" && mime.startsWith("image/") ? mime.slice(0, 60) : type,
      dataUrl,
      ...(isVideoId(video) ? { video } : {}),
    });
    if (out.length >= MAX_IMAGES_PER_MESSAGE) break;
  }
  return out;
}

type ChatEntry = { role?: unknown; content?: unknown; attachments?: unknown; [k: string]: unknown };

/**
 * Keeps the chat's pictures within budget: walking from the newest message back, pictures are
 * kept until the budget is spent; older ones drop their picture but keep its name.
 */
export function capChatImages<T extends ChatEntry>(chat: T[], budget = MAX_CHAT_IMAGE_CHARS): T[] {
  let left = budget;
  const out = [...chat];
  for (let i = out.length - 1; i >= 0; i--) {
    const m = out[i]!;
    const imgs = cleanChatImages(m.attachments);
    if (!imgs.length) {
      if (m.attachments !== undefined) {
        const { attachments: _drop, ...rest } = m;
        out[i] = rest as T;
      }
      continue;
    }
    const kept: ChatImage[] = [];
    for (const img of imgs) {
      if (img.dataUrl.length <= left) {
        kept.push(img);
        left -= img.dataUrl.length;
      }
    }
    const names = imgs.filter((img) => !kept.includes(img)).map((img) => img.name);
    const { attachments: _old, ...rest } = m;
    out[i] = {
      ...rest,
      ...(kept.length ? { attachments: kept } : {}),
      ...(names.length ? { attachmentNames: names } : {}),
    } as T;
  }
  return out;
}

/** A file sent with a message that is not kept as a picture: only its name and type. */
export type ChatFile = { name: string; mime: string; video?: string };

/** Names and types of the non-picture files sent with a request (nothing of their content). */
export function chatFilesOf(attachments: ReadonlyArray<{ name?: unknown; mime?: unknown; video?: unknown }> | undefined): ChatFile[] {
  const out: ChatFile[] = [];
  for (const a of attachments ?? []) {
    const mime = typeof a.mime === "string" ? a.mime.slice(0, 100) : "";
    if (mime.startsWith("image/") && mime !== "image/svg+xml") continue;
    const name = typeof a.name === "string" ? a.name.trim().slice(0, 120) : "";
    out.push({ name: name || "file", mime, ...(isVideoId(a.video) ? { video: a.video } : {}) });
    if (out.length >= MAX_IMAGES_PER_MESSAGE) break;
  }
  return out;
}

/**
 * The files of a stored chat message shown as tiles: files that were never pictures, and pictures
 * whose thumbnail gave way to newer ones (only their name is left).
 */
export function readChatFiles(m: unknown): ChatFile[] {
  if (!m || typeof m !== "object") return [];
  const { files, attachmentNames } = m as { files?: unknown; attachmentNames?: unknown };
  const out = Array.isArray(files)
    ? chatFilesOf(files.filter((f): f is Record<string, unknown> => !!f && typeof f === "object"))
    : [];
  if (Array.isArray(attachmentNames)) {
    for (const n of attachmentNames) {
      if (typeof n === "string" && n.trim() && out.length < MAX_IMAGES_PER_MESSAGE * 2) out.push({ name: n.trim().slice(0, 120), mime: "image/*" });
    }
  }
  return out;
}

/** The pictures of a stored chat message, if any. */
export function readChatImages(m: unknown): ChatImage[] {
  return m && typeof m === "object"
    ? cleanChatImages((m as { attachments?: unknown }).attachments)
    : [];
}

/** Picture labels in every language. */
export const CHAT_IMAGE_COPY = localized({
  he: {
    reuse: "השתמש שוב בתמונה",
    attachAgain: "צרף שוב לכתיבה",
    view: "צפה בתמונה בגודל מלא",
    close: "סגירה",
    zoom: "הגדלה",
    attached: "התמונה צורפה לכתיבה",
    full: "אפשר לצרף עד 6 קבצים",
  },
  en: {
    reuse: "Reuse image in prompt",
    attachAgain: "Attach again",
    view: "View full image",
    close: "Close",
    zoom: "Zoom",
    attached: "Image attached to your prompt",
    full: "You can attach up to 6 files",
  },
  ar: {
    reuse: "أعد استخدام الصورة في الطلب",
    attachAgain: "أرفق مرة أخرى",
    view: "عرض الصورة بالحجم الكامل",
    close: "إغلاق",
    zoom: "تكبير",
    attached: "أُرفقت الصورة بطلبك",
    full: "يمكنك إرفاق 6 ملفات كحد أقصى",
  },
  ru: {
    reuse: "Использовать изображение снова",
    attachAgain: "Прикрепить снова",
    view: "Открыть в полном размере",
    close: "Закрыть",
    zoom: "Увеличить",
    attached: "Изображение прикреплено к запросу",
    full: "Можно прикрепить до 6 файлов",
  },
  es: {
    reuse: "Reutilizar imagen en el mensaje",
    attachAgain: "Adjuntar de nuevo",
    view: "Ver imagen completa",
    close: "Cerrar",
    zoom: "Ampliar",
    attached: "Imagen adjuntada a tu mensaje",
    full: "Puedes adjuntar hasta 6 archivos",
  },
});
