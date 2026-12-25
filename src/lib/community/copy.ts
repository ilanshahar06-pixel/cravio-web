import type { Lang } from "../i18n";
import { localized } from "@/lib/langs";

export type CommunityCopy = {
  launched: (name: string) => string;
  notified: (n: number) => string;
  protectLabel: string;
  protectedGame: string;
  protectedTip: string;
  bio: string;
  editBio: string;
  bioPlaceholder: string;
  save: string;
  cancel: string;
  bioSaved: string;
  bioNotStored: string;
  backToArcade: string;
  copyLink: string;
  linkCopied: string;
  viewProfile: string;
  notFound: string;
  adminTitle: string;
  adminSub: string;
  adminOpen: string;
  pin: string;
  pinned: string;
  unpin: string;
  feature: string;
  unfeature: string;
  unpublish: string;
  confirmUnpublish: (name: string) => string;
  needsMigration: string;
  done: string;
  failed: string;
  featured: string;
  empty: string;
  pinnedBadge: string;
};

const he: CommunityCopy = {
  launched: (n) => `🎉 "${n}" באוויר! היצירה שלך מופיעה עכשיו בארקייד`,
  notified: (n) => (n === 1 ? "🔔 עוקב אחד קיבל התראה" : `🔔 ${n} עוקבים קיבלו התראה`),
  protectLabel: "נעילת רמיקס",
  protectedGame: "משחק מוגן",
  protectedTip: "היוצר הגן על היצירה הזו, ולכן אי אפשר לעשות לה רמיקס",
  bio: "על היוצר",
  editBio: "ערוך ביו",
  bioPlaceholder: "כמה מילים עליך ועל מה שאתה אוהב ליצור…",
  save: "שמור",
  cancel: "ביטול",
  bioSaved: "הביו נשמר ✨",
  bioNotStored: "הביו יישמר אחרי עדכון מסד הנתונים",
  backToArcade: "← לארקייד",
  copyLink: "העתק קישור לפרופיל",
  linkCopied: "הקישור לפרופיל הועתק",
  viewProfile: "לעמוד היוצר",
  notFound: "לא מצאנו את היוצר הזה",
  adminTitle: "לוח בקרה ראשי",
  adminSub: "ניהול חלון הראווה של הארקייד",
  adminOpen: "ניהול",
  pin: "הצמד ל-#1",
  pinned: "מוצמד #1",
  unpin: "בטל הצמדה",
  feature: "⭐ הצג במומלצים",
  unfeature: "הסר ממומלצים",
  unpublish: "הסר פרסום",
  confirmUnpublish: (n) => `להסיר את "${n}" מהארקייד?`,
  needsMigration: "הפעולה תעבוד אחרי הרצת עדכון מסד הנתונים",
  done: "עודכן ✓",
  failed: "הפעולה נכשלה",
  featured: "מומלצים",
  empty: "עדיין אין יצירות שפורסמו",
  pinnedBadge: "בחירת העורך",
};

const en: CommunityCopy = {
  launched: (n) => `🎉 "${n}" is live! Your creation is now in the Arcade`,
  notified: (n) => (n === 1 ? "🔔 1 follower was notified" : `🔔 ${n} followers were notified`),
  protectLabel: "Protect Creation",
  protectedGame: "Protected game",
  protectedTip: "The creator protected this creation, so it can't be remixed",
  bio: "About",
  editBio: "Edit bio",
  bioPlaceholder: "A few words about you and what you love to make…",
  save: "Save",
  cancel: "Cancel",
  bioSaved: "Bio saved ✨",
  bioNotStored: "Your bio will be saved once the database is updated",
  backToArcade: "← Arcade",
  copyLink: "Copy profile link",
  linkCopied: "Profile link copied",
  viewProfile: "Creator page",
  notFound: "We couldn't find this creator",
  adminTitle: "Super admin",
  adminSub: "Manage the Arcade showcase",
  adminOpen: "Admin",
  pin: "Pin as #1",
  pinned: "Pinned #1",
  unpin: "Unpin",
  feature: "⭐ Feature",
  unfeature: "Unfeature",
  unpublish: "Unpublish",
  confirmUnpublish: (n) => `Remove "${n}" from the Arcade?`,
  needsMigration: "This works once the database update has run",
  done: "Updated ✓",
  failed: "That didn't work",
  featured: "Featured",
  empty: "No published creations yet",
  pinnedBadge: "Editor's pick",
};

const ar: CommunityCopy = {
  launched: (n) => `🎉 "${n}" أصبح متاحًا! إبداعك الآن في الأركيد`,
  notified: (n) => (n === 1 ? "🔔 تم إشعار متابع واحد" : `🔔 تم إشعار ${n} متابعين`),
  protectLabel: "حماية الإبداع",
  protectedGame: "لعبة محمية",
  protectedTip: "قام المبدع بحماية هذا العمل، لذا لا يمكن عمل ريمكس له",
  bio: "نبذة",
  editBio: "تعديل النبذة",
  bioPlaceholder: "كلمات قليلة عنك وعما تحب صنعه…",
  save: "حفظ",
  cancel: "إلغاء",
  bioSaved: "تم حفظ النبذة ✨",
  bioNotStored: "ستُحفظ النبذة بعد تحديث قاعدة البيانات",
  backToArcade: "→ الأركيد",
  copyLink: "نسخ رابط الملف",
  linkCopied: "تم نسخ رابط الملف",
  viewProfile: "صفحة المبدع",
  notFound: "لم نعثر على هذا المبدع",
  adminTitle: "لوحة المشرف",
  adminSub: "إدارة واجهة الأركيد",
  adminOpen: "إدارة",
  pin: "تثبيت كـ #1",
  pinned: "مثبّت #1",
  unpin: "إلغاء التثبيت",
  feature: "⭐ إبراز",
  unfeature: "إلغاء الإبراز",
  unpublish: "إلغاء النشر",
  confirmUnpublish: (n) => `إزالة "${n}" من الأركيد؟`,
  needsMigration: "سيعمل هذا بعد تشغيل تحديث قاعدة البيانات",
  done: "تم التحديث ✓",
  failed: "لم ينجح ذلك",
  featured: "مختارات",
  empty: "لا توجد إبداعات منشورة بعد",
  pinnedBadge: "اختيار المحرر",
};

const ru: CommunityCopy = {
  launched: (n) => `🎉 «${n}» в эфире! Ваша работа уже в Аркаде`,
  notified: (n) => `🔔 Уведомлено подписчиков: ${n}`,
  protectLabel: "Защитить работу",
  protectedGame: "Защищённая игра",
  protectedTip: "Автор защитил эту работу, ремикс недоступен",
  bio: "Об авторе",
  editBio: "Изменить био",
  bioPlaceholder: "Пара слов о себе и о том, что вы любите создавать…",
  save: "Сохранить",
  cancel: "Отмена",
  bioSaved: "Био сохранено ✨",
  bioNotStored: "Био сохранится после обновления базы данных",
  backToArcade: "← Аркада",
  copyLink: "Копировать ссылку на профиль",
  linkCopied: "Ссылка на профиль скопирована",
  viewProfile: "Страница автора",
  notFound: "Автор не найден",
  adminTitle: "Супер-админ",
  adminSub: "Управление витриной Аркады",
  adminOpen: "Админ",
  pin: "Закрепить #1",
  pinned: "Закреплено #1",
  unpin: "Открепить",
  feature: "⭐ В избранное",
  unfeature: "Убрать из избранного",
  unpublish: "Снять с публикации",
  confirmUnpublish: (n) => `Убрать «${n}» из Аркады?`,
  needsMigration: "Заработает после обновления базы данных",
  done: "Обновлено ✓",
  failed: "Не получилось",
  featured: "Избранное",
  empty: "Пока нет опубликованных работ",
  pinnedBadge: "Выбор редакции",
};

const es: CommunityCopy = {
  launched: (n) => `🎉 ¡"${n}" ya está publicado! Tu creación ya está en el Arcade`,
  notified: (n) => (n === 1 ? "🔔 Se avisó a 1 seguidor" : `🔔 Se avisó a ${n} seguidores`),
  protectLabel: "Proteger creación",
  protectedGame: "Juego protegido",
  protectedTip: "El creador protegió esta creación, así que no se puede remezclar",
  bio: "Acerca de",
  editBio: "Editar bio",
  bioPlaceholder: "Unas palabras sobre ti y lo que te encanta crear…",
  save: "Guardar",
  cancel: "Cancelar",
  bioSaved: "Bio guardada ✨",
  bioNotStored: "Tu bio se guardará cuando se actualice la base de datos",
  backToArcade: "← Arcade",
  copyLink: "Copiar enlace del perfil",
  linkCopied: "Enlace del perfil copiado",
  viewProfile: "Página del creador",
  notFound: "No encontramos a este creador",
  adminTitle: "Superadmin",
  adminSub: "Gestiona el escaparate del Arcade",
  adminOpen: "Admin",
  pin: "Fijar como #1",
  pinned: "Fijado #1",
  unpin: "Quitar fijado",
  feature: "⭐ Destacar",
  unfeature: "Quitar destacado",
  unpublish: "Despublicar",
  confirmUnpublish: (n) => `¿Quitar "${n}" del Arcade?`,
  needsMigration: "Funcionará cuando se ejecute la actualización de la base de datos",
  done: "Actualizado ✓",
  failed: "No funcionó",
  featured: "Destacados",
  empty: "Aún no hay creaciones publicadas",
  pinnedBadge: "Selección del editor",
};

export const COMMUNITY_COPY: Record<Lang, CommunityCopy> = localized({ he, en, ar, ru, es });
export const communityCopy = (lang: Lang): CommunityCopy => COMMUNITY_COPY[lang] ?? en;
