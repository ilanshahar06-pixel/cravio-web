// Large PDFs (over what fits inside a message) go to the private "chat-uploads" bucket, and the
// message carries only their path. This is the shared, pure part: limits, paths, checks and texts.
//
// A file lives at <user id>/<random id>.pdf. The database lets a person touch only their own
// folder, and the server checks the path again before it makes a short-lived link for the AI.
// Before the bucket exists everything still works, with the smaller limit and a clear message.
import { localized, type Lang } from "@/lib/langs";

export const CHAT_UPLOADS_BUCKET = "chat-uploads";
/** The bucket's own limit for one file (see 20270101120000_chat_uploads_bucket.sql). */
export const MAX_UPLOAD_PDF_BYTES = 50 * 1024 * 1024;
/** Uploads are temporary: after a day the next upload clears them. */
export const UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
/** How long the AI's link to a file works. */
export const UPLOAD_LINK_SECONDS = 30 * 60;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH = new RegExp(`^(${UUID})/${UUID}\\.pdf$`);

export const uploadPath = (userId: string, id: string = crypto.randomUUID()) => `${userId}/${id}.pdf`;

/** Has the exact shape of an upload path (whoever it belongs to). */
export const isUploadPath = (path: unknown): path is string => typeof path === "string" && path.length < 100 && PATH.test(path);

/** An upload path inside this person's own folder; anything else (other folders, "..", links) is refused. */
export const isOwnUploadPath = (path: unknown, userId: string): path is string =>
  isUploadPath(path) && !!userId && PATH.exec(path)![1] === userId;

/** Whether the file really starts like a PDF (the marker may come a little after the start). */
export const looksLikePdf = (head: Uint8Array): boolean =>
  new TextDecoder("latin1").decode(head.subarray(0, 1024)).includes("%PDF-");

/** The person's files that are older than a day, as paths to delete. */
export function staleUploads(userId: string, files: ReadonlyArray<{ name: string; created_at?: string | null }>, now = Date.now()): string[] {
  return files
    .filter((f) => f.created_at && now - Date.parse(f.created_at) > UPLOAD_TTL_MS)
    .map((f) => `${userId}/${f.name}`)
    .filter((p) => isOwnUploadPath(p, userId));
}

/** Why a PDF couldn't be uploaded. "not_ready": the bucket isn't there yet (or refuses this size). */
export type UploadProblem = "too_big" | "not_pdf" | "sign_in" | "not_ready" | "failed";

/** What a storage error means for the person (its own text is never shown). */
export function uploadProblem(error: { message?: string; statusCode?: string | number; status?: string | number } | null | undefined): UploadProblem {
  const text = `${error?.statusCode ?? error?.status ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (/bucket|row-level security|exceeded the maximum|too large|\b413\b|\b403\b/.test(text)) return "not_ready";
  if (/jwt|unauthori[sz]ed|\b401\b/.test(text)) return "sign_in";
  return "failed";
}

// ---------- Errors after sending (the server tags them, the page shows them in the person's language) ----------

/** "gone": the file was deleted or never arrived. "unread": the AI couldn't open it. */
export type UploadErrorCode = "gone" | "unread";

export const uploadErrorMessage = (code: UploadErrorCode): string =>
  `[cravio-upload:${code}] ${code === "gone" ? "The PDF is no longer available." : "The PDF could not be read."}`;

export function readUploadError(message: string | null | undefined): UploadErrorCode | null {
  const m = (message ?? "").match(/\[cravio-upload:(gone|unread)\]/);
  return m ? (m[1] as UploadErrorCode) : null;
}

export const UPLOAD_COPY = localized({
  he: {
    not_ready: (name: string, mb: number) => `${name}: קובץ PDF יכול להיות עד ${mb}MB בינתיים. קבצים גדולים יותר ייפתחו בקרוב`,
    sign_in: (name: string, mb: number) => `${name}: כדי לשלוח PDF מעל ${mb}MB צריך להתחבר`,
    too_big: (name: string) => `${name}: גדול מדי. קובץ PDF יכול להיות עד 50MB`,
    not_pdf: (name: string) => `${name}: הקובץ פגום או שאינו PDF`,
    failed: (name: string) => `${name}: ההעלאה לא הצליחה. בדקו את החיבור ונסו שוב`,
    gone: "קובץ ה־PDF כבר לא זמין. צרפו אותו שוב ונסו שוב.",
    unread: "לא הצלחתי לקרוא את קובץ ה־PDF. אולי הוא מוגן בסיסמה או ארוך מדי. נסו קובץ קטן יותר.",
  },
  en: {
    not_ready: (name: string, mb: number) => `${name}: PDFs can be up to ${mb}MB for now. Larger ones are coming soon`,
    sign_in: (name: string, mb: number) => `${name}: sign in to send a PDF over ${mb}MB`,
    too_big: (name: string) => `${name}: too large. A PDF can be up to 50MB`,
    not_pdf: (name: string) => `${name}: the file is damaged or isn't a PDF`,
    failed: (name: string) => `${name}: the upload didn't work. Check your connection and try again`,
    gone: "The PDF is no longer available. Attach it again and retry.",
    unread: "I couldn't read the PDF. It may be password-protected or too long. Try a smaller file.",
  },
  ar: {
    not_ready: (name: string, mb: number) => `${name}: يمكن أن يصل ملف PDF إلى ${mb}MB حاليًا. الملفات الأكبر قريبًا`,
    sign_in: (name: string, mb: number) => `${name}: سجّل الدخول لإرسال ملف PDF أكبر من ${mb}MB`,
    too_big: (name: string) => `${name}: كبير جدًا. يمكن أن يصل ملف PDF إلى 50MB`,
    not_pdf: (name: string) => `${name}: الملف تالف أو ليس PDF`,
    failed: (name: string) => `${name}: لم ينجح الرفع. تحقق من الاتصال وحاول مجددًا`,
    gone: "لم يعد ملف PDF متاحًا. أرفقه مرة أخرى وأعد المحاولة.",
    unread: "تعذّرت قراءة ملف PDF. قد يكون محميًا بكلمة مرور أو طويلًا جدًا. جرّب ملفًا أصغر.",
  },
  ru: {
    not_ready: (name: string, mb: number) => `${name}: PDF пока может быть до ${mb} МБ. Файлы побольше скоро появятся`,
    sign_in: (name: string, mb: number) => `${name}: войдите, чтобы отправить PDF больше ${mb} МБ`,
    too_big: (name: string) => `${name}: слишком большой. PDF может быть до 50 МБ`,
    not_pdf: (name: string) => `${name}: файл повреждён или это не PDF`,
    failed: (name: string) => `${name}: загрузка не удалась. Проверьте соединение и попробуйте снова`,
    gone: "PDF больше недоступен. Прикрепите его снова и повторите.",
    unread: "Не удалось прочитать PDF. Возможно, он защищён паролем или слишком длинный. Попробуйте файл поменьше.",
  },
  es: {
    not_ready: (name: string, mb: number) => `${name}: por ahora los PDF pueden ser de hasta ${mb}MB. Pronto podrás enviar más grandes`,
    sign_in: (name: string, mb: number) => `${name}: inicia sesión para enviar un PDF de más de ${mb}MB`,
    too_big: (name: string) => `${name}: demasiado grande. Un PDF puede ser de hasta 50MB`,
    not_pdf: (name: string) => `${name}: el archivo está dañado o no es un PDF`,
    failed: (name: string) => `${name}: no se pudo subir. Revisa tu conexión e inténtalo de nuevo`,
    gone: "El PDF ya no está disponible. Adjúntalo de nuevo y reinténtalo.",
    unread: "No pude leer el PDF. Puede estar protegido con contraseña o ser demasiado largo. Prueba con uno más pequeño.",
  },
});

/** The sentence for an upload problem. `inlineMb` is what this box can send without the bucket. */
export const uploadProblemText = (lang: Lang, problem: UploadProblem, name: string, inlineMb: number): string =>
  UPLOAD_COPY[lang][problem](name, inlineMb);

/** The sentence for an error the server tagged, or null for any other error. */
export function uploadErrorText(message: string | null | undefined, lang: Lang): string | null {
  const code = readUploadError(message);
  return code ? UPLOAD_COPY[lang][code] : null;
}
