// Live camera and attachments for Cravio Live: frame sizing, the files sent with a spoken
// question, and the sheet's words. Pure, browser- and Node-safe (the capture itself is in the sheet).

import { MAX_ADVISORY_FILES, type AdvisoryAttachment } from "@/lib/advisory-chat";
import { localized } from "@/lib/langs";

export type Facing = "user" | "environment";

/** Widest camera frame sent to the AI; enough to read text, small enough to send fast. */
export const MAX_FRAME_WIDTH = 896;
/** JPEG quality of a camera frame. */
export const FRAME_QUALITY = 0.72;

/** The size to draw a camera frame at: at most `max` wide (and tall), keeping its shape. */
export function frameSize(width: number, height: number, max = MAX_FRAME_WIDTH): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function otherFacing(f: Facing): Facing {
  return f === "user" ? "environment" : "user";
}

/** A camera frame (a JPEG data URL) as an attachment. Null for anything that isn't one. */
export function frameAttachment(dataUrl: string | null | undefined, at = new Date()): AdvisoryAttachment | null {
  const m = /^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl ?? "");
  if (!m || m[2]!.length < 100) return null;
  const hh = String(at.getHours()).padStart(2, "0");
  const mm = String(at.getMinutes()).padStart(2, "0");
  const ss = String(at.getSeconds()).padStart(2, "0");
  return { name: `camera-${hh}${mm}${ss}.jpg`, kind: "image", mediaType: m[1]!, data: m[2]! };
}

/** The files sent with one spoken question: the camera frame first, then attached files (max 4). */
export function liveTurnFiles(
  frame: AdvisoryAttachment | null,
  attached: AdvisoryAttachment[],
): AdvisoryAttachment[] | undefined {
  const all = [...(frame ? [frame] : []), ...attached].slice(0, MAX_ADVISORY_FILES);
  return all.length ? all : undefined;
}

export type LiveExtraCopy = {
  camera: string;
  cameraOff: string;
  flip: string;
  cameraDenied: string;
  cameraHint: string;
  attach: string;
  remove: string;
  attachedHint: string;
  tooMany: string;
  fileTooBig: string;
  fileUnsupported: string;
};

export const LIVE_EXTRA_COPY = localized<LiveExtraCopy>({
  he: {
    camera: "הפעל מצלמה",
    cameraOff: "כבה מצלמה",
    flip: "החלף מצלמה",
    cameraDenied: "אין גישה למצלמה. אפשר אותה בהגדרות הדפדפן.",
    cameraHint: "קרביו רואה את מה שהמצלמה מראה כשאתה שואל",
    attach: "צרף קובץ או תמונה",
    remove: "הסר",
    attachedHint: "יצורף לשאלה הבאה",
    tooMany: "אפשר לצרף עד 4 קבצים",
    fileTooBig: "הקובץ גדול מדי",
    fileUnsupported: "סוג הקובץ לא נתמך",
  },
  en: {
    camera: "Turn on camera",
    cameraOff: "Turn off camera",
    flip: "Switch camera",
    cameraDenied: "Camera access is blocked. Allow it in your browser settings.",
    cameraHint: "Cravio sees what your camera shows when you ask",
    attach: "Attach a file or image",
    remove: "Remove",
    attachedHint: "Goes with your next question",
    tooMany: "You can attach up to 4 files",
    fileTooBig: "This file is too large",
    fileUnsupported: "This file type isn't supported",
  },
  ar: {
    camera: "تشغيل الكاميرا",
    cameraOff: "إيقاف الكاميرا",
    flip: "تبديل الكاميرا",
    cameraDenied: "الوصول إلى الكاميرا محظور. اسمح به في إعدادات المتصفح.",
    cameraHint: "يرى Cravio ما تعرضه الكاميرا عندما تسأل",
    attach: "إرفاق ملف أو صورة",
    remove: "إزالة",
    attachedHint: "سيُرفق بسؤالك التالي",
    tooMany: "يمكنك إرفاق 4 ملفات كحد أقصى",
    fileTooBig: "الملف كبير جدًا",
    fileUnsupported: "نوع الملف غير مدعوم",
  },
  ru: {
    camera: "Включить камеру",
    cameraOff: "Выключить камеру",
    flip: "Сменить камеру",
    cameraDenied: "Доступ к камере запрещён. Разрешите его в настройках браузера.",
    cameraHint: "Cravio видит то, что показывает камера, когда вы спрашиваете",
    attach: "Прикрепить файл или фото",
    remove: "Убрать",
    attachedHint: "Будет приложено к следующему вопросу",
    tooMany: "Можно прикрепить до 4 файлов",
    fileTooBig: "Файл слишком большой",
    fileUnsupported: "Этот тип файла не поддерживается",
  },
  es: {
    camera: "Activar cámara",
    cameraOff: "Apagar cámara",
    flip: "Cambiar cámara",
    cameraDenied: "El acceso a la cámara está bloqueado. Permítelo en los ajustes del navegador.",
    cameraHint: "Cravio ve lo que muestra tu cámara cuando preguntas",
    attach: "Adjuntar archivo o imagen",
    remove: "Quitar",
    attachedHint: "Irá con tu próxima pregunta",
    tooMany: "Puedes adjuntar hasta 4 archivos",
    fileTooBig: "El archivo es demasiado grande",
    fileUnsupported: "Este tipo de archivo no es compatible",
  },
});
