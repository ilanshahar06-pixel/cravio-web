// Copy for the redesigned publish window (Arcade launch), in Cravio's 5 languages.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type LaunchCopy = {
  title: string;
  sub: string;
  cover: string;
  coverHint: string;
  upload: string;
  replace: string;
  remove: string;
  auto: string;
  badType: string;
  tooBig: string;
  coverFailed: string;
  coverSaved: string;
  name: string;
  tagline: string;
  category: string;
  mode: string;
  launch: string;
  update: string;
  advanced: string;
  dropHere: string;
};

export const LAUNCH_COPY: Record<Lang, LaunchCopy> = localized({
  he: { title: "שיגור לארקייד", sub: "ככה היצירה תיראה בארקייד", cover: "תמונת קאבר", coverHint: "PNG, JPG או GIF מונפש · עד 2MB", upload: "העלה תמונה", replace: "החלף", remove: "הסר", auto: "צילום אוטומטי מתוך היצירה", badType: "אפשר להעלות PNG, JPG, WebP או GIF", tooBig: "הקובץ גדול מ-2MB", coverFailed: "העלאת התמונה נכשלה", coverSaved: "תמונת הקאבר נשמרה ✓", name: "שם היצירה", tagline: "משפט קצר על היצירה", category: "קטגוריה", mode: "סוג ההשקה", launch: "שגר לארקייד 🚀", update: "עדכן בארקייד 🚀", advanced: "קישור, דומיין והגנה", dropHere: "גררו לכאן תמונה" },
  en: { title: "Launch to the Arcade", sub: "This is how your creation will look in the Arcade", cover: "Cover image", coverHint: "PNG, JPG or animated GIF · up to 2MB", upload: "Upload image", replace: "Replace", remove: "Remove", auto: "Automatic screenshot of the creation", badType: "You can upload PNG, JPG, WebP or GIF", tooBig: "The file is larger than 2MB", coverFailed: "The image didn't upload", coverSaved: "Cover saved ✓", name: "Creation name", tagline: "A short line about it", category: "Category", mode: "Launch type", launch: "Launch to the Arcade 🚀", update: "Update in the Arcade 🚀", advanced: "Link, domain and protection", dropHere: "Drop an image here" },
  ar: { title: "الإطلاق إلى الأركيد", sub: "هكذا سيظهر عملك في الأركيد", cover: "صورة الغلاف", coverHint: "PNG أو JPG أو GIF متحرك · حتى 2MB", upload: "رفع صورة", replace: "استبدال", remove: "إزالة", auto: "لقطة تلقائية من العمل", badType: "يمكنك رفع PNG أو JPG أو WebP أو GIF", tooBig: "الملف أكبر من 2MB", coverFailed: "تعذّر رفع الصورة", coverSaved: "تم حفظ الغلاف ✓", name: "اسم العمل", tagline: "جملة قصيرة عنه", category: "الفئة", mode: "نوع الإطلاق", launch: "أطلق إلى الأركيد 🚀", update: "حدّث في الأركيد 🚀", advanced: "الرابط والنطاق والحماية", dropHere: "أفلت صورة هنا" },
  ru: { title: "Запуск в Аркаду", sub: "Так работа будет выглядеть в Аркаде", cover: "Обложка", coverHint: "PNG, JPG или анимированный GIF · до 2 МБ", upload: "Загрузить", replace: "Заменить", remove: "Убрать", auto: "Автоматический снимок работы", badType: "Можно загрузить PNG, JPG, WebP или GIF", tooBig: "Файл больше 2 МБ", coverFailed: "Не удалось загрузить изображение", coverSaved: "Обложка сохранена ✓", name: "Название", tagline: "Короткая фраза о работе", category: "Категория", mode: "Тип запуска", launch: "Запустить в Аркаду 🚀", update: "Обновить в Аркаде 🚀", advanced: "Ссылка, домен и защита", dropHere: "Перетащите изображение сюда" },
  es: { title: "Lanzar al Arcade", sub: "Así se verá tu creación en el Arcade", cover: "Imagen de portada", coverHint: "PNG, JPG o GIF animado · hasta 2 MB", upload: "Subir imagen", replace: "Cambiar", remove: "Quitar", auto: "Captura automática de la creación", badType: "Puedes subir PNG, JPG, WebP o GIF", tooBig: "El archivo supera 2 MB", coverFailed: "No se pudo subir la imagen", coverSaved: "Portada guardada ✓", name: "Nombre de la creación", tagline: "Una frase corta sobre ella", category: "Categoría", mode: "Tipo de lanzamiento", launch: "Lanzar al Arcade 🚀", update: "Actualizar en el Arcade 🚀", advanced: "Enlace, dominio y protección", dropHere: "Suelta una imagen aquí" },
});
export const launchCopy = (lang: string): LaunchCopy => LAUNCH_COPY[lang as Lang] ?? LAUNCH_COPY.en;
