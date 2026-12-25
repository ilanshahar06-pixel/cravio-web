import type { Lang } from "../i18n";
import type { GuardIssueCode } from "./guard";
import { localized } from "@/lib/langs";

export type SplitCopy = {
  /** The view switcher's accessible name. */
  views: string;
  resize: string;
  preview: string;
  code: string;
  /** The build stream (writing) view. */
  stream: string;
  streamTitle: string;
  streamEmpty: string;
  building: string;
  queued: string;
  tabs: { html: string; css: string; js: string; full: string };
  copy: string;
  copied: string;
  edit: string;
  editPro: string;
  viewOnly: string;
  editInFull: string;
  empty: string;
  cancel: string;
  saveRebuild: string;
  saving: string;
  saved: string;
  unchanged: string;
  lines: (n: string) => string;
  guardOk: string;
  guardTitle: string;
  autoFix: string;
  fixed: string;
  saveAnyway: string;
  issues: Record<GuardIssueCode, (detail: string) => string>;
  unread: (n: number) => string;
};

const he: SplitCopy = {
  views: "תצוגות הבונה",
  resize: "גרירה לשינוי רוחב החלוניות",
  preview: "תצוגה",
  code: "קוד",
  stream: "כתיבה",
  streamTitle: "מה בנינו עד עכשיו",
  streamEmpty: "כתבו למטה מה לבנות, ו-Cravio יתחיל מיד. כל בקשה ותשובה יופיעו כאן.",
  building: "בונה עכשיו…",
  queued: "בתור",
  tabs: { html: "HTML", css: "CSS", js: "JavaScript", full: "קוד מלא" },
  copy: "העתק",
  copied: "הקוד הועתק ✓",
  edit: "עריכת קוד",
  editPro: "עריכת קוד 👑",
  viewOnly: "צפייה בלבד",
  editInFull: 'העריכה נעשית בלשונית "קוד מלא"',
  empty: "אין עדיין קוד בחלק הזה",
  cancel: "ביטול",
  saveRebuild: "שמירה ובנייה מחדש",
  saving: "שומר…",
  saved: "הקוד נשמר והתצוגה התעדכנה ✨",
  unchanged: "לא היה מה לשמור, הקוד זהה",
  lines: (n) => `${n} שורות`,
  guardOk: "Smart Code Guard: הקוד תקין",
  guardTitle: "Smart Code Guard מצא בעיה",
  autoFix: "תיקון אוטומטי",
  fixed: "תוקן ✓ בדקו ושמרו",
  saveAnyway: "לשמור בכל זאת",
  issues: {
    unclosedScript: () => "חסרה תגית </script> לסגירת הסקריפט",
    unclosedStyle: () => "חסרה תגית </style> לסגירת העיצוב",
    brokenTag: (d) => `התגית ${d} לא נסגרה ב-">"`,
    unclosedTag: (d) => `תגיות שלא נסגרו: ${d}`,
    cssBraces: (d) => `סוגריים מסולסלים לא מאוזנים ב-CSS (${d})`,
    jsBrackets: (d) => `סוגריים לא מאוזנים ב-JavaScript (${d})`,
    badJson: (d) => `JSON לא תקין: ${d}`,
  },
  unread: (n) => `${n} הודעות חדשות`,
};

const en: SplitCopy = {
  views: "Builder views",
  resize: "Drag to resize the panes",
  preview: "Preview",
  code: "Code",
  stream: "Chat",
  streamTitle: "What we built so far",
  streamEmpty:
    "Write below what to build and Cravio starts right away. Every request and reply shows here.",
  building: "Building now…",
  queued: "Queued",
  tabs: { html: "HTML", css: "CSS", js: "JavaScript", full: "Full Code" },
  copy: "Copy",
  copied: "Code copied ✓",
  edit: "Edit code",
  editPro: "Edit Code 👑",
  viewOnly: "View only",
  editInFull: 'Editing happens in the "Full Code" tab',
  empty: "No code in this part yet",
  cancel: "Cancel",
  saveRebuild: "Save & Rebuild",
  saving: "Saving…",
  saved: "Code saved and the preview refreshed ✨",
  unchanged: "Nothing to save, the code is the same",
  lines: (n) => `${n} lines`,
  guardOk: "Smart Code Guard: the code looks good",
  guardTitle: "Smart Code Guard found a problem",
  autoFix: "Auto-fix",
  fixed: "Fixed ✓ check it and save",
  saveAnyway: "Save anyway",
  issues: {
    unclosedScript: () => "A </script> tag is missing to close the script",
    unclosedStyle: () => "A </style> tag is missing to close the styles",
    brokenTag: (d) => `The tag ${d} never reaches its ">"`,
    unclosedTag: (d) => `Tags left open: ${d}`,
    cssBraces: (d) => `Unbalanced CSS braces (${d})`,
    jsBrackets: (d) => `Unbalanced JavaScript brackets (${d})`,
    badJson: (d) => `Invalid JSON: ${d}`,
  },
  unread: (n) => `${n} new messages`,
};

const ar: SplitCopy = {
  views: "عروض البنّاء",
  resize: "اسحب لتغيير عرض الأجزاء",
  preview: "معاينة",
  code: "كود",
  stream: "المحادثة",
  streamTitle: "ما بنيناه حتى الآن",
  streamEmpty: "اكتب في الأسفل ما تريد بناءه وسيبدأ Cravio فورًا. كل طلب ورد يظهر هنا.",
  building: "جارٍ البناء الآن…",
  queued: "في الانتظار",
  tabs: { html: "HTML", css: "CSS", js: "JavaScript", full: "الكود الكامل" },
  copy: "نسخ",
  copied: "تم نسخ الكود ✓",
  edit: "تعديل الكود",
  editPro: "تعديل الكود 👑",
  viewOnly: "للعرض فقط",
  editInFull: 'التعديل يتم في تبويب "الكود الكامل"',
  empty: "لا يوجد كود في هذا الجزء بعد",
  cancel: "إلغاء",
  saveRebuild: "حفظ وإعادة البناء",
  saving: "جارٍ الحفظ…",
  saved: "تم حفظ الكود وتحديث المعاينة ✨",
  unchanged: "لا شيء للحفظ، الكود كما هو",
  lines: (n) => `${n} سطر`,
  guardOk: "Smart Code Guard: الكود سليم",
  guardTitle: "Smart Code Guard وجد مشكلة",
  autoFix: "إصلاح تلقائي",
  fixed: "تم الإصلاح ✓ راجعه واحفظ",
  saveAnyway: "احفظ على أي حال",
  issues: {
    unclosedScript: () => "ينقص وسم </script> لإغلاق السكربت",
    unclosedStyle: () => "ينقص وسم </style> لإغلاق التنسيق",
    brokenTag: (d) => `الوسم ${d} لا يُغلق بـ ">"`,
    unclosedTag: (d) => `وسوم غير مغلقة: ${d}`,
    cssBraces: (d) => `أقواس CSS غير متوازنة (${d})`,
    jsBrackets: (d) => `أقواس JavaScript غير متوازنة (${d})`,
    badJson: (d) => `JSON غير صالح: ${d}`,
  },
  unread: (n) => `${n} رسائل جديدة`,
};

const ru: SplitCopy = {
  views: "Режимы конструктора",
  resize: "Перетащите, чтобы изменить ширину панелей",
  preview: "Превью",
  code: "Код",
  stream: "Чат",
  streamTitle: "Что уже построено",
  streamEmpty:
    "Напишите внизу, что построить, и Cravio сразу начнёт. Все запросы и ответы появятся здесь.",
  building: "Строю…",
  queued: "В очереди",
  tabs: { html: "HTML", css: "CSS", js: "JavaScript", full: "Весь код" },
  copy: "Копировать",
  copied: "Код скопирован ✓",
  edit: "Редактировать код",
  editPro: "Редактировать код 👑",
  viewOnly: "Только просмотр",
  editInFull: "Редактирование — во вкладке «Весь код»",
  empty: "В этой части пока нет кода",
  cancel: "Отмена",
  saveRebuild: "Сохранить и пересобрать",
  saving: "Сохраняем…",
  saved: "Код сохранён, превью обновлено ✨",
  unchanged: "Нечего сохранять, код не изменился",
  lines: (n) => `${n} строк`,
  guardOk: "Smart Code Guard: код в порядке",
  guardTitle: "Smart Code Guard нашёл проблему",
  autoFix: "Автоисправление",
  fixed: "Исправлено ✓ проверьте и сохраните",
  saveAnyway: "Всё равно сохранить",
  issues: {
    unclosedScript: () => "Не хватает </script>, чтобы закрыть скрипт",
    unclosedStyle: () => "Не хватает </style>, чтобы закрыть стили",
    brokenTag: (d) => `Тег ${d} не закрыт символом ">"`,
    unclosedTag: (d) => `Незакрытые теги: ${d}`,
    cssBraces: (d) => `Несбалансированные скобки CSS (${d})`,
    jsBrackets: (d) => `Несбалансированные скобки JavaScript (${d})`,
    badJson: (d) => `Некорректный JSON: ${d}`,
  },
  unread: (n) => `Новых сообщений: ${n}`,
};

const es: SplitCopy = {
  views: "Vistas del constructor",
  resize: "Arrastra para cambiar el ancho de los paneles",
  preview: "Vista",
  code: "Código",
  stream: "Chat",
  streamTitle: "Lo que hemos construido",
  streamEmpty:
    "Escribe abajo qué construir y Cravio empieza al instante. Cada petición y respuesta aparece aquí.",
  building: "Construyendo…",
  queued: "En cola",
  tabs: { html: "HTML", css: "CSS", js: "JavaScript", full: "Código completo" },
  copy: "Copiar",
  copied: "Código copiado ✓",
  edit: "Editar código",
  editPro: "Editar código 👑",
  viewOnly: "Solo lectura",
  editInFull: 'La edición se hace en la pestaña "Código completo"',
  empty: "Todavía no hay código en esta parte",
  cancel: "Cancelar",
  saveRebuild: "Guardar y reconstruir",
  saving: "Guardando…",
  saved: "Código guardado y vista previa actualizada ✨",
  unchanged: "Nada que guardar, el código es el mismo",
  lines: (n) => `${n} líneas`,
  guardOk: "Smart Code Guard: el código está bien",
  guardTitle: "Smart Code Guard encontró un problema",
  autoFix: "Arreglo automático",
  fixed: "Arreglado ✓ revísalo y guarda",
  saveAnyway: "Guardar de todos modos",
  issues: {
    unclosedScript: () => "Falta la etiqueta </script> que cierra el script",
    unclosedStyle: () => "Falta la etiqueta </style> que cierra los estilos",
    brokenTag: (d) => `La etiqueta ${d} nunca llega a su ">"`,
    unclosedTag: (d) => `Etiquetas sin cerrar: ${d}`,
    cssBraces: (d) => `Llaves de CSS desequilibradas (${d})`,
    jsBrackets: (d) => `Paréntesis de JavaScript desequilibrados (${d})`,
    badJson: (d) => `JSON no válido: ${d}`,
  },
  unread: (n) => `${n} mensajes nuevos`,
};

export const SPLIT_COPY: Record<Lang, SplitCopy> = localized({ he, en, ar, ru, es });
export const splitCopy = (lang: Lang): SplitCopy => SPLIT_COPY[lang] ?? en;
