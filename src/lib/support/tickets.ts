// Support tickets: validation and status rules shared by the /support page and the server
// (which enforces them), plus the page's copy in the five core languages.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const TICKET_CATEGORIES = ["bug", "billing", "account", "content_report", "other"] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export const TICKET_STATUSES = ["open", "waiting_user", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const SUBJECT_MIN = 3;
export const SUBJECT_MAX = 120;
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 2000;
export const REPLY_MAX = 2000;
export const CREATION_REF_MAX = 300;
export const EMAIL_MAX = 254;

export const isTicketCategory = (v: unknown): v is TicketCategory => typeof v === "string" && (TICKET_CATEGORIES as readonly string[]).includes(v);
export const isTicketStatus = (v: unknown): v is TicketStatus => typeof v === "string" && (TICKET_STATUSES as readonly string[]).includes(v);
export const isTicketCode = (v: unknown): v is string => typeof v === "string" && /^CRV-\d{3,9}$/.test(v);

/** Text without control characters (line breaks kept, at most one blank line), spaces collapsed. */
export function cleanText(raw: unknown, multiline = true): string {
  if (typeof raw !== "string") return "";
  let s = raw.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "");
  s = multiline ? s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim();
}

export function isEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= EMAIL_MAX && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
}

/**
 * The optional "which creation" field: a Cravio link (/p/slug, /s/id, /build/id), a project id or
 * a short slug. Anything else (other sites, scripts) is refused, so staff never open a stranger's link.
 */
export function cleanCreationRef(raw: unknown): string | null | "invalid" {
  const s = cleanText(raw, false);
  if (!s) return null;
  if (s.length > CREATION_REF_MAX) return "invalid";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return s.toLowerCase();
  if (/^[a-z0-9][a-z0-9-]{1,79}$/i.test(s)) return s;
  try {
    const u = new URL(s);
    const path = u.pathname.replace(/\/+$/, "");
    if (!/^https?:$/.test(u.protocol)) return "invalid";
    if (!/^\/(p|s|build|creator|collab)\/[A-Za-z0-9_-]{1,120}$/.test(path)) return "invalid";
    return path;
  } catch {
    return /^\/(p|s|build|creator|collab)\/[A-Za-z0-9_-]{1,120}$/.test(s) ? s : "invalid";
  }
}

export type TicketInput = { category: unknown; subject: unknown; message: unknown; creationRef?: unknown; email: unknown };
export type TicketProblem = "category" | "subject" | "message" | "creationRef" | "email";
export type CleanTicket = { category: TicketCategory; subject: string; message: string; creationRef: string | null; email: string };

/** Every problem at once (the form marks each field), or the cleaned ticket. */
export function validateTicket(input: TicketInput): { ok: true; value: CleanTicket } | { ok: false; problems: TicketProblem[] } {
  const problems: TicketProblem[] = [];
  const subject = cleanText(input.subject, false);
  const message = cleanText(input.message);
  const email = cleanText(input.email, false).toLowerCase();
  const ref = cleanCreationRef(input.creationRef);
  if (!isTicketCategory(input.category)) problems.push("category");
  if (subject.length < SUBJECT_MIN || subject.length > SUBJECT_MAX) problems.push("subject");
  if (message.length < MESSAGE_MIN || message.length > MESSAGE_MAX) problems.push("message");
  if (ref === "invalid") problems.push("creationRef");
  if (!isEmail(email)) problems.push("email");
  if (problems.length) return { ok: false, problems };
  return { ok: true, value: { category: input.category as TicketCategory, subject, message, creationRef: ref as string | null, email } };
}

/** A reply in the thread: 1–2000 characters after cleaning, or null. */
export function cleanReply(raw: unknown): string | null {
  const s = cleanText(raw);
  return s && s.length <= REPLY_MAX ? s : null;
}

/**
 * What a reply does to the status. A person replying reopens a ticket waiting on them or marked
 * resolved; a closed ticket takes no more replies from them. Staff replies wait on the person
 * unless staff pick a status themselves.
 */
export function statusAfterReply(sender: "user" | "staff", current: TicketStatus, chosen?: TicketStatus | null): TicketStatus | "closed_for_user" {
  if (sender === "user") return current === "closed" ? "closed_for_user" : "open";
  return chosen ?? (current === "closed" ? "closed" : "waiting_user");
}

/** Server error codes the page can explain (never raw database text). */
export type SupportError = "notReady" | "invalid" | "limited" | "closed" | "notFound" | "signIn" | "failed";
export function supportErrorCode(message: string | null | undefined): SupportError {
  const m = (message ?? "").trim();
  return (["notReady", "invalid", "limited", "closed", "notFound", "signIn", "failed"] as const).find((c) => c === m) ?? "failed";
}

export type SupportCopy = {
  formTitle: string;
  formIntro: string;
  category: string;
  categories: Record<TicketCategory, string>;
  subject: string;
  message: string;
  creationRef: string;
  creationRefHint: string;
  email: string;
  emailSignedIn: string;
  submit: string;
  sending: string;
  sentTitle: string;
  sentBody: string;
  sentGuest: string;
  newTicket: string;
  problems: Record<TicketProblem, string>;
  counter: string;
  myTickets: string;
  noTickets: string;
  signInForTickets: string;
  statuses: Record<TicketStatus, string>;
  you: string;
  staff: string;
  system: string;
  reply: string;
  replyPlaceholder: string;
  send: string;
  closedNote: string;
  notReadyTitle: string;
  notReadyBody: string;
  errors: Record<SupportError, string>;
  updated: string;
  back: string;
  staffConsole: string;
};

export const SUPPORT_COPY: Record<Lang, SupportCopy> = localized<SupportCopy>({
  en: {
    formTitle: "Submit a ticket",
    formIntro: "Tell us what's going on. You'll get a ticket code, and you can follow the conversation right here.",
    category: "Category",
    categories: { bug: "Something isn't working", billing: "Billing and plans", account: "Account and sign-in", content_report: "Report content", other: "Something else" },
    subject: "Subject",
    message: "Message",
    creationRef: "Creation link or ID (optional)",
    creationRefHint: "For example a /p/… link from Cravio",
    email: "Contact email",
    emailSignedIn: "From your account. You can change it.",
    submit: "Send ticket",
    sending: "Sending…",
    sentTitle: "Ticket {code} received",
    sentBody: "Thanks! We'll reply here in My tickets and by email.",
    sentGuest: "Thanks! Keep the code {code}. We'll reply to {email}.",
    newTicket: "Send another ticket",
    problems: { category: "Choose a category", subject: "3 to 120 characters", message: "10 to 2,000 characters", creationRef: "Use a Cravio link or a creation ID", email: "Enter a valid email address" },
    counter: "{n}/{max}",
    myTickets: "My tickets",
    noTickets: "You haven't opened any tickets yet.",
    signInForTickets: "Sign in to follow your tickets and reply here.",
    statuses: { open: "Open", waiting_user: "Waiting for you", resolved: "Resolved", closed: "Closed" },
    you: "You",
    staff: "Cravio Support",
    system: "Cravio",
    reply: "Reply",
    replyPlaceholder: "Write a reply…",
    send: "Send",
    closedNote: "This ticket is closed. Open a new one if you still need help.",
    notReadyTitle: "In-app tickets are coming soon",
    notReadyBody: "For now, email us and we'll get back to you.",
    errors: { notReady: "In-app tickets aren't active yet. Please email us.", invalid: "Please check the highlighted fields.", limited: "Too many tickets for now. Please try again later or email us.", closed: "This ticket is closed.", notFound: "We couldn't find that ticket.", signIn: "Please sign in first.", failed: "Something went wrong. Please try again or email us." },
    updated: "Updated",
    back: "Back",
    staffConsole: "Staff console",
  },
  he: {
    formTitle: "פתיחת פנייה",
    formIntro: "ספרו לנו מה קורה. תקבלו מספר פנייה ותוכלו להמשיך את השיחה כאן באתר.",
    category: "נושא",
    categories: { bug: "משהו לא עובד", billing: "חיובים ומסלולים", account: "חשבון והתחברות", content_report: "דיווח על תוכן", other: "משהו אחר" },
    subject: "כותרת",
    message: "הודעה",
    creationRef: "קישור או מזהה של יצירה (לא חובה)",
    creationRefHint: "למשל קישור /p/… מ-Cravio",
    email: "אימייל ליצירת קשר",
    emailSignedIn: "מהחשבון שלכם. אפשר לשנות.",
    submit: "שליחת הפנייה",
    sending: "שולחים…",
    sentTitle: "פנייה {code} התקבלה",
    sentBody: "תודה! נענה כאן ב״הפניות שלי״ וגם באימייל.",
    sentGuest: "תודה! שמרו את המספר {code}. נענה לכתובת {email}.",
    newTicket: "פנייה נוספת",
    problems: { category: "בחרו נושא", subject: "בין 3 ל-120 תווים", message: "בין 10 ל-2,000 תווים", creationRef: "קישור של Cravio או מזהה יצירה", email: "כתובת אימייל תקינה" },
    counter: "{n}/{max}",
    myTickets: "הפניות שלי",
    noTickets: "עוד לא פתחתם פניות.",
    signInForTickets: "התחברו כדי לעקוב אחרי הפניות ולהשיב כאן.",
    statuses: { open: "פתוחה", waiting_user: "ממתינה לכם", resolved: "נפתרה", closed: "סגורה" },
    you: "אתם",
    staff: "התמיכה של Cravio",
    system: "Cravio",
    reply: "תשובה",
    replyPlaceholder: "כתבו תשובה…",
    send: "שליחה",
    closedNote: "הפנייה סגורה. אם עדיין צריך עזרה, פתחו פנייה חדשה.",
    notReadyTitle: "פניות באתר יגיעו בקרוב",
    notReadyBody: "בינתיים שלחו לנו אימייל ונחזור אליכם.",
    errors: { notReady: "הפניות באתר עוד לא פעילות. שלחו לנו אימייל.", invalid: "בדקו את השדות המסומנים.", limited: "יותר מדי פניות כרגע. נסו מאוחר יותר או שלחו אימייל.", closed: "הפנייה הזו סגורה.", notFound: "לא מצאנו את הפנייה.", signIn: "צריך להתחבר קודם.", failed: "משהו השתבש. נסו שוב או שלחו לנו אימייל." },
    updated: "עודכן",
    back: "חזרה",
    staffConsole: "מסוף צוות",
  },
  ar: {
    formTitle: "إرسال تذكرة",
    formIntro: "أخبرنا بما يحدث. ستحصل على رقم تذكرة ويمكنك متابعة المحادثة هنا.",
    category: "الفئة",
    categories: { bug: "شيء لا يعمل", billing: "الفوترة والخطط", account: "الحساب وتسجيل الدخول", content_report: "الإبلاغ عن محتوى", other: "شيء آخر" },
    subject: "الموضوع",
    message: "الرسالة",
    creationRef: "رابط الإبداع أو معرّفه (اختياري)",
    creationRefHint: "مثل رابط /p/… من Cravio",
    email: "البريد للتواصل",
    emailSignedIn: "من حسابك. يمكنك تغييره.",
    submit: "إرسال التذكرة",
    sending: "جارٍ الإرسال…",
    sentTitle: "تم استلام التذكرة {code}",
    sentBody: "شكرًا! سنرد هنا في «تذاكري» وعبر البريد.",
    sentGuest: "شكرًا! احتفظ بالرقم {code}. سنرد على {email}.",
    newTicket: "إرسال تذكرة أخرى",
    problems: { category: "اختر فئة", subject: "من 3 إلى 120 حرفًا", message: "من 10 إلى 2,000 حرف", creationRef: "استخدم رابط Cravio أو معرّف إبداع", email: "أدخل بريدًا صحيحًا" },
    counter: "{n}/{max}",
    myTickets: "تذاكري",
    noTickets: "لم تفتح أي تذكرة بعد.",
    signInForTickets: "سجّل الدخول لمتابعة تذاكرك والرد هنا.",
    statuses: { open: "مفتوحة", waiting_user: "بانتظارك", resolved: "تم الحل", closed: "مغلقة" },
    you: "أنت",
    staff: "دعم Cravio",
    system: "Cravio",
    reply: "رد",
    replyPlaceholder: "اكتب ردًا…",
    send: "إرسال",
    closedNote: "هذه التذكرة مغلقة. افتح تذكرة جديدة إن كنت ما زلت بحاجة للمساعدة.",
    notReadyTitle: "التذاكر داخل الموقع قريبًا",
    notReadyBody: "حاليًا راسلنا بالبريد وسنعود إليك.",
    errors: { notReady: "التذاكر داخل الموقع غير مفعّلة بعد. راسلنا بالبريد.", invalid: "تحقّق من الحقول المحددة.", limited: "تذاكر كثيرة حاليًا. حاول لاحقًا أو راسلنا.", closed: "هذه التذكرة مغلقة.", notFound: "لم نجد هذه التذكرة.", signIn: "سجّل الدخول أولًا.", failed: "حدث خطأ ما. حاول مجددًا أو راسلنا." },
    updated: "آخر تحديث",
    back: "رجوع",
    staffConsole: "لوحة الفريق",
  },
  ru: {
    formTitle: "Создать обращение",
    formIntro: "Расскажите, что случилось. Вы получите номер обращения и сможете продолжить переписку здесь.",
    category: "Категория",
    categories: { bug: "Что-то не работает", billing: "Оплата и тарифы", account: "Аккаунт и вход", content_report: "Жалоба на контент", other: "Другое" },
    subject: "Тема",
    message: "Сообщение",
    creationRef: "Ссылка или ID работы (необязательно)",
    creationRefHint: "Например, ссылка /p/… из Cravio",
    email: "Email для связи",
    emailSignedIn: "Из вашего аккаунта. Можно изменить.",
    submit: "Отправить",
    sending: "Отправляем…",
    sentTitle: "Обращение {code} получено",
    sentBody: "Спасибо! Мы ответим здесь, в разделе «Мои обращения», и по email.",
    sentGuest: "Спасибо! Сохраните номер {code}. Мы ответим на {email}.",
    newTicket: "Новое обращение",
    problems: { category: "Выберите категорию", subject: "От 3 до 120 символов", message: "От 10 до 2 000 символов", creationRef: "Ссылка Cravio или ID работы", email: "Введите корректный email" },
    counter: "{n}/{max}",
    myTickets: "Мои обращения",
    noTickets: "У вас пока нет обращений.",
    signInForTickets: "Войдите, чтобы следить за обращениями и отвечать здесь.",
    statuses: { open: "Открыто", waiting_user: "Ждёт вашего ответа", resolved: "Решено", closed: "Закрыто" },
    you: "Вы",
    staff: "Поддержка Cravio",
    system: "Cravio",
    reply: "Ответ",
    replyPlaceholder: "Напишите ответ…",
    send: "Отправить",
    closedNote: "Обращение закрыто. Если помощь всё ещё нужна, создайте новое.",
    notReadyTitle: "Обращения на сайте скоро появятся",
    notReadyBody: "Пока напишите нам на email, и мы ответим.",
    errors: { notReady: "Обращения на сайте пока не работают. Напишите нам на email.", invalid: "Проверьте отмеченные поля.", limited: "Слишком много обращений. Попробуйте позже или напишите на email.", closed: "Обращение закрыто.", notFound: "Обращение не найдено.", signIn: "Сначала войдите.", failed: "Что-то пошло не так. Попробуйте снова или напишите на email." },
    updated: "Обновлено",
    back: "Назад",
    staffConsole: "Панель сотрудников",
  },
  es: {
    formTitle: "Enviar un ticket",
    formIntro: "Cuéntanos qué pasa. Recibirás un código de ticket y podrás seguir la conversación aquí.",
    category: "Categoría",
    categories: { bug: "Algo no funciona", billing: "Facturación y planes", account: "Cuenta e inicio de sesión", content_report: "Reportar contenido", other: "Otra cosa" },
    subject: "Asunto",
    message: "Mensaje",
    creationRef: "Enlace o ID de la creación (opcional)",
    creationRefHint: "Por ejemplo, un enlace /p/… de Cravio",
    email: "Email de contacto",
    emailSignedIn: "De tu cuenta. Puedes cambiarlo.",
    submit: "Enviar ticket",
    sending: "Enviando…",
    sentTitle: "Ticket {code} recibido",
    sentBody: "¡Gracias! Responderemos aquí en Mis tickets y por email.",
    sentGuest: "¡Gracias! Guarda el código {code}. Responderemos a {email}.",
    newTicket: "Enviar otro ticket",
    problems: { category: "Elige una categoría", subject: "De 3 a 120 caracteres", message: "De 10 a 2.000 caracteres", creationRef: "Usa un enlace de Cravio o un ID de creación", email: "Escribe un email válido" },
    counter: "{n}/{max}",
    myTickets: "Mis tickets",
    noTickets: "Aún no has abierto tickets.",
    signInForTickets: "Inicia sesión para seguir tus tickets y responder aquí.",
    statuses: { open: "Abierto", waiting_user: "Esperando tu respuesta", resolved: "Resuelto", closed: "Cerrado" },
    you: "Tú",
    staff: "Soporte de Cravio",
    system: "Cravio",
    reply: "Responder",
    replyPlaceholder: "Escribe una respuesta…",
    send: "Enviar",
    closedNote: "Este ticket está cerrado. Abre uno nuevo si aún necesitas ayuda.",
    notReadyTitle: "Los tickets en la app llegan pronto",
    notReadyBody: "Por ahora, escríbenos por email y te responderemos.",
    errors: { notReady: "Los tickets en la app aún no están activos. Escríbenos por email.", invalid: "Revisa los campos marcados.", limited: "Demasiados tickets por ahora. Inténtalo más tarde o escríbenos.", closed: "Este ticket está cerrado.", notFound: "No encontramos ese ticket.", signIn: "Inicia sesión primero.", failed: "Algo salió mal. Inténtalo de nuevo o escríbenos por email." },
    updated: "Actualizado",
    back: "Volver",
    staffConsole: "Consola del equipo",
  },
});
