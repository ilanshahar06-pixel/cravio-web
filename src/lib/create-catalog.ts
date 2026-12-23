// The "Create new creation" window: its categories, the templates in each, search, and copy.
// Pure and tested; the window itself is CreateCreationModal.

import { PRESETS, STUDIO_LABELS, type Canvas, type Lang, type StudioId } from "./studios";

type Text = Record<Lang, string>;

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
};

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

/** Every template, grouped into the window's categories. */
export const CREATE_ITEMS: CreateItem[] = [
  ...PRESETS.map((p): CreateItem => ({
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
  promptLabel: string;
  promptPlaceholder: string;
  build: string;
  building: string;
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
};

export const CREATE_COPY: Record<Lang, CreateCopy> = {
  he: {
    title: "יצירה חדשה", sub: "בחרו תבנית או פשוט כתבו מה לבנות", close: "סגירה", search: "חיפוש תבנית…",
    categories: { all: "הכל", games: "🎮 משחקים", apps: "📱 אפליקציות", dashboards: "📊 דשבורדים", studio: "🎬 סטודיו", custom: "✨ מותאם אישית" },
    promptLabel: "בנייה מהירה", promptPlaceholder: "תארו את הרעיון, למשל: משחק חלל עם אויבים ובוסים…", build: "בנה ⚡", building: "פותח…",
    noResults: "לא נמצאה תבנית. אפשר לבנות את זה ישר מהרעיון:", useAsPrompt: "בנה את \"{q}\" עם AI", failed: "היצירה נכשלה",
    customTitle: "גודל משלכם", customHint: "בין {min} ל-{max} פיקסלים", width: "רוחב", height: "גובה", kind: "סוג יצירה", createCustom: "צור", customName: "מידה מותאמת {w}×{h}",
  },
  en: {
    title: "New creation", sub: "Pick a template or just type what to build", close: "Close", search: "Search templates…",
    categories: { all: "All", games: "🎮 Games", apps: "📱 Apps", dashboards: "📊 Dashboards", studio: "🎬 Studio", custom: "✨ Custom" },
    promptLabel: "Fast build", promptPlaceholder: "Describe your idea, e.g. a space shooter with enemies and bosses…", build: "Build ⚡", building: "Opening…",
    noResults: "No template found. You can build it straight from the idea:", useAsPrompt: "Build \"{q}\" with AI", failed: "Couldn't create it",
    customTitle: "Your own size", customHint: "Between {min} and {max} px", width: "Width", height: "Height", kind: "Creation type", createCustom: "Create", customName: "Custom {w}×{h}",
  },
  ar: {
    title: "إبداع جديد", sub: "اختر قالبًا أو اكتب ما تريد بناءه", close: "إغلاق", search: "ابحث عن قالب…",
    categories: { all: "الكل", games: "🎮 ألعاب", apps: "📱 تطبيقات", dashboards: "📊 لوحات بيانات", studio: "🎬 استوديو", custom: "✨ مخصص" },
    promptLabel: "بناء سريع", promptPlaceholder: "صف فكرتك، مثلًا: لعبة فضاء مع أعداء وزعماء…", build: "ابنِ ⚡", building: "جارٍ الفتح…",
    noResults: "لم يُعثر على قالب. يمكنك البناء مباشرة من الفكرة:", useAsPrompt: "ابنِ \"{q}\" بالذكاء الاصطناعي", failed: "تعذّر الإنشاء",
    customTitle: "مقاس مخصص", customHint: "بين {min} و{max} بكسل", width: "العرض", height: "الارتفاع", kind: "نوع الإبداع", createCustom: "إنشاء", customName: "مقاس مخصص {w}×{h}",
  },
  ru: {
    title: "Новая работа", sub: "Выберите шаблон или просто опишите, что создать", close: "Закрыть", search: "Поиск шаблонов…",
    categories: { all: "Все", games: "🎮 Игры", apps: "📱 Приложения", dashboards: "📊 Дашборды", studio: "🎬 Студия", custom: "✨ Своё" },
    promptLabel: "Быстрая сборка", promptPlaceholder: "Опишите идею, например: космический шутер с врагами и боссами…", build: "Собрать ⚡", building: "Открываем…",
    noResults: "Шаблон не найден. Можно собрать прямо из идеи:", useAsPrompt: "Собрать «{q}» с ИИ", failed: "Не удалось создать",
    customTitle: "Свой размер", customHint: "От {min} до {max} пикс.", width: "Ширина", height: "Высота", kind: "Тип работы", createCustom: "Создать", customName: "Свой размер {w}×{h}",
  },
  es: {
    title: "Nueva creación", sub: "Elige una plantilla o escribe qué construir", close: "Cerrar", search: "Buscar plantillas…",
    categories: { all: "Todo", games: "🎮 Juegos", apps: "📱 Apps", dashboards: "📊 Paneles", studio: "🎬 Estudio", custom: "✨ Personalizado" },
    promptLabel: "Creación rápida", promptPlaceholder: "Describe tu idea, p. ej.: un shooter espacial con enemigos y jefes…", build: "Construir ⚡", building: "Abriendo…",
    noResults: "No hay plantilla. Puedes construirlo directamente desde la idea:", useAsPrompt: "Construir «{q}» con IA", failed: "No se pudo crear",
    customTitle: "Tu propio tamaño", customHint: "Entre {min} y {max} px", width: "Ancho", height: "Alto", kind: "Tipo de creación", createCustom: "Crear", customName: "Personalizado {w}×{h}",
  },
};
export const createCopy = (lang: string): CreateCopy => CREATE_COPY[lang as Lang] ?? CREATE_COPY.en;
