import type { Lang } from "../i18n";
import { localized } from "@/lib/langs";

export type MarkupCopy = {
  button: string;
  title: string;
  pen: string;
  circle: string;
  rect: string;
  arrow: string;
  text: string;
  colors: Record<"red" | "yellow" | "cyan" | "purple", string>;
  undo: string;
  clear: string;
  cancel: string;
  save: string;
  download: string;
  textPlaceholder: string;
  addText: string;
  saved: string;
  loadFailed: string;
  hint: string;
};

export type PlanCopy = {
  chip: string;
  /** The same, short enough for a phone's prompt bar. */
  chipShort: string;
  chipTip: string;
  planning: string;
  title: string;
  roadmap: string;
  questions: string;
  approve: string;
  back: string;
  free: string;
  failed: string;
  tooShort: string;
  planLabel: string;
  answersLabel: string;
  other: string;
};

const markup: Record<Lang, MarkupCopy> = localized({
  he: {
    button: "✏️ צייר וסמן",
    title: "צייר וסמן על התמונה",
    pen: "עט",
    circle: "עיגול",
    rect: "מלבן",
    arrow: "חץ",
    text: "הערה",
    colors: { red: "אדום", yellow: "צהוב", cyan: "טורקיז", purple: "סגול" },
    undo: "בטל",
    clear: "נקה הכל",
    cancel: "ביטול",
    save: "שמור וצרף",
    download: "הורדה",
    textPlaceholder: "כתבו הערה…",
    addText: "הוסף",
    saved: "הסימונים נשמרו בתמונה ✨",
    loadFailed: "לא הצלחנו לפתוח את התמונה",
    hint: "סמנו מה לשנות — קרביו יראה את הסימונים",
  },
  en: {
    button: "✏️ Draw & mark",
    title: "Draw and mark on the image",
    pen: "Pen",
    circle: "Circle",
    rect: "Box",
    arrow: "Arrow",
    text: "Note",
    colors: { red: "Red", yellow: "Yellow", cyan: "Cyan", purple: "Purple" },
    undo: "Undo",
    clear: "Clear all",
    cancel: "Cancel",
    save: "Save & attach",
    download: "Download",
    textPlaceholder: "Write a note…",
    addText: "Add",
    saved: "Marks saved into the image ✨",
    loadFailed: "Couldn't open this image",
    hint: "Mark what to change — Cravio will see your marks",
  },
  ar: {
    button: "✏️ ارسم وعلّم",
    title: "ارسم وعلّم على الصورة",
    pen: "قلم",
    circle: "دائرة",
    rect: "مستطيل",
    arrow: "سهم",
    text: "ملاحظة",
    colors: { red: "أحمر", yellow: "أصفر", cyan: "سماوي", purple: "بنفسجي" },
    undo: "تراجع",
    clear: "مسح الكل",
    cancel: "إلغاء",
    save: "احفظ وأرفق",
    download: "تنزيل",
    textPlaceholder: "اكتب ملاحظة…",
    addText: "إضافة",
    saved: "تم حفظ العلامات في الصورة ✨",
    loadFailed: "تعذّر فتح الصورة",
    hint: "علّم ما يجب تغييره — سيرى Cravio علاماتك",
  },
  ru: {
    button: "✏️ Рисовать и отмечать",
    title: "Рисуйте и отмечайте на изображении",
    pen: "Перо",
    circle: "Круг",
    rect: "Рамка",
    arrow: "Стрелка",
    text: "Заметка",
    colors: { red: "Красный", yellow: "Жёлтый", cyan: "Бирюзовый", purple: "Фиолетовый" },
    undo: "Отменить",
    clear: "Очистить всё",
    cancel: "Отмена",
    save: "Сохранить и прикрепить",
    download: "Скачать",
    textPlaceholder: "Напишите заметку…",
    addText: "Добавить",
    saved: "Пометки сохранены в изображении ✨",
    loadFailed: "Не удалось открыть изображение",
    hint: "Отметьте, что изменить — Cravio увидит пометки",
  },
  es: {
    button: "✏️ Dibujar y marcar",
    title: "Dibuja y marca sobre la imagen",
    pen: "Lápiz",
    circle: "Círculo",
    rect: "Recuadro",
    arrow: "Flecha",
    text: "Nota",
    colors: { red: "Rojo", yellow: "Amarillo", cyan: "Cian", purple: "Morado" },
    undo: "Deshacer",
    clear: "Borrar todo",
    cancel: "Cancelar",
    save: "Guardar y adjuntar",
    download: "Descargar",
    textPlaceholder: "Escribe una nota…",
    addText: "Añadir",
    saved: "Marcas guardadas en la imagen ✨",
    loadFailed: "No se pudo abrir la imagen",
    hint: "Marca lo que hay que cambiar — Cravio verá tus marcas",
  },
});

const plan: Record<Lang, PlanCopy> = localized({
  he: {
    chip: "🎯 תכנון",
    chipShort: "🎯 תכנון",
    chipTip: "קודם תוכנית, אחר כך בנייה · 0 קרדיטים",
    planning: "קרביו מתכנן…",
    title: "תוכנית הבנייה",
    roadmap: "מפת הדרכים",
    questions: "כמה שאלות קצרות",
    approve: "🚀 אשר והתחל לבנות!",
    back: "חזור לעריכה",
    free: "0 קרדיטים",
    failed: "לא הצלחנו להכין תוכנית. נסו שוב",
    tooShort: "תארו קצת יותר מה לבנות",
    planLabel: "תוכנית מאושרת:",
    answersLabel: "תשובות:",
    other: "אחר",
  },
  en: {
    chip: "🎯 Plan first",
    chipShort: "🎯 Plan",
    chipTip: "Plan first, then build · 0 credits",
    planning: "Cravio is planning…",
    title: "Build plan",
    roadmap: "Roadmap",
    questions: "A few quick questions",
    approve: "🚀 Approve & start building!",
    back: "Back to editing",
    free: "0 credits",
    failed: "Couldn't make a plan. Try again",
    tooShort: "Describe a bit more of what to build",
    planLabel: "Approved plan:",
    answersLabel: "Answers:",
    other: "Other",
  },
  ar: {
    chip: "🎯 خطّط أولًا",
    chipShort: "🎯 خطة",
    chipTip: "الخطة أولًا ثم البناء · 0 رصيد",
    planning: "Cravio يخطّط…",
    title: "خطة البناء",
    roadmap: "خريطة الطريق",
    questions: "بعض الأسئلة السريعة",
    approve: "🚀 وافق وابدأ البناء!",
    back: "العودة للتعديل",
    free: "0 رصيد",
    failed: "تعذّر إعداد خطة. حاول مجددًا",
    tooShort: "صِف بتفصيل أكثر ما تريد بناءه",
    planLabel: "الخطة المعتمدة:",
    answersLabel: "الإجابات:",
    other: "أخرى",
  },
  ru: {
    chip: "🎯 Сначала план",
    chipShort: "🎯 План",
    chipTip: "Сначала план, потом сборка · 0 кредитов",
    planning: "Cravio составляет план…",
    title: "План сборки",
    roadmap: "Дорожная карта",
    questions: "Пара быстрых вопросов",
    approve: "🚀 Одобрить и начать сборку!",
    back: "Вернуться к правке",
    free: "0 кредитов",
    failed: "Не удалось составить план. Попробуйте ещё раз",
    tooShort: "Опишите чуть подробнее, что построить",
    planLabel: "Утверждённый план:",
    answersLabel: "Ответы:",
    other: "Другое",
  },
  es: {
    chip: "🎯 Planear primero",
    chipShort: "🎯 Plan",
    chipTip: "Primero el plan, luego la construcción · 0 créditos",
    planning: "Cravio está planeando…",
    title: "Plan de construcción",
    roadmap: "Hoja de ruta",
    questions: "Unas preguntas rápidas",
    approve: "🚀 ¡Aprobar y empezar a construir!",
    back: "Volver a editar",
    free: "0 créditos",
    failed: "No se pudo crear un plan. Inténtalo de nuevo",
    tooShort: "Describe un poco más lo que quieres construir",
    planLabel: "Plan aprobado:",
    answersLabel: "Respuestas:",
    other: "Otro",
  },
});

export const MARKUP_COPY = markup;
export const PLAN_COPY = plan;
export const markupCopy = (lang: Lang): MarkupCopy => markup[lang] ?? markup.en;
export const planCopy = (lang: Lang): PlanCopy => plan[lang] ?? plan.en;
