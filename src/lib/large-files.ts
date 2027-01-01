// Big files become something the AI can read, all on the device, before anything is sent:
// a video is read from start to end (moments along all of it, plus everything said in it), a ZIP becomes one text file of its code and text.
// This module is the pure part (limits, timing, layout, unpacking), browser- and Node-safe.
import { unzipSync } from "fflate";
import { localized } from "@/lib/langs";

export const MB = 1024 * 1024;
/** Largest video the browser is asked to open (the file itself is never uploaded). */
export const MAX_VIDEO_BYTES = 500 * MB;
/** Largest ZIP unpacked on the device. */
export const MAX_ZIP_BYTES = 60 * MB;
/** A PDF is sent whole, so it must fit the server's limit for one file. */
export const MAX_PDF_BYTES = 4 * MB;
/** What the prompt bars' file pickers offer. */
export const PROMPT_ATTACH_ACCEPT =
  "image/*,video/*,.zip,.pdf,.txt,.md,.json,.csv,.html,.css,.js,.jsx,.ts,.tsx,.py,.svg,.xml,.yml,.yaml,.sql";
/** A video is shown to the AI as sheets of moments spread over its whole length. */
export const VIDEO_SHEETS = 4;
export const MOMENTS_PER_SHEET = 16;
/** Sound is decoded in memory, so a very large file is read by its pictures only. */
export const MAX_VIDEO_AUDIO_BYTES = 200 * MB;
/** Speech is transcribed in pieces of this many seconds, up to 30 minutes. */
export const AUDIO_CHUNK_SECONDS = 90;
export const MAX_AUDIO_CHUNKS = 20;
export const AUDIO_RATE = 16_000;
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
 * When to take each moment: the video is cut into equal slices and each gives its middle, so no
 * part of it is left out. Two a second for short clips, fewer as it gets longer.
 */
export function momentTimes(duration: number, max = VIDEO_SHEETS * MOMENTS_PER_SHEET): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return [0];
  const n = Math.max(1, Math.min(max, Math.ceil(duration * 2)));
  return Array.from({ length: n }, (_, i) => +(((i + 0.5) * duration) / n).toFixed(3));
}

/** The grid of one sheet: columns and rows, and each cell's size inside `maxWidth`. */
export function sheetGrid(count: number, videoW: number, videoH: number, maxWidth = 2048) {
  const cols = Math.max(1, Math.min(count, videoH > videoW ? 6 : 4));
  const rows = Math.ceil(count / cols);
  const gap = 8;
  const cellW = Math.floor((maxWidth - gap * (cols + 1)) / cols);
  const ratio = videoW > 0 && videoH > 0 ? videoH / videoW : 9 / 16;
  const cellH = Math.round(cellW * ratio);
  return { cols, rows, gap, cellW, cellH, width: maxWidth, height: rows * cellH + gap * (rows + 1) };
}

/** The pieces of a soundtrack to transcribe, as sample ranges. */
export function audioChunks(samples: number, rate = AUDIO_RATE): { start: number; end: number; at: number }[] {
  const size = AUDIO_CHUNK_SECONDS * rate;
  const out: { start: number; end: number; at: number }[] = [];
  for (let start = 0; start < samples && out.length < MAX_AUDIO_CHUNKS; start += size)
    out.push({ start, end: Math.min(samples, start + size), at: start / rate });
  return out;
}

/** Nothing to hear: no half second of it is louder than a whisper of noise. */
export function isSilent(samples: Float32Array, rate = AUDIO_RATE): boolean {
  const win = Math.max(1, Math.floor(rate / 2));
  for (let i = 0; i < samples.length; i += win) {
    const end = Math.min(samples.length, i + win);
    let sum = 0;
    for (let j = i; j < end; j++) sum += samples[j]! * samples[j]!;
    if (Math.sqrt(sum / (end - i)) > 0.003) return false;
  }
  return true;
}

/** Mono 16-bit WAV bytes. */
export function wavBytes(samples: Float32Array, rate = AUDIO_RATE): Uint8Array {
  const out = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(out.buffer);
  const str = (at: number, t: string) => { for (let i = 0; i < t.length; i++) out[at + i] = t.charCodeAt(i); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]!));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return out;
}

/** Moves the "[m:ss]" stamps at line starts from the piece's own clock to the whole video's. */
export function shiftStamps(text: string, by: number): string {
  return text.replace(/^(\s*)\[(\d{1,2}):(\d{2})\]/gm, (_, sp: string, m: string, s: string) => `${sp}[${clock(+m * 60 + +s + by)}]`);
}

/**
 * How the sound was read: all of it, only its first 30 minutes, some pieces failed, none could be
 * read, or there is nothing to hear.
 */
export type VideoSound = "full" | "first" | "gaps" | "failed" | "none";

/** What the AI is told about a video, before its pictures. */
export function videoNote(v: { name: string; duration: number; moments: number; sheets: number; sound: VideoSound; transcript: string }): string {
  const sound =
    v.sound === "none" ? "No readable sound was found in it."
    : v.sound === "failed" ? "Its sound could not be read: say so if the request depends on what is said in it."
    : `Everything heard in it, with times${v.sound === "first" ? " (the first 30 minutes only)" : v.sound === "gaps" ? " (some parts could not be read)" : ""}:\n${v.transcript}`;
  return `VIDEO "${v.name}", ${clock(v.duration)} long. The pictures of it are: one still, then ${v.sheets} sheet(s) with ${v.moments} moments covering it from start to end, in order (left to right, top to bottom), each labelled with its time. Read them together as one continuous video: what happens, what changes and in what order. The grid of the sheets is only how the moments are laid out: never copy the grid or the time labels into what you build. When the person speaks in the video, treat what they ask for as part of the request.\n${sound}`;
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
    videoDone: (len: string, n: number) => `קראתי את כל הסרטון (${len}): ${n} רגעים לכל אורכו`,
    videoSound: { full: "וגם כל מה שנאמר בו", first: "והדיבור מ־30 הדקות הראשונות", gaps: "ורוב מה שנאמר בו (חלק מהקול לא נקרא)", failed: "אבל את הקול לא הצלחתי לקרוא", none: "לא נמצא בו קול שאפשר לקרוא" } as Record<VideoSound, string>,
    tooMuch: "יותר מדי תוכן בהודעה אחת. שלחו חלק מהקבצים בהודעה נפרדת",
    zipDone: (n: number, skipped: number) =>
      `מה־ZIP נפתחו ${n} קבצי קוד וטקסט${skipped ? ` (${skipped} דולגו: תמונות, ספריות או קבצים גדולים)` : ""}`,
    zipEmpty: (name: string) => `${name}: אין ב־ZIP קבצי קוד או טקסט לקרוא`,
    zipBroken: (name: string) => `${name}: קובץ ה־ZIP פגום או מוגן בסיסמה`,
    videoFailed: (name: string) => `${name}: הדפדפן לא הצליח לפתוח את הסרטון. נסו MP4 או WebM`,
    tooBig: (name: string, limit: string) => `${name}: גדול מדי (עד ${limit})`,
    pdfTooBig: (name: string) => `${name}: קובץ PDF יכול להיות עד 4MB כרגע`,
    trimmed: (name: string) => `${name}: הקובץ ארוך, נשלח החלק הראשון שלו`,
    limits: "תמונות בכל גודל · סרטון עד 500MB (נקרא כולו, כולל דיבור) · ZIP עד 60MB · PDF וקבצים אחרים עד 4MB",
  },
  en: {
    reading: (name: string) => `Preparing ${name}…`,
    videoDone: (len: string, n: number) => `Read the whole video (${len}): ${n} moments along all of it`,
    videoSound: { full: "and everything said in it", first: "and the speech of its first 30 minutes", gaps: "and most of what is said in it (some sound couldn't be read)", failed: "but its sound couldn't be read", none: "no readable sound was found in it" } as Record<VideoSound, string>,
    tooMuch: "Too much in one message. Send some of the files separately",
    zipDone: (n: number, skipped: number) =>
      `Unpacked ${n} code and text files from the ZIP${skipped ? ` (${skipped} skipped: pictures, dependencies or large files)` : ""}`,
    zipEmpty: (name: string) => `${name}: the ZIP has no code or text files to read`,
    zipBroken: (name: string) => `${name}: the ZIP is damaged or password-protected`,
    videoFailed: (name: string) => `${name}: this browser couldn't open the video. Try MP4 or WebM`,
    tooBig: (name: string, limit: string) => `${name}: too large (up to ${limit})`,
    pdfTooBig: (name: string) => `${name}: PDFs can be up to 4MB for now`,
    trimmed: (name: string) => `${name}: long file, its beginning is sent`,
    limits: "Images of any size · Video up to 500MB (read from start to end, speech included) · ZIP up to 60MB · PDF and other files up to 4MB",
  },
  ar: {
    reading: (name: string) => `جارٍ تجهيز ${name}…`,
    videoDone: (len: string, n: number) => `تمت قراءة الفيديو كاملًا (${len}): ${n} لحظة على امتداده`,
    videoSound: { full: "مع كل ما قيل فيه", first: "مع الكلام في أول 30 دقيقة", gaps: "مع معظم ما قيل فيه (تعذّرت قراءة بعض الصوت)", failed: "لكن تعذّرت قراءة صوته", none: "لم يُعثر فيه على صوت يمكن قراءته" } as Record<VideoSound, string>,
    tooMuch: "المحتوى كثير على رسالة واحدة. أرسل بعض الملفات على حدة",
    zipDone: (n: number, skipped: number) =>
      `تم فك ${n} ملفات برمجية ونصية من ZIP${skipped ? ` (تم تخطي ${skipped}: صور أو مكتبات أو ملفات كبيرة)` : ""}`,
    zipEmpty: (name: string) => `${name}: لا يحتوي ملف ZIP على ملفات برمجية أو نصية`,
    zipBroken: (name: string) => `${name}: ملف ZIP تالف أو محمي بكلمة مرور`,
    videoFailed: (name: string) => `${name}: تعذّر على المتصفح فتح الفيديو. جرّب MP4 أو WebM`,
    tooBig: (name: string, limit: string) => `${name}: كبير جدًا (حتى ${limit})`,
    pdfTooBig: (name: string) => `${name}: يمكن أن يصل ملف PDF إلى 4MB حاليًا`,
    trimmed: (name: string) => `${name}: الملف طويل، أُرسل جزؤه الأول`,
    limits: "صور بأي حجم · فيديو حتى 500MB (يُقرأ كاملًا مع الكلام) · ZIP حتى 60MB · PDF وملفات أخرى حتى 4MB",
  },
  ru: {
    reading: (name: string) => `Готовим ${name}…`,
    videoDone: (len: string, n: number) => `Видео прочитано целиком (${len}): ${n} моментов по всей длине`,
    videoSound: { full: "и всё, что в нём сказано", first: "и речь из первых 30 минут", gaps: "и почти всё сказанное (часть звука не прочитана)", failed: "но звук прочитать не удалось", none: "звука, который можно прочитать, в нём нет" } as Record<VideoSound, string>,
    tooMuch: "Слишком много для одного сообщения. Отправьте часть файлов отдельно",
    zipDone: (n: number, skipped: number) =>
      `Из ZIP распаковано файлов с кодом и текстом: ${n}${skipped ? ` (пропущено ${skipped}: картинки, зависимости или большие файлы)` : ""}`,
    zipEmpty: (name: string) => `${name}: в ZIP нет файлов с кодом или текстом`,
    zipBroken: (name: string) => `${name}: ZIP повреждён или защищён паролем`,
    videoFailed: (name: string) => `${name}: браузер не смог открыть видео. Попробуйте MP4 или WebM`,
    tooBig: (name: string, limit: string) => `${name}: слишком большой (до ${limit})`,
    pdfTooBig: (name: string) => `${name}: PDF пока может быть до 4 МБ`,
    trimmed: (name: string) => `${name}: длинный файл, отправлено его начало`,
    limits: "Картинки любого размера · Видео до 500 МБ (читается целиком, с речью) · ZIP до 60 МБ · PDF и другие файлы до 4 МБ",
  },
  es: {
    reading: (name: string) => `Preparando ${name}…`,
    videoDone: (len: string, n: number) => `Video leído completo (${len}): ${n} momentos de principio a fin`,
    videoSound: { full: "y todo lo que se dice", first: "y el habla de los primeros 30 minutos", gaps: "y casi todo lo que se dice (parte del audio no se pudo leer)", failed: "pero no se pudo leer el audio", none: "no se encontró audio legible" } as Record<VideoSound, string>,
    tooMuch: "Demasiado para un solo mensaje. Envía algunos archivos por separado",
    zipDone: (n: number, skipped: number) =>
      `Se descomprimieron ${n} archivos de código y texto del ZIP${skipped ? ` (${skipped} omitidos: imágenes, dependencias o archivos grandes)` : ""}`,
    zipEmpty: (name: string) => `${name}: el ZIP no tiene archivos de código o texto`,
    zipBroken: (name: string) => `${name}: el ZIP está dañado o protegido con contraseña`,
    videoFailed: (name: string) => `${name}: el navegador no pudo abrir el video. Prueba MP4 o WebM`,
    tooBig: (name: string, limit: string) => `${name}: demasiado grande (hasta ${limit})`,
    pdfTooBig: (name: string) => `${name}: por ahora los PDF pueden ser de hasta 4MB`,
    trimmed: (name: string) => `${name}: archivo largo, se envía su comienzo`,
    limits: "Imágenes de cualquier tamaño · Video hasta 500MB (se lee completo, con el habla) · ZIP hasta 60MB · PDF y otros archivos hasta 4MB",
  },
});
