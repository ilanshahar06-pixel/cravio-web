// Pre-launch teaser mode: a creation is published as a teaser (badge, trailer or a 15-second
// demo, "notify me" sign-ups) and launched later with one click, which alerts everyone waiting.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const LAUNCH_MODES = ["live", "teaser"] as const;
export type LaunchMode = (typeof LAUNCH_MODES)[number];
export const TEASER_DEMO_SECONDS = 15;
export const MAX_TEASER_MEDIA_BYTES = 2 * 1024 * 1024;
export const TEASER_MEDIA_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

/** An https address for a trailer, GIF or promo picture (no quotes, spaces or brackets). */
export function isTeaserMediaUrl(v: string): boolean {
  if (!v || v.length > 2000 || /[\s"'<>\\]/.test(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !!u.hostname && !u.username && !u.password;
  } catch {
    return false;
  }
}

export type TeaserMedia = { kind: "youtube"; src: string } | { kind: "video"; src: string } | { kind: "image"; src: string };

/** How a teaser address is shown: a YouTube embed, a video file, or a picture/GIF. */
export function teaserMedia(url: string | null | undefined): TeaserMedia | null {
  if (!url || !isTeaserMediaUrl(url)) return null;
  const u = new URL(url);
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let yt: string | null = null;
  if (host === "youtu.be") yt = u.pathname.slice(1);
  else if (host === "youtube.com") yt = u.searchParams.get("v") ?? (/^\/(?:shorts|embed)\/([\w-]+)/.exec(u.pathname)?.[1] ?? null);
  if (yt !== null) return /^[\w-]{6,20}$/.test(yt) ? { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&playsinline=1` } : null;
  if (/\.(mp4|webm|mov)$/i.test(u.pathname)) return { kind: "video", src: url };
  return { kind: "image", src: url };
}

/** A target date as YYYY-MM-DD between today and two years ahead, or null. */
export function cleanTargetDate(v: string | null | undefined, now = new Date()): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T00:00:00Z`);
  if (!Number.isFinite(t)) return null;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return t >= today && t <= today + 731 * 86400000 ? v : null;
}

/** Whole days from today until the target date (0 = today), or null. */
export function daysUntil(date: string | null | undefined, now = new Date()): number | null {
  if (!date) return null;
  const t = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(t)) return null;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.round((t - today) / 86400000));
}

export type TeaserCopy = {
  modeLive: string;
  modeTeaser: string;
  teaserHelp: string;
  media: string;
  mediaHint: string;
  upload: string;
  uploadFailed: string;
  date: string;
  badge: string;
  notify: string;
  signedUp: string;
  waiting: string;
  demo: string;
  trailer: string;
  demoOver: string;
  demoOverBody: string;
  launchesOn: string;
  daysLeft: string;
  launchNow: string;
  launchNowHelp: string;
  launched: string;
  notReady: string;
  publishTeaser: string;
  remixAfterLaunch: string;
  badUrl: string;
  signIn: string;
  again: string;
};

export const TEASER_COPY: Record<Lang, TeaserCopy> = localized({
  he: {
    modeLive: "השקה מלאה מיידית",
    modeTeaser: "מצב טיזר (Pre-Launch)",
    teaserHelp: "היצירה תופיע עם תגית ״טיזר · בקרוב״, טריילר או דמו של 15 שניות, וכפתור הרשמה להשקה.",
    media: "סרטון טיזר / GIF / תמונת פרומו",
    mediaHint: "קישור (YouTube, MP4, GIF או תמונה), או העלאת תמונה / GIF עד 2MB",
    upload: "העלאה",
    uploadFailed: "ההעלאה נכשלה. אפשר להדביק קישור במקום.",
    date: "תאריך השקה משוער",
    badge: "טיזר · בקרוב",
    notify: "הודע לי כשהמשחק יושק 🔔",
    signedUp: "נרשמת! נודיע לך בהשקה ✓",
    waiting: "{n} ממתינים להשקה",
    demo: "דמו 15 שניות",
    trailer: "טריילר",
    demoOver: "הדמו נגמר ⏱",
    demoOverBody: "המשחק המלא יושק בקרוב. הירשמו ונודיע לכם ברגע שהוא באוויר!",
    launchesOn: "השקה: {d}",
    daysLeft: "עוד {n} ימים",
    launchNow: "השק עכשיו! 🚀",
    launchNowHelp: "כל מי שנרשם לטיזר והעוקבים שלך יקבלו התראה, והמשחק המלא ייפתח לכולם.",
    launched: "הושק! {n} שחקנים קיבלו התראה 🎉",
    notReady: "מצב טיזר יפעל אחרי עדכון מסד הנתונים.",
    publishTeaser: "פרסם טיזר ✨",
    remixAfterLaunch: "רמיקס ייפתח אחרי ההשקה",
    badUrl: "קישור לא תקין (רק https)",
    signIn: "התחברו כדי להירשם להשקה",
    again: "שוב",
  },
  en: {
    modeLive: "Full launch now",
    modeTeaser: "Teaser mode (Pre-Launch)",
    teaserHelp: "Shown with a “Teaser · Coming soon” tag, a trailer or a 15-second demo, and a pre-register button.",
    media: "Teaser video / GIF / promo picture",
    mediaHint: "A link (YouTube, MP4, GIF or picture), or upload a picture / GIF up to 2MB",
    upload: "Upload",
    uploadFailed: "Upload failed. You can paste a link instead.",
    date: "Expected launch date",
    badge: "Teaser · Coming soon",
    notify: "Notify me at launch 🔔",
    signedUp: "You're in! We'll tell you at launch ✓",
    waiting: "{n} waiting for launch",
    demo: "15-second demo",
    trailer: "Trailer",
    demoOver: "Demo over ⏱",
    demoOverBody: "The full game launches soon. Sign up and we'll tell you the moment it's live!",
    launchesOn: "Launch: {d}",
    daysLeft: "{n} days to go",
    launchNow: "Launch now! 🚀",
    launchNowHelp: "Everyone who signed up for the teaser and your followers get an alert, and the full game opens to all.",
    launched: "Launched! {n} players were alerted 🎉",
    notReady: "Teaser mode works after the database update.",
    publishTeaser: "Publish teaser ✨",
    remixAfterLaunch: "Remix opens after launch",
    badUrl: "Invalid link (https only)",
    signIn: "Sign in to pre-register",
    again: "Again",
  },
  ar: {
    modeLive: "إطلاق كامل الآن",
    modeTeaser: "وضع التشويق (قبل الإطلاق)",
    teaserHelp: "تظهر بشارة «تشويق · قريبًا» مع عرض تشويقي أو نسخة تجريبية لمدة 15 ثانية وزر للتسجيل المسبق.",
    media: "فيديو تشويقي / GIF / صورة ترويجية",
    mediaHint: "رابط (YouTube أو MP4 أو GIF أو صورة)، أو ارفع صورة / GIF حتى 2MB",
    upload: "رفع",
    uploadFailed: "فشل الرفع. يمكنك لصق رابط بدلًا من ذلك.",
    date: "تاريخ الإطلاق المتوقع",
    badge: "تشويق · قريبًا",
    notify: "أخبرني عند الإطلاق 🔔",
    signedUp: "تم التسجيل! سنخبرك عند الإطلاق ✓",
    waiting: "{n} بانتظار الإطلاق",
    demo: "تجربة 15 ثانية",
    trailer: "العرض التشويقي",
    demoOver: "انتهت التجربة ⏱",
    demoOverBody: "اللعبة الكاملة ستُطلق قريبًا. سجّل وسنخبرك فور إطلاقها!",
    launchesOn: "الإطلاق: {d}",
    daysLeft: "بعد {n} يوم",
    launchNow: "أطلق الآن! 🚀",
    launchNowHelp: "سيتلقى كل من سجّل في التشويق ومتابعوك تنبيهًا، وستُفتح اللعبة الكاملة للجميع.",
    launched: "تم الإطلاق! تلقى {n} لاعبًا تنبيهًا 🎉",
    notReady: "يعمل وضع التشويق بعد تحديث قاعدة البيانات.",
    publishTeaser: "انشر التشويق ✨",
    remixAfterLaunch: "يُفتح الـ Remix بعد الإطلاق",
    badUrl: "رابط غير صالح (https فقط)",
    signIn: "سجّل الدخول للتسجيل المسبق",
    again: "مجددًا",
  },
  ru: {
    modeLive: "Полный запуск сейчас",
    modeTeaser: "Режим тизера (до запуска)",
    teaserHelp: "С меткой «Тизер · Скоро», трейлером или 15-секундным демо и кнопкой предрегистрации.",
    media: "Видео-тизер / GIF / промо-картинка",
    mediaHint: "Ссылка (YouTube, MP4, GIF или картинка) или загрузите картинку / GIF до 2 МБ",
    upload: "Загрузить",
    uploadFailed: "Не удалось загрузить. Можно вставить ссылку.",
    date: "Ожидаемая дата запуска",
    badge: "Тизер · Скоро",
    notify: "Сообщить о запуске 🔔",
    signedUp: "Готово! Сообщим при запуске ✓",
    waiting: "{n} ждут запуска",
    demo: "Демо 15 секунд",
    trailer: "Трейлер",
    demoOver: "Демо закончилось ⏱",
    demoOverBody: "Полная игра скоро выйдет. Подпишитесь, и мы сообщим, как только она появится!",
    launchesOn: "Запуск: {d}",
    daysLeft: "Осталось дней: {n}",
    launchNow: "Запустить сейчас! 🚀",
    launchNowHelp: "Все, кто подписался на тизер, и ваши подписчики получат уведомление, а полная игра откроется для всех.",
    launched: "Запущено! Уведомлено игроков: {n} 🎉",
    notReady: "Режим тизера заработает после обновления базы данных.",
    publishTeaser: "Опубликовать тизер ✨",
    remixAfterLaunch: "Ремикс откроется после запуска",
    badUrl: "Неверная ссылка (только https)",
    signIn: "Войдите, чтобы подписаться",
    again: "Ещё",
  },
  es: {
    modeLive: "Lanzamiento completo ya",
    modeTeaser: "Modo teaser (prelanzamiento)",
    teaserHelp: "Se muestra con la etiqueta «Teaser · Muy pronto», un tráiler o una demo de 15 segundos y un botón de prerregistro.",
    media: "Vídeo teaser / GIF / imagen promocional",
    mediaHint: "Un enlace (YouTube, MP4, GIF o imagen), o sube una imagen / GIF de hasta 2MB",
    upload: "Subir",
    uploadFailed: "No se pudo subir. Puedes pegar un enlace.",
    date: "Fecha estimada de lanzamiento",
    badge: "Teaser · Muy pronto",
    notify: "Avísame del lanzamiento 🔔",
    signedUp: "¡Apuntado! Te avisaremos al lanzar ✓",
    waiting: "{n} esperando el lanzamiento",
    demo: "Demo de 15 segundos",
    trailer: "Tráiler",
    demoOver: "Fin de la demo ⏱",
    demoOverBody: "El juego completo sale muy pronto. ¡Apúntate y te avisamos en cuanto esté disponible!",
    launchesOn: "Lanzamiento: {d}",
    daysLeft: "Faltan {n} días",
    launchNow: "¡Lanzar ahora! 🚀",
    launchNowHelp: "Todos los apuntados al teaser y tus seguidores reciben un aviso, y el juego completo se abre para todos.",
    launched: "¡Lanzado! {n} jugadores avisados 🎉",
    notReady: "El modo teaser funciona tras la actualización de la base de datos.",
    publishTeaser: "Publicar teaser ✨",
    remixAfterLaunch: "El remix se abre tras el lanzamiento",
    badUrl: "Enlace no válido (solo https)",
    signIn: "Inicia sesión para apuntarte",
    again: "Otra vez",
  },
});

export const teaserCopy = (lang: string): TeaserCopy => TEASER_COPY[lang as Lang] ?? TEASER_COPY.en;
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** A missing teaser column or table (before the database update). */
export function teaserSchemaMissing(error: unknown): boolean {
  const msg = typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : String(error ?? "");
  return /launch_mode|teaser_|does not exist|schema cache/i.test(msg);
}
