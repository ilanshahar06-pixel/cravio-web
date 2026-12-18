// Version Time Machine and offline safeguard, in Cravio's five languages.

export type TmLang = "he" | "en" | "ar" | "ru" | "es";

type TmCopy = {
  title: string;
  open: string;
  hint: string;
  now: string;
  justNow: string;
  peek: string;
  restore: string;
  restoring: string;
  restored: string;
  confirm: string;
  empty: string;
  checkpoint: string;
  favorite: string;
  close: string;
  offline: string;
  offlineSend: string;
  backOnline: string;
  draftRestored: string;
};

export const TM_COPY: Record<TmLang, TmCopy> = {
  he: {
    title: "מכונת הזמן",
    open: "⏳ מכונת זמן",
    hint: "גרור את המחוון כדי להציץ בכל גרסה. שום דבר לא משתנה עד שתלחץ על שחזור.",
    now: "עכשיו",
    justNow: "הרגע",
    peek: "הצצה בלבד · הגרסה הנוכחית לא השתנתה",
    restore: "חזור לגרסה זו",
    restoring: "משחזר…",
    restored: "חזרת בזמן! הגרסה הקודמת נשמרה בהיסטוריה ✨",
    confirm: "לחזור לגרסה הזו? הגרסה הנוכחית תישמר בהיסטוריה, כך שתמיד אפשר לחזור אליה.",
    empty: "עוד אין גרסאות קודמות. כל בנייה תוסיף נקודת עצירה כאן.",
    checkpoint: "נקודת עצירה",
    favorite: "מועדפת",
    close: "סגור",
    offline: "אין חיבור לאינטרנט – הפרומפט שלך שמור בבטחה",
    offlineSend: "אין חיבור כרגע. הפרומפט נשמר ותוכל לשלוח אותו כשהחיבור יחזור.",
    backOnline: "החיבור חזר! ⚡",
    draftRestored: "הפרומפט ששמרנו לך חזר לתיבה",
  },
  en: {
    title: "Time Machine",
    open: "⏳ Time machine",
    hint: "Drag the slider to peek at any version. Nothing changes until you press restore.",
    now: "Now",
    justNow: "just now",
    peek: "Peek only · your current version is unchanged",
    restore: "Restore this version",
    restoring: "Restoring…",
    restored: "Back in time! The previous version is saved in history ✨",
    confirm:
      "Go back to this version? The current one is kept in history, so you can always return.",
    empty: "No earlier versions yet. Every build adds a checkpoint here.",
    checkpoint: "Checkpoint",
    favorite: "Favorite",
    close: "Close",
    offline: "No internet connection – your prompt is saved safely",
    offlineSend: "You're offline. Your prompt is saved; send it when the connection is back.",
    backOnline: "You're back online! ⚡",
    draftRestored: "Your saved prompt is back in the box",
  },
  ar: {
    title: "آلة الزمن",
    open: "⏳ آلة الزمن",
    hint: "اسحب المؤشر لإلقاء نظرة على أي إصدار. لا شيء يتغير حتى تضغط على الاستعادة.",
    now: "الآن",
    justNow: "الآن",
    peek: "معاينة فقط · إصدارك الحالي لم يتغير",
    restore: "العودة إلى هذا الإصدار",
    restoring: "جارٍ الاستعادة…",
    restored: "عدت بالزمن! الإصدار السابق محفوظ في السجل ✨",
    confirm: "العودة إلى هذا الإصدار؟ سيُحفظ الإصدار الحالي في السجل لتعود إليه متى شئت.",
    empty: "لا توجد إصدارات سابقة بعد. كل بناء يضيف نقطة حفظ هنا.",
    checkpoint: "نقطة حفظ",
    favorite: "مفضّل",
    close: "إغلاق",
    offline: "لا يوجد اتصال بالإنترنت – طلبك محفوظ بأمان",
    offlineSend: "أنت غير متصل. طلبك محفوظ؛ أرسله عند عودة الاتصال.",
    backOnline: "عاد الاتصال! ⚡",
    draftRestored: "طلبك المحفوظ عاد إلى المربع",
  },
  ru: {
    title: "Машина времени",
    open: "⏳ Машина времени",
    hint: "Перетащите ползунок, чтобы заглянуть в любую версию. Ничего не меняется, пока вы не нажмёте «восстановить».",
    now: "Сейчас",
    justNow: "только что",
    peek: "Только просмотр · текущая версия не изменилась",
    restore: "Вернуть эту версию",
    restoring: "Восстанавливаем…",
    restored: "Назад во времени! Прежняя версия сохранена в истории ✨",
    confirm:
      "Вернуться к этой версии? Текущая сохранится в истории, и к ней всегда можно вернуться.",
    empty: "Пока нет прошлых версий. Каждая сборка добавляет сюда точку.",
    checkpoint: "Точка сохранения",
    favorite: "Избранное",
    close: "Закрыть",
    offline: "Нет подключения к интернету – ваш запрос надёжно сохранён",
    offlineSend: "Нет сети. Запрос сохранён — отправьте его, когда связь вернётся.",
    backOnline: "Связь восстановлена! ⚡",
    draftRestored: "Сохранённый запрос снова в поле",
  },
  es: {
    title: "Máquina del tiempo",
    open: "⏳ Máquina del tiempo",
    hint: "Arrastra el control para ver cualquier versión. Nada cambia hasta que pulses restaurar.",
    now: "Ahora",
    justNow: "justo ahora",
    peek: "Solo vista previa · tu versión actual no cambió",
    restore: "Volver a esta versión",
    restoring: "Restaurando…",
    restored: "¡Viaje en el tiempo! La versión anterior queda guardada en el historial ✨",
    confirm:
      "¿Volver a esta versión? La actual se guarda en el historial para que siempre puedas regresar.",
    empty: "Aún no hay versiones anteriores. Cada creación añade aquí un punto de control.",
    checkpoint: "Punto de control",
    favorite: "Favorita",
    close: "Cerrar",
    offline: "Sin conexión a internet – tu prompt está guardado a salvo",
    offlineSend: "Estás sin conexión. Tu prompt está guardado; envíalo cuando vuelva la conexión.",
    backOnline: "¡Conexión recuperada! ⚡",
    draftRestored: "Tu prompt guardado volvió al cuadro",
  },
};

export function tmCopy(lang: string): TmCopy {
  return TM_COPY[(lang in TM_COPY ? lang : "he") as TmLang];
}
