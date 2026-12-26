// Reporting content: the reasons, the limits, and the words of the report window.
import { localized } from "@/lib/langs";

export const REPORT_REASONS = ["inappropriate", "copyright", "scam", "broken"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_TARGETS = ["publish", "share", "arcade", "marketplace"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_DETAILS_MAX = 1000;
export const REPORT_TARGET_MAX = 200;

/** What happened to a report: saved, or the reports table isn't set up yet, or it failed. */
export type ReportOutcome = "saved" | "unavailable" | "limited" | "failed";

/** The details as they are saved: trimmed, capped, and empty as null. */
export function cleanDetails(details: string | null | undefined): string | null {
  const t = (details ?? "").trim().slice(0, REPORT_DETAILS_MAX);
  return t ? t : null;
}

/** Whether a database error means the table (or column) isn't there yet: a setup gap, not a failure. */
export function isMissingTable(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "42P01" || err.code === "PGRST205" || err.code === "PGRST204" || err.code === "42703") return true;
  return /does not exist|could not find the table|schema cache/i.test(err.message ?? "");
}

export type ReportCopy = {
  title: string;
  intro: string;
  reasons: Record<ReportReason, string>;
  details: string;
  detailsHint: string;
  send: string;
  sending: string;
  cancel: string;
  close: string;
  saved: string;
  failed: string;
  limited: string;
  unavailable: string;
  emailUs: string;
  pick: string;
};

export const REPORT_COPY = localized<ReportCopy>({
  en: {
    title: "Report",
    intro: "Tell us what's wrong. Reports are private and reviewed by the Cravio team.",
    reasons: {
      inappropriate: "Inappropriate or unsafe",
      copyright: "Copyright or stolen work",
      scam: "Scam, phishing or spam",
      broken: "Broken or malicious",
    },
    details: "Details (optional)",
    detailsHint: "Anything that helps us understand the problem",
    send: "Send report",
    sending: "Sending…",
    cancel: "Cancel",
    close: "Close",
    saved: "Thanks. Your report was sent and we'll review it.",
    failed: "We couldn't send your report. Please try again, or email support.",
    limited: "You've sent several reports in a short time. Please wait a moment and try again.",
    unavailable: "Reporting isn't available here yet. Please email support and include the link, and we'll look into it.",
    emailUs: "Email support",
    pick: "Choose a reason",
  },
  he: {
    title: "דיווח",
    intro: "ספרו לנו מה הבעיה. הדיווחים פרטיים ונבדקים על ידי צוות Cravio.",
    reasons: {
      inappropriate: "תוכן לא הולם או לא בטוח",
      copyright: "הפרת זכויות יוצרים או עבודה גנובה",
      scam: "הונאה, פישינג או ספאם",
      broken: "שבור או זדוני",
    },
    details: "פרטים (לא חובה)",
    detailsHint: "כל מה שיעזור לנו להבין את הבעיה",
    send: "שליחת הדיווח",
    sending: "שולחים…",
    cancel: "ביטול",
    close: "סגירה",
    saved: "תודה. הדיווח נשלח ונבדוק אותו.",
    failed: "לא הצלחנו לשלוח את הדיווח. נסו שוב או כתבו לתמיכה.",
    limited: "שלחתם כמה דיווחים בזמן קצר. חכו רגע ונסו שוב.",
    unavailable: "הדיווח עדיין לא זמין כאן. כתבו לתמיכה וצרפו את הקישור, ונבדוק את זה.",
    emailUs: "כתיבה לתמיכה",
    pick: "בחרו סיבה",
  },
  ar: {
    title: "إبلاغ",
    intro: "أخبرنا بالمشكلة. البلاغات خاصة ويراجعها فريق Cravio.",
    reasons: {
      inappropriate: "محتوى غير لائق أو غير آمن",
      copyright: "انتهاك حقوق النشر أو عمل مسروق",
      scam: "احتيال أو تصيّد أو رسائل مزعجة",
      broken: "معطّل أو ضار",
    },
    details: "تفاصيل (اختياري)",
    detailsHint: "أي شيء يساعدنا على فهم المشكلة",
    send: "إرسال البلاغ",
    sending: "جارٍ الإرسال…",
    cancel: "إلغاء",
    close: "إغلاق",
    saved: "شكرًا. أُرسل بلاغك وسنراجعه.",
    failed: "تعذّر إرسال البلاغ. حاول مجددًا أو راسل الدعم.",
    limited: "أرسلت عدة بلاغات في وقت قصير. انتظر قليلًا ثم حاول مجددًا.",
    unavailable: "الإبلاغ غير متاح هنا بعد. راسل الدعم وأرفق الرابط وسنتحقق من الأمر.",
    emailUs: "مراسلة الدعم",
    pick: "اختر سببًا",
  },
  ru: {
    title: "Пожаловаться",
    intro: "Расскажите, что не так. Жалобы конфиденциальны, их проверяет команда Cravio.",
    reasons: {
      inappropriate: "Неприемлемый или опасный контент",
      copyright: "Нарушение авторских прав или чужая работа",
      scam: "Мошенничество, фишинг или спам",
      broken: "Не работает или вредоносно",
    },
    details: "Подробности (необязательно)",
    detailsHint: "Всё, что поможет нам понять проблему",
    send: "Отправить жалобу",
    sending: "Отправляем…",
    cancel: "Отмена",
    close: "Закрыть",
    saved: "Спасибо. Жалоба отправлена, мы её рассмотрим.",
    failed: "Не удалось отправить жалобу. Попробуйте ещё раз или напишите в поддержку.",
    limited: "Вы отправили несколько жалоб за короткое время. Подождите немного и попробуйте снова.",
    unavailable: "Жалобы здесь пока недоступны. Напишите в поддержку и приложите ссылку — мы разберёмся.",
    emailUs: "Написать в поддержку",
    pick: "Выберите причину",
  },
  es: {
    title: "Denunciar",
    intro: "Cuéntanos qué pasa. Las denuncias son privadas y las revisa el equipo de Cravio.",
    reasons: {
      inappropriate: "Inapropiado o peligroso",
      copyright: "Derechos de autor o trabajo robado",
      scam: "Estafa, phishing o spam",
      broken: "Roto o malicioso",
    },
    details: "Detalles (opcional)",
    detailsHint: "Cualquier cosa que nos ayude a entender el problema",
    send: "Enviar denuncia",
    sending: "Enviando…",
    cancel: "Cancelar",
    close: "Cerrar",
    saved: "Gracias. Tu denuncia se envió y la revisaremos.",
    failed: "No pudimos enviar tu denuncia. Inténtalo de nuevo o escribe a soporte.",
    limited: "Enviaste varias denuncias en poco tiempo. Espera un momento e inténtalo de nuevo.",
    unavailable: "Las denuncias aún no están disponibles aquí. Escribe a soporte con el enlace y lo revisaremos.",
    emailUs: "Escribir a soporte",
    pick: "Elige un motivo",
  },
});

/** A pre-filled support email for when the report can't be saved here. */
export function reportMailto(email: string, target: ReportTarget, targetId: string, reason: ReportReason | null, url: string): string {
  const subject = `Report: ${target} ${targetId}`.slice(0, 120);
  const body = `Reason: ${reason ?? "-"}\nLink: ${url}\n\n`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
