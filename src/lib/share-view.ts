// The /s/ share page: its words in 5 languages and what a link preview shows. Pure.

import { localized, type Lang } from "@/lib/langs";

export type ShareViewCopy = {
  loading: string;
  notFoundTitle: string;
  notFoundBody: string;
  toArcade: string;
  toHome: string;
  networkTitle: string;
  networkBody: string;
  retry: string;
  fullscreen: string;
  exitFullscreen: string;
  noFullscreen: string;
};

export const SHARE_VIEW_COPY: Record<Lang, ShareViewCopy> = localized<ShareViewCopy>({
  he: {
    loading: "טוען…",
    notFoundTitle: "היצירה לא נמצאה",
    notFoundBody: "ייתכן שהקישור לא שלם, או שהיצירה כבר לא משותפת.",
    toArcade: "לארקייד",
    toHome: "לדף הבית",
    networkTitle: "אין חיבור כרגע",
    networkBody: "לא הצלחנו לטעון את היצירה. בדקו את החיבור ונסו שוב.",
    retry: "נסה שוב",
    fullscreen: "מסך מלא",
    exitFullscreen: "יציאה ממסך מלא",
    noFullscreen: "מסך מלא לא זמין בדפדפן הזה",
  },
  en: {
    loading: "Loading…",
    notFoundTitle: "Creation not found",
    notFoundBody: "The link may be incomplete, or the creation is no longer shared.",
    toArcade: "To the Arcade",
    toHome: "To the home page",
    networkTitle: "No connection right now",
    networkBody: "We couldn't load the creation. Check your connection and try again.",
    retry: "Try again",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    noFullscreen: "Full screen isn't available in this browser",
  },
  ar: {
    loading: "جارٍ التحميل…",
    notFoundTitle: "لم يُعثر على الإبداع",
    notFoundBody: "ربما الرابط غير كامل، أو لم يعد الإبداع مشتركًا.",
    toArcade: "إلى الأركيد",
    toHome: "إلى الصفحة الرئيسية",
    networkTitle: "لا يوجد اتصال الآن",
    networkBody: "تعذّر تحميل الإبداع. تحقق من الاتصال وحاول مجددًا.",
    retry: "حاول مجددًا",
    fullscreen: "ملء الشاشة",
    exitFullscreen: "إنهاء ملء الشاشة",
    noFullscreen: "ملء الشاشة غير متاح في هذا المتصفح",
  },
  ru: {
    loading: "Загрузка…",
    notFoundTitle: "Работа не найдена",
    notFoundBody: "Возможно, ссылка неполная или работа больше не открыта.",
    toArcade: "В Аркаду",
    toHome: "На главную",
    networkTitle: "Нет соединения",
    networkBody: "Не удалось загрузить работу. Проверьте соединение и попробуйте снова.",
    retry: "Повторить",
    fullscreen: "Во весь экран",
    exitFullscreen: "Выйти из полноэкранного режима",
    noFullscreen: "Полноэкранный режим недоступен в этом браузере",
  },
  es: {
    loading: "Cargando…",
    notFoundTitle: "Creación no encontrada",
    notFoundBody: "Puede que el enlace esté incompleto o que la creación ya no se comparta.",
    toArcade: "Al Arcade",
    toHome: "Al inicio",
    networkTitle: "Sin conexión ahora",
    networkBody: "No pudimos cargar la creación. Revisa la conexión e inténtalo de nuevo.",
    retry: "Reintentar",
    fullscreen: "Pantalla completa",
    exitFullscreen: "Salir de pantalla completa",
    noFullscreen: "La pantalla completa no está disponible en este navegador",
  },
});

const GENERIC_TITLE = "יצירה משותפת · Cravio";
const GENERIC_DESCRIPTION = "יצירה שנבנתה ושותפה ב-Cravio.";

/**
 * The link preview for /s/: the creation's name, line and picture when it is shared; otherwise the
 * generic Cravio card, which tells nothing about an unshared or missing creation.
 */
export function shareMetaFor(
  meta: { name: string; tagline: string | null; image: string | null; whiteLabel: boolean | null } | null,
  fallbackImage: string,
): { title: string; description: string; image: string } {
  const name = meta?.name?.trim();
  if (!meta || !name) return { title: GENERIC_TITLE, description: GENERIC_DESCRIPTION, image: fallbackImage };
  const branded = meta.whiteLabel !== true;
  return {
    title: branded ? `${name} · Cravio` : name,
    description: meta.tagline || (branded ? `${name} – נבנה ושותף ב-Cravio. נסו את זה עכשיו ⚡` : name),
    image: meta.image && /^https:\/\//.test(meta.image) ? meta.image : fallbackImage,
  };
}
