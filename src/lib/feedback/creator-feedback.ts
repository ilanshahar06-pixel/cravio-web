// "Send feedback to creator": pure rules (kinds, text cleaning, length, abuse, rate limit) and copy.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const FEEDBACK_KINDS = ["idea", "bug", "praise"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const isFeedbackKind = (v: unknown): v is FeedbackKind => typeof v === "string" && (FEEDBACK_KINDS as readonly string[]).includes(v);

export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 500;
export const FEEDBACK_PER_HOUR = 5;

/** Plain text only: tags and entities removed, no control/direction characters, tidy whitespace. */
export function stripHtml(v: string): string {
  return v
    .normalize("NFKC")
    .replace(/<(script|style)[\s\S]*?(<\/\1\s*>|$)/gi, " ")
    .replace(/<!--[\s\S]*?(-->|$)/g, " ")
    .replace(/<\/?[a-z!][^>]*>/gi, " ")
    .replace(/&(?:#\d+|#x[0-9a-f]+|[a-z]+);/gi, " ")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .trim();
}

// Obvious abuse in the five core languages (folded to lower case). Deliberately short: this is a
// first filter; creators can still report anything that gets through.
const ABUSE = [
  /\b(kill|hang|shoot)\s+your\s*self\b/,
  /\bkys\b/,
  /\b(go\s+)?die\s+(in\s+a\s+fire|already)\b/,
  /\bf+u+c+k+\s*(you|u|off)\b/,
  /\b(retard|faggot|n[i1]gg(er|a))s?\b/,
  /\bcunt\b/,
  /תמות|תתאבד|בן\s*זונה|זונה|מפגר|שרמוטה/,
  /انتحر|اقتل\s*نفسك|كس\s*امك|شرموط/,
  /убей\s*себя|сдохни|сука|пидор|хуесос/,
  /\b(mátate|matate|suicídate|suicidate|hijo\s+de\s+puta|puta|maric[oó]n)\b/,
];
// One match per whole link, so "https://example.com/x" counts once.
const LINK = /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|io|ly|gg)\b\S*)/i;

export type FeedbackProblem = "short" | "long" | "abuse" | "links" | "repeat" | null;

/** Checks a message after cleaning. Links are limited (spam); one repeated character is refused. */
export function feedbackProblem(raw: string): FeedbackProblem {
  const text = stripHtml(raw);
  if (text.replace(/\s/g, "").length < FEEDBACK_MIN) return "short";
  if (text.length > FEEDBACK_MAX) return "long";
  const folded = text.toLowerCase();
  if (ABUSE.some((r) => r.test(folded))) return "abuse";
  if ((folded.match(new RegExp(LINK.source, "gi")) ?? []).length > 1) return "links";
  if (/(.)\1{14,}/u.test(text.replace(/\s/g, ""))) return "repeat";
  return null;
}

/** At most FEEDBACK_PER_HOUR messages per sender per creation in the last hour. */
export function feedbackRateLimited(recent: readonly string[], now: Date = new Date()): boolean {
  const since = now.getTime() - 60 * 60_000;
  return recent.filter((t) => Date.parse(t) > since).length >= FEEDBACK_PER_HOUR;
}

/** Senders can't send feedback to themselves. */
export const canSendFeedback = (senderId: string | null | undefined, creatorId: string): boolean => !!senderId && senderId !== creatorId;

/** Only the creator reads their feedback (moderators and admins read it through the server). */
export const canReadFeedback = (viewerId: string | null | undefined, creatorId: string, isModerator = false): boolean => isModerator || (!!viewerId && viewerId === creatorId);

export type FeedbackItem = { id: string; kind: FeedbackKind; message: string; isRead: boolean; createdAt: string; project: { name: string; slug: string | null } };
export type InboxResult = { ready: false } | { ready: true; items: FeedbackItem[]; unread: number };

/** The details text a moderator sees for a reported message (no sender identity). */
export function feedbackReportDetails(kind: FeedbackKind, message: string): string {
  return `[creator feedback · ${kind}] ${stripHtml(message)}`.slice(0, 1000);
}

// ---------- Copy ----------

export type FeedbackCopy = {
  button: string;
  title: string;
  intro: string;
  kinds: Record<FeedbackKind, string>;
  message: string;
  placeholder: string;
  counter: string;
  send: string;
  sent: string;
  signIn: string;
  inboxTitle: string;
  inboxEmpty: string;
  markRead: string;
  report: string;
  confirmReport: string;
  reported: string;
  comingSoon: string;
  close: string;
  on: string;
  errors: { short: string; long: string; abuse: string; links: string; repeat: string; rate: string; self: string; notFound: string; failed: string };
};

export const FEEDBACK_COPY: Record<Lang, FeedbackCopy> = localized<FeedbackCopy>({
  en: {
    button: "Send feedback to creator",
    title: "Send feedback to the creator",
    intro: "Only the creator sees this. Be kind and specific.",
    kinds: { idea: "Idea", bug: "Bug", praise: "Praise" },
    message: "Your message",
    placeholder: "What would make it better? What did you love?",
    counter: "{n}/{max}",
    send: "Send",
    sent: "Sent! Thanks for helping the creator.",
    signIn: "Sign in to send feedback.",
    inboxTitle: "Feedback on your creations",
    inboxEmpty: "No feedback yet.",
    markRead: "Mark as read",
    report: "Report abuse",
    confirmReport: "Report this message to Cravio's moderators? It will be hidden from your inbox.",
    reported: "Reported. Thank you.",
    comingSoon: "Feedback is coming soon.",
    close: "Close",
    on: "on {name}",
    errors: {
      short: "Please write at least 5 characters.",
      long: "Please keep it under 500 characters.",
      abuse: "This message can't be sent. Please keep it respectful.",
      links: "Please include at most one link.",
      repeat: "Please write a real message.",
      rate: "You've sent a lot of feedback on this creation. Try again in an hour.",
      self: "This is your own creation.",
      notFound: "This creation isn't available.",
      failed: "Couldn't send. Please try again.",
    },
  },
  he: {
    button: "שלח משוב ליוצר",
    title: "שליחת משוב ליוצר",
    intro: "רק היוצר רואה את זה. כתבו בנעימות ובפירוט.",
    kinds: { idea: "רעיון", bug: "באג", praise: "מחמאה" },
    message: "ההודעה שלכם",
    placeholder: "מה ישפר את היצירה? מה אהבתם?",
    counter: "{n}/{max}",
    send: "שליחה",
    sent: "נשלח! תודה שעזרתם ליוצר.",
    signIn: "התחברו כדי לשלוח משוב.",
    inboxTitle: "משוב על היצירות שלכם",
    inboxEmpty: "עוד אין משוב.",
    markRead: "סימון כנקרא",
    report: "דיווח על פגיעה",
    confirmReport: "לדווח על ההודעה למודרטורים של קרביו? היא תוסתר מתיבת המשוב שלכם.",
    reported: "דווח. תודה.",
    comingSoon: "משוב ליוצרים יגיע בקרוב.",
    close: "סגירה",
    on: "על {name}",
    errors: {
      short: "כתבו לפחות 5 תווים.",
      long: "עד 500 תווים, בבקשה.",
      abuse: "אי אפשר לשלוח את ההודעה הזו. שמרו על כבוד.",
      links: "אפשר לצרף קישור אחד לכל היותר.",
      repeat: "כתבו הודעה אמיתית, בבקשה.",
      rate: "שלחתם הרבה משוב על היצירה הזו. נסו שוב בעוד שעה.",
      self: "זו היצירה שלכם.",
      notFound: "היצירה הזו לא זמינה.",
      failed: "השליחה נכשלה. נסו שוב.",
    },
  },
  ar: {
    button: "أرسل ملاحظة للمبدع",
    title: "إرسال ملاحظة إلى المبدع",
    intro: "لا يراها إلا المبدع. كن لطيفًا ومحددًا.",
    kinds: { idea: "فكرة", bug: "خلل", praise: "إشادة" },
    message: "رسالتك",
    placeholder: "ما الذي يجعلها أفضل؟ ما الذي أعجبك؟",
    counter: "{n}/{max}",
    send: "إرسال",
    sent: "تم الإرسال! شكرًا لمساعدتك المبدع.",
    signIn: "سجّل الدخول لإرسال ملاحظة.",
    inboxTitle: "ملاحظات على إبداعاتك",
    inboxEmpty: "لا ملاحظات بعد.",
    markRead: "تعليم كمقروء",
    report: "الإبلاغ عن إساءة",
    confirmReport: "الإبلاغ عن هذه الرسالة لمشرفي Cravio؟ ستُخفى من صندوقك.",
    reported: "تم الإبلاغ. شكرًا.",
    comingSoon: "الملاحظات للمبدعين قادمة قريبًا.",
    close: "إغلاق",
    on: "على {name}",
    errors: {
      short: "اكتب 5 أحرف على الأقل.",
      long: "يرجى ألا تتجاوز 500 حرف.",
      abuse: "لا يمكن إرسال هذه الرسالة. يرجى الالتزام بالاحترام.",
      links: "رابط واحد على الأكثر من فضلك.",
      repeat: "يرجى كتابة رسالة حقيقية.",
      rate: "أرسلت ملاحظات كثيرة على هذا الإبداع. حاول بعد ساعة.",
      self: "هذا إبداعك أنت.",
      notFound: "هذا الإبداع غير متاح.",
      failed: "تعذّر الإرسال. حاول مجددًا.",
    },
  },
  ru: {
    button: "Отзыв автору",
    title: "Отправить отзыв автору",
    intro: "Его увидит только автор. Пишите доброжелательно и по делу.",
    kinds: { idea: "Идея", bug: "Ошибка", praise: "Похвала" },
    message: "Ваше сообщение",
    placeholder: "Что можно улучшить? Что понравилось?",
    counter: "{n}/{max}",
    send: "Отправить",
    sent: "Отправлено! Спасибо, что помогаете автору.",
    signIn: "Войдите, чтобы отправить отзыв.",
    inboxTitle: "Отзывы о ваших работах",
    inboxEmpty: "Отзывов пока нет.",
    markRead: "Прочитано",
    report: "Пожаловаться",
    confirmReport: "Отправить это сообщение модераторам Cravio? Оно будет скрыто из ваших отзывов.",
    reported: "Жалоба отправлена. Спасибо.",
    comingSoon: "Отзывы авторам скоро появятся.",
    close: "Закрыть",
    on: "о «{name}»",
    errors: {
      short: "Напишите хотя бы 5 символов.",
      long: "Не больше 500 символов.",
      abuse: "Это сообщение нельзя отправить. Пожалуйста, будьте вежливы.",
      links: "Не больше одной ссылки.",
      repeat: "Напишите настоящее сообщение.",
      rate: "Вы отправили много отзывов об этой работе. Попробуйте через час.",
      self: "Это ваша собственная работа.",
      notFound: "Эта работа недоступна.",
      failed: "Не удалось отправить. Попробуйте ещё раз.",
    },
  },
  es: {
    button: "Enviar comentario al creador",
    title: "Enviar un comentario al creador",
    intro: "Solo lo verá el creador. Sé amable y concreto.",
    kinds: { idea: "Idea", bug: "Error", praise: "Elogio" },
    message: "Tu mensaje",
    placeholder: "¿Qué lo mejoraría? ¿Qué te encantó?",
    counter: "{n}/{max}",
    send: "Enviar",
    sent: "¡Enviado! Gracias por ayudar al creador.",
    signIn: "Inicia sesión para enviar comentarios.",
    inboxTitle: "Comentarios sobre tus creaciones",
    inboxEmpty: "Aún no hay comentarios.",
    markRead: "Marcar como leído",
    report: "Denunciar abuso",
    confirmReport: "¿Denunciar este mensaje a los moderadores de Cravio? Se ocultará de tu bandeja.",
    reported: "Denunciado. Gracias.",
    comingSoon: "Los comentarios a creadores llegarán pronto.",
    close: "Cerrar",
    on: "sobre {name}",
    errors: {
      short: "Escribe al menos 5 caracteres.",
      long: "Máximo 500 caracteres, por favor.",
      abuse: "Este mensaje no se puede enviar. Mantén el respeto, por favor.",
      links: "Como máximo un enlace, por favor.",
      repeat: "Escribe un mensaje real, por favor.",
      rate: "Has enviado muchos comentarios sobre esta creación. Inténtalo en una hora.",
      self: "Es tu propia creación.",
      notFound: "Esta creación no está disponible.",
      failed: "No se pudo enviar. Inténtalo de nuevo.",
    },
  },
});

export const feedbackCopy = (lang: Lang): FeedbackCopy => FEEDBACK_COPY[lang] ?? FEEDBACK_COPY.en;
