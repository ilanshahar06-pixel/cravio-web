// Text for the Cloud Save settings (5 core languages, English fallback through localized()).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type CloudCopy = { title: string; body: string; publish: string; link: string; notReady: string; saved: string; failed: string };

export const CLOUD_COPY: Record<Lang, CloudCopy> = localized<CloudCopy>({
  en: {
    title: "Shared cloud save",
    body: "Everyone using this creation sees the same saved data, on every device (for example a checklist you share). Each person's own saves always stay private.",
    publish: "On the published page",
    link: "On the share link",
    notReady: "Available after the pending database update. Saves stay on each device until then.",
    saved: "Saved",
    failed: "Couldn't save. Please try again.",
  },
  he: {
    title: "שמירה משותפת בענן",
    body: "כל מי שמשתמש ביצירה רואה את אותם נתונים שמורים, בכל מכשיר (למשל רשימת משימות משותפת). השמירות האישיות של כל אחד נשארות תמיד פרטיות.",
    publish: "בדף המפורסם",
    link: "בלינק השיתוף",
    notReady: "זמין אחרי עדכון מסד הנתונים הממתין. עד אז השמירה נשארת בכל מכשיר.",
    saved: "נשמר",
    failed: "השמירה נכשלה. נסו שוב.",
  },
  ar: {
    title: "حفظ سحابي مشترك",
    body: "كل من يستخدم هذا الإبداع يرى البيانات المحفوظة نفسها على أي جهاز (مثل قائمة مهام مشتركة). تبقى الحفظات الشخصية لكل شخص خاصة دائمًا.",
    publish: "في الصفحة المنشورة",
    link: "في رابط المشاركة",
    notReady: "متاح بعد تحديث قاعدة البيانات المعلّق. حتى ذلك الحين يبقى الحفظ على كل جهاز.",
    saved: "تم الحفظ",
    failed: "تعذّر الحفظ. حاول مجددًا.",
  },
  ru: {
    title: "Общее облачное сохранение",
    body: "Все, кто пользуется этой работой, видят одни и те же сохранённые данные на любом устройстве (например, общий список дел). Личные сохранения каждого всегда остаются приватными.",
    publish: "На опубликованной странице",
    link: "По ссылке для доступа",
    notReady: "Станет доступно после ожидающего обновления базы данных. До тех пор данные хранятся на каждом устройстве.",
    saved: "Сохранено",
    failed: "Не удалось сохранить. Попробуйте ещё раз.",
  },
  es: {
    title: "Guardado compartido en la nube",
    body: "Todos los que usan esta creación ven los mismos datos guardados, en cualquier dispositivo (por ejemplo, una lista compartida). Lo que guarda cada persona para sí sigue siendo privado.",
    publish: "En la página publicada",
    link: "En el enlace para compartir",
    notReady: "Disponible tras la actualización pendiente de la base de datos. Hasta entonces se guarda en cada dispositivo.",
    saved: "Guardado",
    failed: "No se pudo guardar. Inténtalo de nuevo.",
  },
});
