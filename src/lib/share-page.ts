// The public share page of a creation (/p/$slug): its text in 5 languages, the mute hook that
// runs inside the creation, and the link-preview image.

import type { Lang } from "@/lib/i18n";
import { parseCover } from "@/lib/covers";
import { localized } from "@/lib/langs";

export const SITE_ORIGIN = "https://cravio-web.lovable.app";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-cravio.png`;

export type SharePageCopy = {
  /** The message WhatsApp and Telegram open with; {name} is the creation's name. */
  shareMessage: string;
  banner: string;
  bannerCta: string;
  dismiss: string;
  fullscreen: string;
  exitFullscreen: string;
  mute: string;
  unmute: string;
  views: string;
  copied: string;
  more: string;
  /** The HUD button that leaves the player for the previous page (or the Arcade). */
  exit: string;
  /** Under a link only the owner can open yet. */
  privateNote: string;
};

export const SHARE_PAGE_COPY: Record<Lang, SharePageCopy> = localized({
  he: {
    shareMessage: "שחק עכשיו ב-{name} שנוצר ב-Cravio AI!",
    banner: "נבנה ב-30 שניות עם Cravio AI ⚡ רוצה ליצור משחק או אפליקציה משלך בחינם?",
    bannerCta: "צרו בחינם",
    dismiss: "סגירה",
    fullscreen: "מסך מלא",
    exitFullscreen: "יציאה ממסך מלא",
    mute: "השתקה",
    unmute: "ביטול השתקה",
    views: "צפיות",
    copied: "הועתק!",
    more: "עוד",
    exit: "יציאה",
    privateNote: "רק אתה יכול לפתוח את הקישור הזה עד שתשתף או תפרסם את היצירה.",
  },
  en: {
    shareMessage: "Play {name} now – made with Cravio AI!",
    banner: "Built in 30 seconds with Cravio AI ⚡ Want to make your own game or app for free?",
    bannerCta: "Create for free",
    dismiss: "Dismiss",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    mute: "Mute",
    unmute: "Unmute",
    views: "views",
    copied: "Copied!",
    more: "More",
    exit: "Exit",
    privateNote: "Only you can open this link until you share or publish the creation.",
  },
  ar: {
    shareMessage: "العب الآن {name} المصنوعة بـ Cravio AI!",
    banner: "صُنعت في 30 ثانية مع Cravio AI ⚡ تريد صنع لعبتك أو تطبيقك مجانًا؟",
    bannerCta: "أنشئ مجانًا",
    dismiss: "إغلاق",
    fullscreen: "ملء الشاشة",
    exitFullscreen: "الخروج من ملء الشاشة",
    mute: "كتم الصوت",
    unmute: "إلغاء الكتم",
    views: "مشاهدة",
    copied: "تم النسخ!",
    more: "المزيد",
    exit: "خروج",
    privateNote: "أنت فقط يمكنك فتح هذا الرابط حتى تشارك العمل أو تنشره.",
  },
  ru: {
    shareMessage: "Играй в {name} – создано в Cravio AI!",
    banner: "Создано за 30 секунд в Cravio AI ⚡ Хочешь бесплатно сделать свою игру или приложение?",
    bannerCta: "Создать бесплатно",
    dismiss: "Закрыть",
    fullscreen: "Во весь экран",
    exitFullscreen: "Выйти из полноэкранного режима",
    mute: "Выключить звук",
    unmute: "Включить звук",
    views: "просмотров",
    copied: "Скопировано!",
    more: "Ещё",
    exit: "Выйти",
    privateNote: "Открыть эту ссылку можешь только ты, пока не поделишься работой или не опубликуешь её.",
  },
  es: {
    shareMessage: "¡Juega ya a {name}, creado con Cravio AI!",
    banner: "Creado en 30 segundos con Cravio AI ⚡ ¿Quieres crear tu propio juego o app gratis?",
    bannerCta: "Crear gratis",
    dismiss: "Cerrar",
    fullscreen: "Pantalla completa",
    exitFullscreen: "Salir de pantalla completa",
    mute: "Silenciar",
    unmute: "Activar sonido",
    views: "visitas",
    copied: "¡Copiado!",
    more: "Más",
    exit: "Salir",
    privateNote: "Solo tú puedes abrir este enlace hasta que compartas o publiques la creación.",
  },
});

export const sharePageCopy = (lang: string): SharePageCopy =>
  SHARE_PAGE_COPY[lang as Lang] ?? SHARE_PAGE_COPY.en;

export const shareMessage = (lang: string, name: string) =>
  sharePageCopy(lang).shareMessage.replace("{name}", name.trim() || "Cravio");

/** The link preview image: the creation's uploaded cover, else Cravio's own card. */
export function ogImageFor(cover: unknown): string {
  const c = parseCover(cover);
  return c?.kind === "image" ? c.url : DEFAULT_OG_IMAGE;
}

/**
 * Runs inside the creation and turns all its sound off or on when the page posts
 * { type: "cravio:mute", muted }. It tracks Web Audio contexts and media elements, including
 * ones made after muting.
 */
export const MUTE_SCRIPT = String.raw`(function(){var PO="";try{PO=new URL(document.referrer).origin}catch(e){}
var muted=false,ctxs=[];
var AC=window.AudioContext||window.webkitAudioContext;
if(AC){try{var W=class extends AC{constructor(){super(...arguments);ctxs.push(this);if(muted)this.suspend();}};window.AudioContext=W;if(window.webkitAudioContext)window.webkitAudioContext=W;}catch(e){}}
var P=window.HTMLMediaElement&&HTMLMediaElement.prototype,play=P&&P.play,media=[];
if(play){P.play=function(){if(media.indexOf(this)<0)media.push(this);if(muted)this.muted=true;return play.apply(this,arguments);};}
function apply(){ctxs.forEach(function(c){try{muted?c.suspend():c.resume();}catch(e){}});
media.concat([].slice.call(document.querySelectorAll('audio,video'))).forEach(function(m){m.muted=muted;});}
window.addEventListener('message',function(e){var d=e.data;if(e.source===parent&&e.origin===PO&&d&&d.type==='cravio:mute'){muted=!!d.muted;apply();}});
})();`;

/** The creation's HTML with the mute hook first, keeping its <!DOCTYPE> first. */
export function withMuteHook(code: string): string {
  const hook = `<script>${MUTE_SCRIPT}</script>`;
  const m = /^\s*<!doctype[^>]*>/i.exec(code);
  return m ? m[0] + hook + code.slice(m[0].length) : hook + code;
}

/** 1234 → "1.2K" style counts that fit a small pill. */
export function compactCount(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return String(n);
  }
}
