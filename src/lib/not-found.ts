// The builder's "creation not found" screen: when to show it at once, and its words.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** Errors that will not go away on a retry: the creation is gone, not ours, or the link is broken. */
export function isNotFoundError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  return /לא נמצא|not found|invalid_string|invalid uuid|"uuid"|invalid input syntax for type uuid/i.test(msg);
}

/** Retries only errors that may pass (a network hiccup), and never a missing creation. */
export function retryUnlessMissing(failures: number, e: unknown): boolean {
  return !isNotFoundError(e) && failures < 2;
}

export type NotFoundCopy = { title: string; subtitle: string; back: string; create: string };

export const NOT_FOUND_COPY: Record<Lang, NotFoundCopy> = localized({
  he: {
    title: "היצירה הזו לא נמצאה",
    subtitle: "יכול להיות שהקישור שגוי, שהיצירה נמחקה או שעדיין לא פורסמה.",
    back: "חזרה לרשימת היצירות שלי",
    create: "יצירת אפליקציה חדשה",
  },
  en: {
    title: "Creation not found",
    subtitle: "The link may be wrong, the creation may have been deleted, or it hasn't been published yet.",
    back: "Back to my creations",
    create: "Create a new app",
  },
  ar: {
    title: "لم يتم العثور على هذا الإبداع",
    subtitle: "ربما الرابط غير صحيح، أو تم حذف الإبداع، أو لم يُنشر بعد.",
    back: "العودة إلى إبداعاتي",
    create: "إنشاء تطبيق جديد",
  },
  ru: {
    title: "Творение не найдено",
    subtitle: "Возможно, ссылка неверна, творение удалено или ещё не опубликовано.",
    back: "Назад к моим творениям",
    create: "Создать новое приложение",
  },
  es: {
    title: "No se encontró esta creación",
    subtitle: "Puede que el enlace sea incorrecto, que la creación se haya eliminado o que aún no se haya publicado.",
    back: "Volver a mis creaciones",
    create: "Crear una app nueva",
  },
});

export function notFoundCopy(lang: string): NotFoundCopy {
  return NOT_FOUND_COPY[(lang in NOT_FOUND_COPY ? lang : "en") as Lang];
}
