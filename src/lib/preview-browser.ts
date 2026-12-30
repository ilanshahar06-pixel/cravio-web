// The preview's browser bar: the path of the screen on show, the script that reports it, and the
// clean standalone tab the creation can pop out into.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** JSON that is safe inside a <script>. */
function inline(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/\u2028|\u2029/g, " ");
}

/** "/" for the first screen (or a one-screen creation), "/settings" for the others. */
export function screenPath(id: string | null | undefined, first?: string | null): string {
  return !id || id === first ? "/" : `/${id}`;
}

/**
 * Tells the builder which screen the creation shows, after it loads and after every tap, so the
 * address pill follows navigation inside the creation.
 */
export function screenReportHook(all: string[], marked: boolean): string {
  return `<script>(function(){var all=${inline(all)},m=${marked ? "true" : "false"},last=null;function el(s){return m?document.querySelector('[data-screen="'+s.replace(/"/g,"")+'"]'):document.getElementById(s)}function seen(e){if(!e)return false;var r=e.getClientRects();if(!r.length)return false;var st=getComputedStyle(e);return st.display!=="none"&&st.visibility!=="hidden"}function report(){var id=null;for(var i=0;i<all.length;i++){if(seen(el(all[i]))){id=all[i];break}}if(id!==last){last=id;try{parent.postMessage({__cravioScreen:id},"*")}catch(e){}}}function later(){setTimeout(report,90);setTimeout(report,400)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",later);else later();addEventListener("load",later);document.addEventListener("click",later,true);addEventListener("hashchange",later)})();</script>`;
}

/** The screen a preview reports, if it is one of the creation's screens. */
export function readScreenReport(data: unknown, screens: string[]): string | null | undefined {
  if (!data || typeof data !== "object" || !("__cravioScreen" in data)) return undefined;
  const id = (data as { __cravioScreen: unknown }).__cravioScreen;
  if (id === null) return null;
  return typeof id === "string" && screens.includes(id) ? id : undefined;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

/**
 * A clean page for a new tab: the creation fills it, inside a sandbox with no same-origin access,
 * so its code can never read the builder's sign-in or storage.
 */
export function popoutHtml(code: string, title: string): string {
  const t = title.replace(/[<>&]/g, "").slice(0, 80) || "Cravio";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><style>html,body{margin:0;height:100%;background:#0b0814}iframe{position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff}</style></head><body><iframe title="${escapeAttr(t)}" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads" allow="fullscreen; autoplay" srcdoc="${escapeAttr(code)}"></iframe></body></html>`;
}

export type BrowserCopy = {
  bar: string;
  refresh: string;
  refreshed: string;
  address: string;
  screens: string;
  home: string;
  copyLink: string;
  copied: string;
  shareFirst: string;
  popOut: string;
  popBlocked: string;
  desktop: string;
  phone: string;
  tablet: string;
  light: string;
  dark: string;
  /** Why the light/dark button may change nothing. */
  themeHint: string;
  auto: string;
};

export const BROWSER_COPY: Record<Lang, BrowserCopy> = localized({
  he: {
    bar: "סרגל הדפדפן של התצוגה",
    refresh: "רענון התצוגה",
    refreshed: "התצוגה רועננה",
    address: "המסך המוצג",
    screens: "מסכים",
    home: "מסך ראשי",
    copyLink: "העתקת קישור לתצוגה",
    copied: "הקישור הועתק!",
    shareFirst: "כדי לקבל קישור, הפעל שיתוף",
    popOut: "פתיחה בכרטיסייה חדשה",
    popBlocked: "הדפדפן חסם את החלון. אפשר חלונות קופצים ונסה שוב.",
    desktop: "מחשב",
    phone: "טלפון",
    tablet: "טאבלט",
    light: "תצוגה בהירה",
    dark: "תצוגה כהה",
    themeHint: "מחליף בין בהיר לכהה ביצירות שתומכות בזה. יצירות עם צבעים קבועים נשארות כמו שהן.",
    auto: "חזרה לאוטומטי",
  },
  en: {
    bar: "Preview browser bar",
    refresh: "Refresh preview",
    refreshed: "Preview refreshed",
    address: "Screen on show",
    screens: "Screens",
    home: "Home screen",
    copyLink: "Copy preview link",
    copied: "Link copied!",
    shareFirst: "Turn on sharing to get a link",
    popOut: "Open in a new tab",
    popBlocked: "The browser blocked the new tab. Allow pop-ups and try again.",
    desktop: "Desktop",
    phone: "Phone",
    tablet: "Tablet",
    light: "Light preview",
    dark: "Dark preview",
    themeHint: "Switches light/dark for creations that support it. Creations with fixed colors stay as they are.",
    auto: "Back to auto",
  },
  ar: {
    bar: "شريط متصفح المعاينة",
    refresh: "تحديث المعاينة",
    refreshed: "تم تحديث المعاينة",
    address: "الشاشة المعروضة",
    screens: "الشاشات",
    home: "الشاشة الرئيسية",
    copyLink: "نسخ رابط المعاينة",
    copied: "تم نسخ الرابط!",
    shareFirst: "فعّل المشاركة للحصول على رابط",
    popOut: "فتح في علامة تبويب جديدة",
    popBlocked: "حظر المتصفح النافذة الجديدة. اسمح بالنوافذ المنبثقة وحاول مجددًا.",
    desktop: "حاسوب",
    phone: "هاتف",
    tablet: "جهاز لوحي",
    light: "معاينة فاتحة",
    dark: "معاينة داكنة",
    themeHint: "يبدّل بين الفاتح والداكن في الإبداعات التي تدعم ذلك. الإبداعات ذات الألوان الثابتة تبقى كما هي.",
    auto: "العودة إلى التلقائي",
  },
  ru: {
    bar: "Адресная строка предпросмотра",
    refresh: "Обновить предпросмотр",
    refreshed: "Предпросмотр обновлён",
    address: "Текущий экран",
    screens: "Экраны",
    home: "Главный экран",
    copyLink: "Скопировать ссылку",
    copied: "Ссылка скопирована!",
    shareFirst: "Включите общий доступ, чтобы получить ссылку",
    popOut: "Открыть в новой вкладке",
    popBlocked: "Браузер заблокировал вкладку. Разрешите всплывающие окна и попробуйте снова.",
    desktop: "Компьютер",
    phone: "Телефон",
    tablet: "Планшет",
    light: "Светлый вид",
    dark: "Тёмный вид",
    themeHint: "Переключает светлую/тёмную тему в творениях, которые это поддерживают. Творения с фиксированными цветами не меняются.",
    auto: "Вернуть авто",
  },
  es: {
    bar: "Barra del navegador de la vista previa",
    refresh: "Recargar vista previa",
    refreshed: "Vista previa recargada",
    address: "Pantalla actual",
    screens: "Pantallas",
    home: "Pantalla principal",
    copyLink: "Copiar enlace de la vista previa",
    copied: "¡Enlace copiado!",
    shareFirst: "Activa el uso compartido para obtener un enlace",
    popOut: "Abrir en una pestaña nueva",
    popBlocked: "El navegador bloqueó la pestaña. Permite ventanas emergentes e inténtalo de nuevo.",
    desktop: "Escritorio",
    phone: "Teléfono",
    tablet: "Tableta",
    light: "Vista clara",
    dark: "Vista oscura",
    themeHint: "Cambia entre claro y oscuro en las creaciones que lo admiten. Las de colores fijos se quedan igual.",
    auto: "Volver a automático",
  },
});

export function browserCopy(lang: string): BrowserCopy {
  return BROWSER_COPY[(lang in BROWSER_COPY ? lang : "en") as Lang];
}
