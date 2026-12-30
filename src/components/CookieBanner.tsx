import { useEffect, useRef, useState } from "react";
import { LEGAL_COPY, LEGAL_PATHS } from "@/lib/legal";
import { Cookie, Lock } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const COOKIE_CONSENT_KEY = "cravio_cookie_consent";
export const COOKIE_PREFS_KEY = "cravio_cookie_prefs";

export type CookiePrefs = { preferences: boolean; analytics: boolean };

export const COOKIE_COPY: Record<
  Lang,
  {
    title: string;
    body: string;
    manage: string;
    ok: string;
    save: string;
    essential: string;
    essentialAbout: string;
    always: string;
    preferences: string;
    preferencesAbout: string;
    analytics: string;
    analyticsAbout: string;
  }
> = localized({
  he: {
    title: "עוגיות ופרטיות",
    body: "Cravio משתמש בעוגיות ובאחסון מקומי כדי לשמור אותך מחובר ולזכור את ההעדפות שלך. אנחנו לא מוכרים את המידע שלך.",
    manage: "ניהול העדפות",
    ok: "אישור",
    save: "שמירת הבחירה",
    essential: "חיוניות",
    essentialAbout: "התחברות, אבטחה ושמירת היצירות שלך",
    always: "תמיד פעיל",
    preferences: "העדפות",
    preferencesAbout: "שפה, ערכת נושא והגדרות התצוגה במכשיר הזה",
    analytics: "שיפור המוצר",
    analyticsAbout: "נתוני שימוש אנונימיים שעוזרים לנו לשפר את Cravio",
  },
  en: {
    title: "Cookies & privacy",
    body: "Cravio uses cookies and local storage to keep you signed in and remember your preferences. We never sell your data.",
    manage: "Manage preferences",
    ok: "OK",
    save: "Save my choice",
    essential: "Essential",
    essentialAbout: "Sign-in, security and saving your creations",
    always: "Always on",
    preferences: "Preferences",
    preferencesAbout: "Language, theme and preview settings on this device",
    analytics: "Product improvement",
    analyticsAbout: "Anonymous usage data that helps us improve Cravio",
  },
  ar: {
    title: "ملفات تعريف الارتباط والخصوصية",
    body: "يستخدم Cravio ملفات تعريف الارتباط والتخزين المحلي لإبقائك مسجلًا وتذكّر تفضيلاتك. لا نبيع بياناتك أبدًا.",
    manage: "إدارة التفضيلات",
    ok: "موافق",
    save: "حفظ اختياري",
    essential: "أساسية",
    essentialAbout: "تسجيل الدخول والأمان وحفظ إبداعاتك",
    always: "مفعّلة دائمًا",
    preferences: "التفضيلات",
    preferencesAbout: "اللغة والمظهر وإعدادات المعاينة على هذا الجهاز",
    analytics: "تحسين المنتج",
    analyticsAbout: "بيانات استخدام مجهولة تساعدنا على تحسين Cravio",
  },
  ru: {
    title: "Файлы cookie и конфиденциальность",
    body: "Cravio использует cookie и локальное хранилище, чтобы вы оставались в аккаунте и настройки сохранялись. Мы не продаём ваши данные.",
    manage: "Настроить",
    ok: "OK",
    save: "Сохранить выбор",
    essential: "Необходимые",
    essentialAbout: "Вход, безопасность и сохранение творений",
    always: "Всегда включены",
    preferences: "Настройки",
    preferencesAbout: "Язык, тема и настройки превью на этом устройстве",
    analytics: "Улучшение продукта",
    analyticsAbout: "Анонимные данные об использовании, чтобы улучшать Cravio",
  },
  es: {
    title: "Cookies y privacidad",
    body: "Cravio usa cookies y almacenamiento local para mantener tu sesión y recordar tus preferencias. Nunca vendemos tus datos.",
    manage: "Gestionar preferencias",
    ok: "Aceptar",
    save: "Guardar mi elección",
    essential: "Esenciales",
    essentialAbout: "Inicio de sesión, seguridad y guardado de tus creaciones",
    always: "Siempre activas",
    preferences: "Preferencias",
    preferencesAbout: "Idioma, tema y ajustes de vista previa en este dispositivo",
    analytics: "Mejora del producto",
    analyticsAbout: "Datos de uso anónimos que nos ayudan a mejorar Cravio",
  },
});

/** The saved cookie choice, or the defaults when there is none. */
export function loadCookiePrefs(): CookiePrefs {
  try {
    const raw = JSON.parse(
      localStorage.getItem(COOKIE_PREFS_KEY) ?? "null",
    ) as Partial<CookiePrefs> | null;
    return { preferences: raw?.preferences !== false, analytics: raw?.analytics === true };
  } catch {
    return { preferences: true, analytics: false };
  }
}

function Toggle({
  on,
  onChange,
  label,
  dir,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  dir: "rtl" | "ltr";
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? "bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.7)]" : "bg-white/15"}`}
    >
      <span
        className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? (dir === "rtl" ? "-translate-x-4" : "translate-x-4") : ""}`}
      />
    </button>
  );
}

/** A dark-glass notice at the bottom, shown until the person answers it once on this device. */
/** The CSS variable with the space the banner takes at the bottom (0px when it's not shown). */
export const COOKIE_SPACE_VAR = "--cookie-banner-space";

export function CookieBanner({
  lang,
  dir,
  placement = "above-composer",
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  /** "bottom": pages with no composer (sign-in), so the banner sits low and the page makes room. */
  placement?: "above-composer" | "bottom";
}) {
  const c = COOKIE_COPY[lang] ?? COOKIE_COPY.en;
  const [show, setShow] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const [manage, setManage] = useState(false);
  const [prefs, setPrefs] = useState<CookiePrefs>({ preferences: true, analytics: false });
  useEffect(() => {
    try {
      if (localStorage.getItem(COOKIE_CONSENT_KEY) !== "true") {
        setPrefs(loadCookiePrefs());
        setShow(true);
      }
    } catch {
      /* storage blocked: nothing to remember the answer in */
    }
  }, []);
  // Publishes how much of the bottom the banner covers, so pages can pad themselves and nothing
  // (like the sign-in button on a phone) ends up hidden under it.
  useEffect(() => {
    const root = document.documentElement;
    const el = boxRef.current;
    if (!show || !el) {
      root.style.removeProperty(COOKIE_SPACE_VAR);
      return;
    }
    const update = () => {
      const r = el.getBoundingClientRect();
      root.style.setProperty(COOKIE_SPACE_VAR, `${Math.max(0, Math.ceil(window.innerHeight - r.top))}px`);
    };
    update();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
      root.style.removeProperty(COOKIE_SPACE_VAR);
    };
  }, [show, manage]);
  if (!show) return null;

  const answer = (choice: CookiePrefs) => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, "true");
      localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(choice));
    } catch {
      /* storage blocked */
    }
    setShow(false);
  };

  const row = (title: string, about: string, control: React.ReactNode) => (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-white/55">{about}</div>
      </div>
      {control}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={c.title}
      dir={dir}
      ref={boxRef}
      className={`fixed inset-x-3 ${placement === "bottom" ? "bottom-[calc(env(safe-area-inset-bottom)+0.75rem)]" : "bottom-[calc(env(safe-area-inset-bottom)+5.75rem)]"} z-[45] mx-auto max-h-[calc(100dvh-7rem)] max-w-2xl overflow-y-auto animate-in fade-in-0 slide-in-from-bottom-4 rounded-2xl border border-white/10 bg-[#120d1f]/90 p-4 text-white shadow-[0_18px_60px_rgba(0,0,0,0.6),0_0_30px_rgba(168,85,247,0.15)] backdrop-blur-2xl sm:p-5`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-purple-500/20 text-purple-200">
            <Cookie className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="font-bold">{c.title}</div>
            <p className="mt-0.5 text-xs leading-relaxed text-white/65 sm:text-sm">
              {c.body}{" "}
              <a href={LEGAL_PATHS.privacy} className="font-semibold underline underline-offset-2 hover:text-white">
                {LEGAL_COPY[lang].privacy}
              </a>
            </p>
          </div>
        </div>
        {!manage && (
          <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
            <button
              type="button"
              onClick={() => answer(prefs)}
              className="flex-1 rounded-xl bg-purple-500 px-5 py-2 text-sm font-bold text-white shadow-[0_0_16px_rgba(168,85,247,0.6)] transition hover:bg-purple-400"
            >
              {c.ok}
            </button>
            <button
              type="button"
              onClick={() => setManage(true)}
              className="flex-1 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {c.manage}
            </button>
          </div>
        )}
      </div>
      {manage && (
        <div className="mt-4 flex flex-col gap-2 animate-in fade-in-0 slide-in-from-bottom-2">
          {row(
            c.essential,
            c.essentialAbout,
            <span className="flex shrink-0 items-center gap-1 text-xs text-white/50">
              <Lock className="h-3.5 w-3.5" /> {c.always}
            </span>,
          )}
          {row(
            c.preferences,
            c.preferencesAbout,
            <Toggle
              dir={dir}
              label={c.preferences}
              on={prefs.preferences}
              onChange={(on) => setPrefs({ ...prefs, preferences: on })}
            />,
          )}
          {row(
            c.analytics,
            c.analyticsAbout,
            <Toggle
              dir={dir}
              label={c.analytics}
              on={prefs.analytics}
              onChange={(on) => setPrefs({ ...prefs, analytics: on })}
            />,
          )}
          <button
            type="button"
            onClick={() => answer(prefs)}
            className="mt-1 self-end rounded-xl bg-purple-500 px-5 py-2 text-sm font-bold text-white shadow-[0_0_16px_rgba(168,85,247,0.6)] transition hover:bg-purple-400"
          >
            {c.save}
          </button>
        </div>
      )}
    </div>
  );
}
