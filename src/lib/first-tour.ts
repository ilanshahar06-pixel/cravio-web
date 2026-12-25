// A 3-step first-time tour of the builder. Shown once per device; nothing is stored on the server.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const TOUR_KEY = "cravio_tour_v1";
export const TOUR_STEPS = ["describe", "preview", "publish"] as const;
export type TourStep = (typeof TOUR_STEPS)[number];
type Store = Pick<Storage, "getItem" | "setItem"> | null | undefined;

/** True when the tour should show: never on the server, never after it was finished or skipped. */
export function shouldShowTour(storage: Store): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(TOUR_KEY) !== "done";
  } catch {
    return false;
  }
}

export function finishTour(storage: Store): void {
  try {
    storage?.setItem(TOUR_KEY, "done");
  } catch {
    /* private mode */
  }
}

/** The next step index, or null when the tour is over. */
export const nextTourStep = (i: number): number | null => (i + 1 < TOUR_STEPS.length ? i + 1 : null);

export type TourCopy = {
  label: string;
  next: string;
  back: string;
  skip: string;
  done: string;
  of: string;
  steps: Record<TourStep, { emoji: string; title: string; body: string }>;
};

export const TOUR_COPY: Record<Lang, TourCopy> = localized({
  he: {
    label: "סיור היכרות",
    next: "הבא",
    back: "חזרה",
    skip: "דלג",
    done: "יאללה, מתחילים",
    of: "{n} מתוך {t}",
    steps: {
      describe: { emoji: "💬", title: "תארו מה לבנות", body: "כתבו או הקליטו רעיון בשורת ההודעה, ו-Cravio בונה אותו. אפשר לבקש שינויים בכל רגע." },
      preview: { emoji: "📱", title: "בדקו בכל מסך", body: "התצוגה מתעדכנת מיד. החליפו בין מחשב, טאבלט וטלפון, ובין מצב בהיר לכהה." },
      publish: { emoji: "🚀", title: "פרסמו ושתפו", body: "בדיקת איכות בלחיצה, ואז פרסום לארקייד עם קישור, QR ופוסטר לשיתוף." },
    },
  },
  en: {
    label: "Quick tour",
    next: "Next",
    back: "Back",
    skip: "Skip",
    done: "Let's build",
    of: "{n} of {t}",
    steps: {
      describe: { emoji: "💬", title: "Describe what to build", body: "Type or say an idea in the message bar and Cravio builds it. Ask for changes any time." },
      preview: { emoji: "📱", title: "Check it on every screen", body: "The preview updates instantly. Switch between desktop, tablet and phone, and light or dark." },
      publish: { emoji: "🚀", title: "Publish and share", body: "Run a one-click quality check, then publish to the Arcade with a link, QR code and share poster." },
    },
  },
  ar: {
    label: "جولة سريعة",
    next: "التالي",
    back: "رجوع",
    skip: "تخطي",
    done: "لنبدأ البناء",
    of: "{n} من {t}",
    steps: {
      describe: { emoji: "💬", title: "صِف ما تريد بناءه", body: "اكتب فكرتك أو قلها في شريط الرسائل وسيبنيها Cravio. اطلب تعديلات في أي وقت." },
      preview: { emoji: "📱", title: "جرّبها على كل شاشة", body: "تتحدث المعاينة فورًا. بدّل بين الحاسوب والجهاز اللوحي والهاتف، والوضع الفاتح أو الداكن." },
      publish: { emoji: "🚀", title: "انشر وشارك", body: "افحص الجودة بنقرة واحدة، ثم انشر في الأركيد مع رابط ورمز QR وملصق للمشاركة." },
    },
  },
  ru: {
    label: "Краткий тур",
    next: "Далее",
    back: "Назад",
    skip: "Пропустить",
    done: "Начать",
    of: "{n} из {t}",
    steps: {
      describe: { emoji: "💬", title: "Опишите, что создать", body: "Напишите или наговорите идею в строке сообщения, и Cravio её соберёт. Правки — в любой момент." },
      preview: { emoji: "📱", title: "Проверьте на любом экране", body: "Превью обновляется сразу. Переключайте компьютер, планшет и телефон, светлую и тёмную тему." },
      publish: { emoji: "🚀", title: "Публикуйте и делитесь", body: "Проверка качества в один клик, затем публикация в Аркаде со ссылкой, QR-кодом и постером." },
    },
  },
  es: {
    label: "Recorrido rápido",
    next: "Siguiente",
    back: "Atrás",
    skip: "Omitir",
    done: "¡A crear!",
    of: "{n} de {t}",
    steps: {
      describe: { emoji: "💬", title: "Describe qué crear", body: "Escribe o di una idea en la barra de mensajes y Cravio la crea. Pide cambios cuando quieras." },
      preview: { emoji: "📱", title: "Pruébalo en cada pantalla", body: "La vista previa se actualiza al instante. Cambia entre escritorio, tableta y teléfono, y modo claro u oscuro." },
      publish: { emoji: "🚀", title: "Publica y comparte", body: "Revisa la calidad con un clic y publica en el Arcade con enlace, código QR y póster." },
    },
  },
});
