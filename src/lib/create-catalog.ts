// The "Create new creation" window: its categories, the templates in each, search, and copy.
// Pure and tested; the window itself is CreateCreationModal.

import { PRESETS, STUDIO_LABELS, type Canvas, type Lang, type StudioId } from "./studios";

/** A string in every core language (the others fall back to English when read with `pick`). */
import type { Localized } from "@/lib/langs";
import { localized } from "@/lib/langs";
type Text = Localized<string>;

export const CREATE_CATEGORIES = ["all", "games", "apps", "dashboards", "studio", "custom"] as const;
export type CreateCategory = (typeof CREATE_CATEGORIES)[number];

/** One template card. */
export type CreateItem = {
  id: string;
  category: Exclude<CreateCategory, "all" | "custom">;
  studio: StudioId;
  emoji: string;
  accent: string;
  canvas?: Canvas;
  tag?: Text;
  name: Text;
  /** What the AI should make, in English (search and the build request use it). */
  brief: string;
  /** Opens a small chooser before creating (the one presentation template: type and slide count). */
  chooser?: "slides";
};

/** The window opens on Games. */
export const DEFAULT_CREATE_CATEGORY: CreateCategory = "games";

const RESPONSIVE: Text = { he: "רספונסיבי", en: "Responsive", ar: "متجاوب", ru: "Адаптивно", es: "Adaptable" };

/** Dashboards: app templates aimed at data, built in the apps studio. */
const DASHBOARDS: CreateItem[] = [
  {
    id: "dash-analytics", category: "dashboards", studio: "apps", emoji: "📊", accent: "from-cyan-500 to-blue-600", tag: RESPONSIVE,
    name: { he: "דשבורד אנליטיקה", en: "Analytics dashboard", ar: "لوحة تحليلات", ru: "Дашборд аналитики", es: "Panel de analítica" },
    brief: "An analytics dashboard with KPI cards, line and bar charts, date-range filter and a data table",
  },
  {
    id: "dash-sales", category: "dashboards", studio: "apps", emoji: "💰", accent: "from-emerald-500 to-teal-600", tag: RESPONSIVE,
    name: { he: "דשבורד מכירות", en: "Sales dashboard", ar: "لوحة المبيعات", ru: "Дашборд продаж", es: "Panel de ventas" },
    brief: "A sales dashboard with revenue, pipeline stages, top products and monthly targets",
  },
  {
    id: "dash-admin", category: "dashboards", studio: "apps", emoji: "🛠️", accent: "from-violet-500 to-purple-700", tag: RESPONSIVE,
    name: { he: "פאנל ניהול", en: "Admin panel", ar: "لوحة الإدارة", ru: "Админ-панель", es: "Panel de administración" },
    brief: "An admin panel with a sidebar, users table with search and roles, and settings pages",
  },
  {
    id: "dash-tasks", category: "dashboards", studio: "apps", emoji: "✅", accent: "from-pink-500 to-fuchsia-600", tag: RESPONSIVE,
    name: { he: "לוח משימות", en: "Task board", ar: "لوحة المهام", ru: "Доска задач", es: "Tablero de tareas" },
    brief: "A kanban task board with drag and drop columns, labels and due dates",
  },
];

const GAME_IDS = new Set(["game-mobile", "game-arcade"]);

/** The presentation kinds offered in the one presentation template. */
export const SLIDE_TYPES = ["slides-16x9", "slides-pitch", "slides-mobile"] as const;
export type SlideType = (typeof SLIDE_TYPES)[number];
export const SLIDE_COUNTS = [3, 5, 10, 15] as const;
export type SlideCount = (typeof SLIDE_COUNTS)[number];

const SLIDES_WORD: Text = { he: "שקופיות", en: "slides", ar: "شرائح", ru: "слайдов", es: "diapositivas" };

const SLIDES_ITEM: CreateItem = {
  id: "slides",
  category: "studio",
  studio: "slides",
  emoji: "📊",
  accent: "from-orange-500 to-rose-600",
  canvas: { w: 1920, h: 1080 },
  name: { he: "מצגת", en: "Presentation", ar: "عرض تقديمي", ru: "Презентация", es: "Presentación" },
  brief: "An interactive presentation: pitch deck, talk, keynote, mobile slides",
  chooser: "slides",
};

/** The type preset a presentation choice stands on. */
export const slideTypePreset = (type: SlideType) => PRESETS.find((p) => p.id === type)!;

/** What the chosen presentation becomes: its name, size and build request. */
export function slidesChoice(type: SlideType, count: SlideCount) {
  const preset = slideTypePreset(type);
  const name = Object.fromEntries(
    Object.entries(preset.name).map(([l, v]) => [l, `${v} · ${count} ${(SLIDES_WORD as Record<string, string>)[l] ?? SLIDES_WORD.en}`]),
  ) as Text;
  return {
    presetId: preset.id,
    canvas: preset.canvas ?? { w: 1920, h: 1080 },
    name,
    brief: `${preset.brief}, ${count} slides`,
  };
}

/** Every template, grouped into the window's categories. Presentations are one template with a chooser. */
export const CREATE_ITEMS: CreateItem[] = [
  ...PRESETS.filter((p) => p.studio !== "slides").map((p): CreateItem => ({
    id: p.id,
    category: GAME_IDS.has(p.id) ? "games" : p.studio === "apps" ? "apps" : "studio",
    studio: p.studio,
    emoji: p.emoji,
    accent: p.accent,
    ...(p.canvas ? { canvas: p.canvas } : {}),
    ...(p.tag ? { tag: p.tag } : {}),
    name: p.name,
    brief: p.brief,
  })),
  SLIDES_ITEM,
  ...DASHBOARDS,
];

/** Templates in a category that match the search (any language, the brief or the studio name). */
export function filterCreateItems(items: CreateItem[], category: CreateCategory, query: string): CreateItem[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => {
    if (category !== "all" && category !== "custom" && it.category !== category) return false;
    if (!words.length) return true;
    const hay = [...Object.values(it.name), it.brief, it.category, ...Object.values(STUDIO_LABELS[it.studio])].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** A typed idea is long enough to build from directly. */
export const canBuildFromPrompt = (text: string) => text.trim().length >= 3;

/** A short creation name from a typed idea. */
export function nameFromPrompt(text: string): string {
  const line = text.trim().split("\n")[0]!.trim();
  return (line.length > 60 ? `${line.slice(0, 57).trimEnd()}…` : line) || "Creation";
}

export type CreateCopy = {
  title: string;
  sub: string;
  close: string;
  search: string;
  categories: Record<CreateCategory, string>;
  noResults: string;
  useAsPrompt: string;
  failed: string;
  customTitle: string;
  customHint: string;
  width: string;
  height: string;
  kind: string;
  createCustom: string;
  customName: string;
  slidesType: string;
  slidesCount: string;
  slidesStart: string;
  back: string;
};

export const CREATE_COPY: Record<Lang, CreateCopy> = localized({
  he: {
    title: "יצירה חדשה", sub: "בחרו קטגוריה, חפשו ופתחו תבנית", close: "סגירה", search: "חיפוש תבנית…",
    categories: { all: "הכל", games: "🎮 משחקים", apps: "📱 אפליקציות", dashboards: "📊 דשבורדים", studio: "🎬 סטודיו", custom: "✨ מותאם אישית" },
    noResults: "לא נמצאה תבנית. אפשר לבנות את זה ישר מהרעיון:", useAsPrompt: "בנה את \"{q}\" עם AI", failed: "היצירה נכשלה",
    customTitle: "גודל משלכם", customHint: "בין {min} ל-{max} פיקסלים", width: "רוחב", height: "גובה", kind: "סוג יצירה", createCustom: "צור", customName: "מידה מותאמת {w}×{h}",

    slidesType: "סוג מצגת", slidesCount: "מספר שקופיות", slidesStart: "צור מצגת", back: "חזרה",
  },
  en: {
    title: "New creation", sub: "Pick a category, search and open a template", close: "Close", search: "Search templates…",
    categories: { all: "All", games: "🎮 Games", apps: "📱 Apps", dashboards: "📊 Dashboards", studio: "🎬 Studio", custom: "✨ Custom" },
    noResults: "No template found. You can build it straight from the idea:", useAsPrompt: "Build \"{q}\" with AI", failed: "Couldn't create it",
    customTitle: "Your own size", customHint: "Between {min} and {max} px", width: "Width", height: "Height", kind: "Creation type", createCustom: "Create", customName: "Custom {w}×{h}",

    slidesType: "Presentation type", slidesCount: "Number of slides", slidesStart: "Create presentation", back: "Back",
  },
  ar: {
    title: "إبداع جديد", sub: "اختر فئة وابحث وافتح قالبًا", close: "إغلاق", search: "ابحث عن قالب…",
    categories: { all: "الكل", games: "🎮 ألعاب", apps: "📱 تطبيقات", dashboards: "📊 لوحات بيانات", studio: "🎬 استوديو", custom: "✨ مخصص" },
    noResults: "لم يُعثر على قالب. يمكنك البناء مباشرة من الفكرة:", useAsPrompt: "ابنِ \"{q}\" بالذكاء الاصطناعي", failed: "تعذّر الإنشاء",
    customTitle: "مقاس مخصص", customHint: "بين {min} و{max} بكسل", width: "العرض", height: "الارتفاع", kind: "نوع الإبداع", createCustom: "إنشاء", customName: "مقاس مخصص {w}×{h}",

    slidesType: "نوع العرض", slidesCount: "عدد الشرائح", slidesStart: "إنشاء العرض", back: "رجوع",
  },
  ru: {
    title: "Новая работа", sub: "Выберите категорию, найдите и откройте шаблон", close: "Закрыть", search: "Поиск шаблонов…",
    categories: { all: "Все", games: "🎮 Игры", apps: "📱 Приложения", dashboards: "📊 Дашборды", studio: "🎬 Студия", custom: "✨ Своё" },
    noResults: "Шаблон не найден. Можно собрать прямо из идеи:", useAsPrompt: "Собрать «{q}» с ИИ", failed: "Не удалось создать",
    customTitle: "Свой размер", customHint: "От {min} до {max} пикс.", width: "Ширина", height: "Высота", kind: "Тип работы", createCustom: "Создать", customName: "Свой размер {w}×{h}",

    slidesType: "Тип презентации", slidesCount: "Число слайдов", slidesStart: "Создать презентацию", back: "Назад",
  },
  es: {
    title: "Nueva creación", sub: "Elige una categoría, busca y abre una plantilla", close: "Cerrar", search: "Buscar plantillas…",
    categories: { all: "Todo", games: "🎮 Juegos", apps: "📱 Apps", dashboards: "📊 Paneles", studio: "🎬 Estudio", custom: "✨ Personalizado" },
    noResults: "No hay plantilla. Puedes construirlo directamente desde la idea:", useAsPrompt: "Construir «{q}» con IA", failed: "No se pudo crear",
    customTitle: "Tu propio tamaño", customHint: "Entre {min} y {max} px", width: "Ancho", height: "Alto", kind: "Tipo de creación", createCustom: "Crear", customName: "Personalizado {w}×{h}",

    slidesType: "Tipo de presentación", slidesCount: "Número de diapositivas", slidesStart: "Crear presentación", back: "Volver",
  },
});
export const createCopy = (lang: string): CreateCopy => CREATE_COPY[lang as Lang] ?? CREATE_COPY.en;
