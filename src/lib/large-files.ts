// Big files become something the AI can read, all on the device, before anything is sent:
// a video becomes one picture of its key moments, a ZIP becomes one text file of its code and text.
// This module is the pure part (limits, timing, layout, unpacking), browser- and Node-safe.
import { unzipSync } from "fflate";
import { localized } from "@/lib/langs";

export const MB = 1024 * 1024;
/** Largest video the browser is asked to open (it is never uploaded, only a few frames of it). */
export const MAX_VIDEO_BYTES = 500 * MB;
/** Largest ZIP unpacked on the device. */
export const MAX_ZIP_BYTES = 60 * MB;
/** A PDF is sent whole, so it must fit the server's limit for one file. */
export const MAX_PDF_BYTES = 4 * MB;
/** What the prompt bars' file pickers offer. */
export const PROMPT_ATTACH_ACCEPT =
  "image/*,video/*,.zip,.pdf,.txt,.md,.json,.csv,.html,.css,.js,.jsx,.ts,.tsx,.py,.svg,.xml,.yml,.yaml,.sql";
/** Key frames taken from a video. */
export const VIDEO_FRAMES = 8;
/** Text taken from a ZIP in all (about 2.7MB once encoded, under the 4MB limit for one file). */
export const MAX_ZIP_TEXT_CHARS = 2_000_000;
/** A single file inside a ZIP larger than this is listed but not read. */
export const MAX_ZIP_ENTRY_BYTES = 1 * MB;

export const isVideoFile = (f: { type: string; name: string }) =>
  f.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name);
export const isZipFile = (f: { type: string; name: string }) =>
  /zip/.test(f.type) || /\.zip$/i.test(f.name);
export const isPdfFile = (f: { type: string; name: string }) =>
  f.type === "application/pdf" || /\.pdf$/i.test(f.name);

/**
 * When to take each key frame: spread evenly, skipping the very first and last moments (often
 * black or a fade). Always at least one time, never past the end.
 */
export function frameTimes(duration: number, count = VIDEO_FRAMES): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return [0];
  const n = Math.max(1, Math.min(count, Math.ceil(duration * 2)));
  const step = duration / (n + 1);
  return Array.from({ length: n }, (_, i) => Math.min(duration - 0.05, +(step * (i + 1)).toFixed(3)));
}

/** A grid for the key frames: columns and rows, and each cell's size inside `maxWidth`. */
export function frameGrid(count: number, videoW: number, videoH: number, maxWidth = 2048) {
  const portrait = videoH > videoW;
  const cols = Math.max(1, Math.min(count, portrait ? 4 : count > 4 ? 4 : 2));
  const rows = Math.ceil(count / cols);
  const gap = 8;
  const cellW = Math.floor((maxWidth - gap * (cols + 1)) / cols);
  const ratio = videoW > 0 && videoH > 0 ? videoH / videoW : 9 / 16;
  const cellH = Math.round(cellW * ratio);
  return { cols, rows, gap, cellW, cellH, width: maxWidth, height: rows * cellH + gap * (rows + 1) };
}

/** "1:05" for a label on each frame. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const TEXT_EXT =
  /\.(txt|md|markdown|json|jsonc|csv|tsv|html?|css|scss|sass|less|js|mjs|cjs|jsx|ts|tsx|vue|svelte|py|rb|php|java|kt|swift|go|rs|c|h|cc|cpp|hpp|cs|sql|sh|bash|yml|yaml|toml|ini|env\.example|xml|svg|gradle|properties|dart|lua|r)$/i;
const TEXT_NAMES = /(^|\/)(Dockerfile|Makefile|Procfile|README|LICENSE|\.gitignore|\.editorconfig)$/;
/** Folders nobody wants the AI to read: dependencies, builds, caches, version control. */
const SKIP_DIRS = /(^|\/)(node_modules|\.git|dist|build|\.next|\.output|\.cache|coverage|__pycache__|\.venv|venv|vendor|Pods|\.idea|\.vscode|__MACOSX)\//;
const LOCK_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|Cargo\.lock|poetry\.lock|composer\.lock)$/;

/** Which files are read first: the project's own files by depth, entry points and docs first. */
function priority(path: string): number {
  const depth = path.split("/").length;
  const base = path.split("/").pop() ?? "";
  let p = depth * 10;
  if (/^(index|main|app|App)\.\w+$/.test(base)) p -= 8;
  if (/^(README|package\.json)/i.test(base)) p -= 9;
  if (/\.(md|txt)$/i.test(base) && !/^README/i.test(base)) p += 3;
  return p;
}

export type ZipText = {
  /** All the text, each file under a header with its path. */
  text: string;
  /** Files whose text is included (whole or the beginning). */
  included: number;
  /** Files left out: pictures and other binaries, dependencies, lock files, too big, or no room. */
  skipped: number;
  /** The text stopped at the limit. */
  trimmed: boolean;
};

/** Looks like text: valid UTF-8 without NUL bytes in its beginning. */
function decodeText(bytes: Uint8Array): string | null {
  const head = bytes.subarray(0, 4096);
  for (const b of head) if (b === 0) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Unpacks a ZIP's text and code into one text, within `maxChars`. Throws on a broken ZIP. */
export function zipToText(data: Uint8Array, maxChars = MAX_ZIP_TEXT_CHARS): ZipText {
  let skipped = 0;
  const files = unzipSync(data, {
    filter: (f) => {
      const keep =
        !f.name.endsWith("/") &&
        !SKIP_DIRS.test(f.name) &&
        !LOCK_FILES.test(f.name) &&
        (TEXT_EXT.test(f.name) || TEXT_NAMES.test(f.name)) &&
        f.originalSize <= MAX_ZIP_ENTRY_BYTES;
      if (!keep && !f.name.endsWith("/")) skipped++;
      return keep;
    },
  });
  const paths = Object.keys(files).sort((a, b) => priority(a) - priority(b) || a.localeCompare(b));
  const tree = paths.join("\n");
  let text = `Files in this ZIP (${paths.length}):\n${tree}\n`;
  let included = 0;
  let trimmed = false;
  for (const path of paths) {
    const body = decodeText(files[path]!);
    if (body === null) {
      skipped++;
      continue;
    }
    const block = `\n===== ${path} =====\n${body.replace(/\r\n/g, "\n")}\n`;
    const room = maxChars - text.length;
    if (room <= 200) {
      trimmed = true;
      skipped++;
      continue;
    }
    if (block.length > room) {
      text += `${block.slice(0, room - 40)}\n… (cut: size limit)\n`;
      trimmed = true;
    } else {
      text += block;
    }
    included++;
  }
  return { text, included, skipped, trimmed };
}

export const LARGE_FILE_COPY = localized({
  he: {
    reading: (name: string) => `מכין את ${name}…`,
    videoDone: (n: number) => `מהסרטון נלקחו ${n} רגעים מרכזיים לתמונה אחת`,
    zipDone: (n: number, skipped: number) =>
      `מה־ZIP נפתחו ${n} קבצי קוד וטקסט${skipped ? ` (${skipped} דולגו: תמונות, ספריות או קבצים גדולים)` : ""}`,
    zipEmpty: (name: string) => `${name}: אין ב־ZIP קבצי קוד או טקסט לקרוא`,
    zipBroken: (name: string) => `${name}: קובץ ה־ZIP פגום או מוגן בסיסמה`,
    videoFailed: (name: string) => `${name}: הדפדפן לא הצליח לפתוח את הסרטון. נסו MP4 או WebM`,
    tooBig: (name: string, limit: string) => `${name}: גדול מדי (עד ${limit})`,
    pdfTooBig: (name: string) => `${name}: קובץ PDF יכול להיות עד 4MB כרגע`,
    trimmed: (name: string) => `${name}: הקובץ ארוך, נשלח החלק הראשון שלו`,
    limits: "תמונות בכל גודל · סרטון עד 500MB (נשלחים רגעים מרכזיים) · ZIP עד 60MB · PDF וקבצים אחרים עד 4MB",
  },
  en: {
    reading: (name: string) => `Preparing ${name}…`,
    videoDone: (n: number) => `${n} key moments from the video, in one picture`,
    zipDone: (n: number, skipped: number) =>
      `Unpacked ${n} code and text files from the ZIP${skipped ? ` (${skipped} skipped: pictures, dependencies or large files)` : ""}`,
    zipEmpty: (name: string) => `${name}: the ZIP has no code or text files to read`,
    zipBroken: (name: string) => `${name}: the ZIP is damaged or password-protected`,
    videoFailed: (name: string) => `${name}: this browser couldn't open the video. Try MP4 or WebM`,
    tooBig: (name: string, limit: string) => `${name}: too large (up to ${limit})`,
    pdfTooBig: (name: string) => `${name}: PDFs can be up to 4MB for now`,
    trimmed: (name: string) => `${name}: long file, its beginning is sent`,
    limits: "Images of any size · Video up to 500MB (key moments are sent) · ZIP up to 60MB · PDF and other files up to 4MB",
  },
  ar: {
    reading: (name: string) => `جارٍ تجهيز ${name}…`,
    videoDone: (n: number) => `${n} لحظات رئيسية من الفيديو في صورة واحدة`,
    zipDone: (n: number, skipped: number) =>
      `تم فك ${n} ملفات برمجية ونصية من ZIP${skipped ? ` (تم تخطي ${skipped}: صور أو مكتبات أو ملفات كبيرة)` : ""}`,
    zipEmpty: (name: string) => `${name}: لا يحتوي ملف ZIP على ملفات برمجية أو نصية`,
    zipBroken: (name: string) => `${name}: ملف ZIP تالف أو محمي بكلمة مرور`,
    videoFailed: (name: string) => `${name}: تعذّر على المتصفح فتح الفيديو. جرّب MP4 أو WebM`,
    tooBig: (name: string, limit: string) => `${name}: كبير جدًا (حتى ${limit})`,
    pdfTooBig: (name: string) => `${name}: يمكن أن يصل ملف PDF إلى 4MB حاليًا`,
    trimmed: (name: string) => `${name}: الملف طويل، أُرسل جزؤه الأول`,
    limits: "صور بأي حجم · فيديو حتى 500MB (تُرسل لحظات رئيسية) · ZIP حتى 60MB · PDF وملفات أخرى حتى 4MB",
  },
  ru: {
    reading: (name: string) => `Готовим ${name}…`,
    videoDone: (n: number) => `${n} ключевых моментов видео на одной картинке`,
    zipDone: (n: number, skipped: number) =>
      `Из ZIP распаковано файлов с кодом и текстом: ${n}${skipped ? ` (пропущено ${skipped}: картинки, зависимости или большие файлы)` : ""}`,
    zipEmpty: (name: string) => `${name}: в ZIP нет файлов с кодом или текстом`,
    zipBroken: (name: string) => `${name}: ZIP повреждён или защищён паролем`,
    videoFailed: (name: string) => `${name}: браузер не смог открыть видео. Попробуйте MP4 или WebM`,
    tooBig: (name: string, limit: string) => `${name}: слишком большой (до ${limit})`,
    pdfTooBig: (name: string) => `${name}: PDF пока может быть до 4 МБ`,
    trimmed: (name: string) => `${name}: длинный файл, отправлено его начало`,
    limits: "Картинки любого размера · Видео до 500 МБ (отправляются ключевые моменты) · ZIP до 60 МБ · PDF и другие файлы до 4 МБ",
  },
  es: {
    reading: (name: string) => `Preparando ${name}…`,
    videoDone: (n: number) => `${n} momentos clave del video en una sola imagen`,
    zipDone: (n: number, skipped: number) =>
      `Se descomprimieron ${n} archivos de código y texto del ZIP${skipped ? ` (${skipped} omitidos: imágenes, dependencias o archivos grandes)` : ""}`,
    zipEmpty: (name: string) => `${name}: el ZIP no tiene archivos de código o texto`,
    zipBroken: (name: string) => `${name}: el ZIP está dañado o protegido con contraseña`,
    videoFailed: (name: string) => `${name}: el navegador no pudo abrir el video. Prueba MP4 o WebM`,
    tooBig: (name: string, limit: string) => `${name}: demasiado grande (hasta ${limit})`,
    pdfTooBig: (name: string) => `${name}: por ahora los PDF pueden ser de hasta 4MB`,
    trimmed: (name: string) => `${name}: archivo largo, se envía su comienzo`,
    limits: "Imágenes de cualquier tamaño · Video hasta 500MB (se envían momentos clave) · ZIP hasta 60MB · PDF y otros archivos hasta 4MB",
  },
});
