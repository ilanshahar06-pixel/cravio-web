// Working together on a creation: the live channel's messages, presence, avatars and copy.
// Pure and tested.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const collabChannel = (projectId: string) => `collab:${projectId}`;
export const COLLAB_TOKEN_RE = /^[a-f0-9]{32}$/;
export const MAX_SUGGESTION = 1000;

export type Peer = { id: string; name: string; avatar?: string | null; owner?: boolean; at: number };

/** What travels on the channel. */
export type CollabMessage =
  | { t: "building"; prompt: string; by: string }
  | { t: "built"; at: number }
  | { t: "failed" }
  | { t: "suggest"; id: string; text: string; by: string; name: string };

/** Accepts only well-formed messages (anyone who knows the channel could send anything). */
export function parseCollabMessage(v: unknown): CollabMessage | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>;
  const s = (x: unknown, max: number) => (typeof x === "string" && x.trim() && x.length <= max ? x : null);
  switch (m.t) {
    case "building": {
      const prompt = s(m.prompt, 4000), by = s(m.by, 80);
      return prompt && by ? { t: "building", prompt, by } : null;
    }
    case "built":
      return typeof m.at === "number" ? { t: "built", at: m.at } : null;
    case "failed":
      return { t: "failed" };
    case "suggest": {
      const id = s(m.id, 64), text = s(m.text, MAX_SUGGESTION), by = s(m.by, 80), name = s(m.name, 60);
      return id && text && by && name ? { t: "suggest", id, text: text.trim(), by, name } : null;
    }
    default:
      return null;
  }
}

/** Everyone present, owner first, then by arrival, once each. */
export function peerList(state: Record<string, { id?: string; name?: string; avatar?: string | null; owner?: boolean; at?: number }[]>): Peer[] {
  const seen = new Map<string, Peer>();
  for (const metas of Object.values(state)) {
    const m = metas[0];
    if (!m?.id || seen.has(m.id)) continue;
    seen.set(m.id, { id: m.id, name: (m.name ?? "?").slice(0, 40), avatar: m.avatar ?? null, owner: !!m.owner, at: m.at ?? 0 });
  }
  return [...seen.values()].sort((a, b) => Number(!!b.owner) - Number(!!a.owner) || a.at - b.at);
}

/** A stable neon hue for a person. */
export function peerHue(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export type CollabCopy = {
  button: string;
  title: string;
  sub: string;
  copy: string;
  copied: string;
  scan: string;
  revoke: string;
  revoked: string;
  online: string;
  joined: string;
  suggestion: string;
  build: string;
  dismiss: string;
  invalid: string;
  join: string;
  joining: string;
  signIn: string;
  owner: string;
  live: string;
  building: string;
  updated: string;
  suggestPlaceholder: string;
  send: string;
  sent: string;
  noAccess: string;
  notReady: string;
  watching: string;
};

export const COLLAB_COPY: Record<Lang, CollabCopy> = localized({
  he: {
    button: "שתף לעריכה 👥",
    title: "עבודה משותפת בזמן אמת",
    sub: "מי שמקבל את הקישור רואה את היצירה מתעדכנת חי, ויכול לשלוח בקשות שינוי. אתם מאשרים כל בנייה.",
    copy: "העתק קישור הזמנה",
    copied: "הקישור הועתק!",
    scan: "סרקו כדי להצטרף",
    revoke: "בטל קישורים",
    revoked: "הקישורים הישנים בוטלו",
    online: "מחוברים עכשיו",
    joined: "{name} הצטרף/ה לעבודה המשותפת 👋",
    suggestion: "{name} מציע/ה:",
    build: "בנה את זה ⚡",
    dismiss: "התעלם",
    invalid: "הקישור לא תקין או שבוטל.",
    join: "הצטרף לעבודה המשותפת",
    joining: "מצטרף…",
    signIn: "התחברו כדי להצטרף",
    owner: "בעלים",
    live: "חי",
    building: "בונה עכשיו: {prompt}",
    updated: "היצירה עודכנה ✨",
    suggestPlaceholder: "מה לשנות? למשל: הוסף מסך ניקוד…",
    send: "שלח בקשה",
    sent: "הבקשה נשלחה לבעלים ✓",
    noAccess: "אין לך גישה ליצירה הזו.",
    notReady: "עבודה משותפת תפעל אחרי עדכון מסד הנתונים.",
    watching: "צופים ביצירה",
  },
  en: {
    button: "Share to edit 👥",
    title: "Live collaboration",
    sub: "Anyone with the link sees the creation update live and can send change requests. You approve every build.",
    copy: "Copy invite link",
    copied: "Link copied!",
    scan: "Scan to join",
    revoke: "Revoke links",
    revoked: "Old links revoked",
    online: "Online now",
    joined: "{name} joined the session 👋",
    suggestion: "{name} suggests:",
    build: "Build it ⚡",
    dismiss: "Dismiss",
    invalid: "This link is invalid or was revoked.",
    join: "Join the session",
    joining: "Joining…",
    signIn: "Sign in to join",
    owner: "Owner",
    live: "Live",
    building: "Building now: {prompt}",
    updated: "The creation was updated ✨",
    suggestPlaceholder: "What should change? e.g. add a score screen…",
    send: "Send request",
    sent: "Request sent to the owner ✓",
    noAccess: "You don't have access to this creation.",
    notReady: "Collaboration works after the database update.",
    watching: "Watching the creation",
  },
  ar: {
    button: "شارك للتحرير 👥",
    title: "تعاون مباشر",
    sub: "من يملك الرابط يرى العمل يتحدث مباشرة ويمكنه إرسال طلبات تعديل. أنت توافق على كل بناء.",
    copy: "نسخ رابط الدعوة",
    copied: "تم نسخ الرابط!",
    scan: "امسح للانضمام",
    revoke: "إلغاء الروابط",
    revoked: "تم إلغاء الروابط القديمة",
    online: "متصلون الآن",
    joined: "انضم {name} إلى الجلسة 👋",
    suggestion: "يقترح {name}:",
    build: "ابنِه ⚡",
    dismiss: "تجاهل",
    invalid: "الرابط غير صالح أو تم إلغاؤه.",
    join: "انضم إلى الجلسة",
    joining: "جارٍ الانضمام…",
    signIn: "سجّل الدخول للانضمام",
    owner: "المالك",
    live: "مباشر",
    building: "يتم البناء الآن: {prompt}",
    updated: "تم تحديث العمل ✨",
    suggestPlaceholder: "ماذا نغيّر؟ مثلًا: أضف شاشة نقاط…",
    send: "إرسال الطلب",
    sent: "أُرسل الطلب إلى المالك ✓",
    noAccess: "ليس لديك وصول إلى هذا العمل.",
    notReady: "يعمل التعاون بعد تحديث قاعدة البيانات.",
    watching: "يشاهدون العمل",
  },
  ru: {
    button: "Совместная работа 👥",
    title: "Совместная работа вживую",
    sub: "У кого есть ссылка, видит обновления в реальном времени и может отправлять запросы на изменения. Каждую сборку подтверждаете вы.",
    copy: "Копировать приглашение",
    copied: "Ссылка скопирована!",
    scan: "Сканируйте, чтобы присоединиться",
    revoke: "Отозвать ссылки",
    revoked: "Старые ссылки отозваны",
    online: "Сейчас онлайн",
    joined: "{name} присоединился(ась) 👋",
    suggestion: "{name} предлагает:",
    build: "Собрать ⚡",
    dismiss: "Скрыть",
    invalid: "Ссылка недействительна или отозвана.",
    join: "Присоединиться",
    joining: "Присоединяемся…",
    signIn: "Войдите, чтобы присоединиться",
    owner: "Владелец",
    live: "Live",
    building: "Сейчас собирается: {prompt}",
    updated: "Работа обновлена ✨",
    suggestPlaceholder: "Что изменить? Например: добавь экран очков…",
    send: "Отправить запрос",
    sent: "Запрос отправлен владельцу ✓",
    noAccess: "У вас нет доступа к этой работе.",
    notReady: "Совместная работа заработает после обновления базы данных.",
    watching: "Смотрят работу",
  },
  es: {
    button: "Compartir para editar 👥",
    title: "Colaboración en vivo",
    sub: "Quien tenga el enlace ve la creación actualizarse en vivo y puede enviar peticiones de cambio. Tú apruebas cada construcción.",
    copy: "Copiar enlace de invitación",
    copied: "¡Enlace copiado!",
    scan: "Escanea para unirte",
    revoke: "Revocar enlaces",
    revoked: "Enlaces antiguos revocados",
    online: "Conectados ahora",
    joined: "{name} se unió a la sesión 👋",
    suggestion: "{name} sugiere:",
    build: "Construirlo ⚡",
    dismiss: "Descartar",
    invalid: "El enlace no es válido o fue revocado.",
    join: "Unirse a la sesión",
    joining: "Uniéndose…",
    signIn: "Inicia sesión para unirte",
    owner: "Propietario",
    live: "En vivo",
    building: "Construyendo ahora: {prompt}",
    updated: "La creación se actualizó ✨",
    suggestPlaceholder: "¿Qué cambiar? p. ej.: añade una pantalla de puntos…",
    send: "Enviar petición",
    sent: "Petición enviada al propietario ✓",
    noAccess: "No tienes acceso a esta creación.",
    notReady: "La colaboración funciona tras la actualización de la base de datos.",
    watching: "Viendo la creación",
  },
});
export const collabCopy = (lang: string): CollabCopy => COLLAB_COPY[lang as Lang] ?? COLLAB_COPY.en;
