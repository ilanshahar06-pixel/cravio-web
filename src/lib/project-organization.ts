// My Creations organization, kept on this device: folders, which folder each creation is in,
// pinned creations, the sort order and the grid/list view. Pure functions plus a small store.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const ORG_KEY = "cravio_project_org";
export const ORG_EVENT = "cravio:project-org";
export const MAX_FOLDERS = 20;
export const MAX_FOLDER_NAME = 40;
const MAX_PINS = 200;

export type PresetFolder = "games" | "websites" | "drafts";
export type Folder = { id: string; name?: string; preset?: PresetFolder };
export type SortMode = "pinned-first" | "newest" | "oldest" | "name";
export const SORT_MODES: readonly SortMode[] = ["pinned-first", "newest", "oldest", "name"];
export type ViewMode = "grid" | "list";
export type OrgFilter = "all" | "pinned" | `folder:${string}`;
export type OrgState = {
  folders: Folder[];
  /** Creation id → folder id. */
  assign: Record<string, string>;
  pinned: string[];
  sort: SortMode;
  view: ViewMode;
};

const PRESETS: PresetFolder[] = ["games", "websites", "drafts"];
export const defaultOrg = (): OrgState => ({ folders: PRESETS.map((p) => ({ id: p, preset: p })), assign: {}, pinned: [], sort: "pinned-first", view: "grid" });

const cleanName = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, MAX_FOLDER_NAME) : "");
const isId = (s: unknown): s is string => typeof s === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(s);

/** Reads the saved state; anything malformed falls back to the defaults, never throws. */
export function readOrg(store: Pick<Storage, "getItem"> | null | undefined): OrgState {
  const d = defaultOrg();
  if (!store) return d;
  try {
    const raw = JSON.parse(store.getItem(ORG_KEY) ?? "null") as Partial<OrgState> | null;
    if (!raw || typeof raw !== "object") return d;
    const folders: Folder[] = [];
    for (const f of Array.isArray(raw.folders) ? raw.folders : []) {
      if (!f || !isId(f.id) || folders.some((x) => x.id === f.id)) continue;
      if (f.preset && PRESETS.includes(f.preset)) folders.push({ id: f.id, preset: f.preset });
      else if (cleanName(f.name)) folders.push({ id: f.id, name: cleanName(f.name) });
      if (folders.length >= MAX_FOLDERS) break;
    }
    const ids = new Set(folders.map((f) => f.id));
    const assign: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw.assign && typeof raw.assign === "object" ? raw.assign : {})) if (isId(k) && isId(v) && ids.has(v)) assign[k] = v;
    const pinned = [...new Set((Array.isArray(raw.pinned) ? raw.pinned : []).filter(isId))].slice(0, MAX_PINS);
    return {
      folders: Array.isArray(raw.folders) ? folders : d.folders,
      assign,
      pinned,
      sort: SORT_MODES.includes(raw.sort as SortMode) ? (raw.sort as SortMode) : d.sort,
      view: raw.view === "list" ? "list" : "grid",
    };
  } catch {
    return d;
  }
}

export const isPinned = (s: OrgState, id: string) => s.pinned.includes(id);
export const folderOf = (s: OrgState, id: string) => s.assign[id] ?? null;

export function togglePin(s: OrgState, id: string): OrgState {
  if (!isId(id)) return s;
  return { ...s, pinned: isPinned(s, id) ? s.pinned.filter((p) => p !== id) : [id, ...s.pinned].slice(0, MAX_PINS) };
}

/** Moves a creation into a folder (null: out of every folder). */
export function moveTo(s: OrgState, id: string, folderId: string | null): OrgState {
  if (!isId(id)) return s;
  const assign = { ...s.assign };
  if (folderId && s.folders.some((f) => f.id === folderId)) assign[id] = folderId;
  else delete assign[id];
  return { ...s, assign };
}

export type AddFolderResult = { state: OrgState; id: string | null; problem: "empty" | "duplicate" | "full" | null };

/** Adds a named folder; names are unique (ignoring case), including the translated presets. */
export function addFolder(s: OrgState, name: string, existingLabels: readonly string[] = [], makeId = () => `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`): AddFolderResult {
  const n = cleanName(name);
  if (!n) return { state: s, id: null, problem: "empty" };
  if (s.folders.length >= MAX_FOLDERS) return { state: s, id: null, problem: "full" };
  const taken = new Set([...existingLabels, ...s.folders.map((f) => f.name ?? "")].map((x) => x.toLocaleLowerCase()));
  if (taken.has(n.toLocaleLowerCase())) return { state: s, id: null, problem: "duplicate" };
  const id = makeId();
  return { state: { ...s, folders: [...s.folders, { id, name: n }] }, id, problem: null };
}

/** Removes a folder; its creations simply leave it (nothing is deleted). */
export function removeFolder(s: OrgState, folderId: string): OrgState {
  const assign = Object.fromEntries(Object.entries(s.assign).filter(([, f]) => f !== folderId));
  return { ...s, folders: s.folders.filter((f) => f.id !== folderId), assign };
}

/** Forgets creations that no longer exist (deleted elsewhere). */
export function pruneOrg(s: OrgState, existing: readonly string[]): OrgState {
  const keep = new Set(existing);
  const pinned = s.pinned.filter((p) => keep.has(p));
  const assign = Object.fromEntries(Object.entries(s.assign).filter(([k]) => keep.has(k)));
  if (pinned.length === s.pinned.length && Object.keys(assign).length === Object.keys(s.assign).length) return s;
  return { ...s, pinned, assign };
}

export type Organizable = { id: string; updated_at: string };

/** Filters then sorts. "pinned-first": pinned creations (newest first), then the rest (newest first). */
export function organize<T extends Organizable>(items: readonly T[], s: OrgState, filter: OrgFilter, nameOf: (t: T) => string, locale = "en"): T[] {
  const list = items.filter((p) =>
    filter === "all" ? true : filter === "pinned" ? isPinned(s, p.id) : folderOf(s, p.id) === filter.slice("folder:".length),
  );
  const time = (p: T) => Date.parse(p.updated_at) || 0;
  const newest = (a: T, b: T) => time(b) - time(a) || a.id.localeCompare(b.id);
  const cmp: Record<SortMode, (a: T, b: T) => number> = {
    newest,
    oldest: (a, b) => -newest(a, b),
    name: (a, b) => nameOf(a).localeCompare(nameOf(b), locale, { sensitivity: "base", numeric: true }) || newest(a, b),
    "pinned-first": (a, b) => Number(isPinned(s, b.id)) - Number(isPinned(s, a.id)) || newest(a, b),
  };
  return [...list].sort(cmp[s.sort]);
}

export type OrgCopy = {
  all: string;
  pinned: string;
  addFolder: string;
  folderName: string;
  create: string;
  cancel: string;
  presets: Record<PresetFolder, string>;
  sort: string;
  sorts: Record<SortMode, string>;
  grid: string;
  list: string;
  pin: string;
  unpin: string;
  pinnedBadge: string;
  moveTo: string;
  noFolder: string;
  emptyFolder: string;
  emptyPinned: string;
  problems: Record<"empty" | "duplicate" | "full", string>;
  removeFolder: string;
  filters: string;
};

export const ORG_COPY: Record<Lang, OrgCopy> = localized({
  he: {
    all: "הכול", pinned: "נעוצים", addFolder: "תיקייה", folderName: "שם התיקייה", create: "יצירה", cancel: "ביטול",
    presets: { games: "משחקים", websites: "אתרים", drafts: "טיוטות" },
    sort: "מיון", sorts: { "pinned-first": "נעוצים קודם", newest: "החדשים ביותר", oldest: "הישנים ביותר", name: "לפי שם" },
    grid: "רשת", list: "רשימה", pin: "נעץ למעלה", unpin: "בטל נעיצה", pinnedBadge: "נעוץ", moveTo: "העבר לתיקייה", noFolder: "בלי תיקייה",
    emptyFolder: "התיקייה ריקה. העבירו אליה יצירה מתפריט שלוש הנקודות.", emptyPinned: "עוד אין יצירות נעוצות.",
    problems: { empty: "תנו לתיקייה שם", duplicate: "כבר יש תיקייה בשם הזה", full: "אפשר עד 20 תיקיות" },
    removeFolder: "מחק תיקייה", filters: "סינון היצירות",
  },
  en: {
    all: "All", pinned: "Pinned", addFolder: "Folder", folderName: "Folder name", create: "Create", cancel: "Cancel",
    presets: { games: "Games", websites: "Websites", drafts: "Drafts" },
    sort: "Sort", sorts: { "pinned-first": "Pinned first", newest: "Newest", oldest: "Oldest", name: "Name" },
    grid: "Grid", list: "List", pin: "Pin to top", unpin: "Unpin", pinnedBadge: "Pinned", moveTo: "Move to folder", noFolder: "No folder",
    emptyFolder: "This folder is empty. Move a creation here from its ⋯ menu.", emptyPinned: "No pinned creations yet.",
    problems: { empty: "Give the folder a name", duplicate: "A folder with that name already exists", full: "Up to 20 folders" },
    removeFolder: "Delete folder", filters: "Filter creations",
  },
  ar: {
    all: "الكل", pinned: "المثبّتة", addFolder: "مجلد", folderName: "اسم المجلد", create: "إنشاء", cancel: "إلغاء",
    presets: { games: "ألعاب", websites: "مواقع", drafts: "مسودات" },
    sort: "ترتيب", sorts: { "pinned-first": "المثبّتة أولًا", newest: "الأحدث", oldest: "الأقدم", name: "الاسم" },
    grid: "شبكة", list: "قائمة", pin: "تثبيت في الأعلى", unpin: "إلغاء التثبيت", pinnedBadge: "مثبّت", moveTo: "نقل إلى مجلد", noFolder: "بلا مجلد",
    emptyFolder: "هذا المجلد فارغ. انقل إبداعًا إليه من قائمة ⋯.", emptyPinned: "لا توجد إبداعات مثبّتة بعد.",
    problems: { empty: "أعطِ المجلد اسمًا", duplicate: "يوجد مجلد بهذا الاسم", full: "حتى 20 مجلدًا" },
    removeFolder: "حذف المجلد", filters: "تصفية الإبداعات",
  },
  ru: {
    all: "Все", pinned: "Закреплённые", addFolder: "Папка", folderName: "Название папки", create: "Создать", cancel: "Отмена",
    presets: { games: "Игры", websites: "Сайты", drafts: "Черновики" },
    sort: "Сортировка", sorts: { "pinned-first": "Сначала закреплённые", newest: "Сначала новые", oldest: "Сначала старые", name: "По названию" },
    grid: "Сетка", list: "Список", pin: "Закрепить", unpin: "Открепить", pinnedBadge: "Закреплено", moveTo: "Переместить в папку", noFolder: "Без папки",
    emptyFolder: "Папка пуста. Переместите сюда работу через меню ⋯.", emptyPinned: "Пока нет закреплённых работ.",
    problems: { empty: "Назовите папку", duplicate: "Папка с таким названием уже есть", full: "Не больше 20 папок" },
    removeFolder: "Удалить папку", filters: "Фильтр работ",
  },
  es: {
    all: "Todo", pinned: "Fijadas", addFolder: "Carpeta", folderName: "Nombre de la carpeta", create: "Crear", cancel: "Cancelar",
    presets: { games: "Juegos", websites: "Sitios web", drafts: "Borradores" },
    sort: "Ordenar", sorts: { "pinned-first": "Fijadas primero", newest: "Más recientes", oldest: "Más antiguas", name: "Nombre" },
    grid: "Cuadrícula", list: "Lista", pin: "Fijar arriba", unpin: "Desfijar", pinnedBadge: "Fijada", moveTo: "Mover a carpeta", noFolder: "Sin carpeta",
    emptyFolder: "Esta carpeta está vacía. Mueve una creación aquí desde su menú ⋯.", emptyPinned: "Aún no hay creaciones fijadas.",
    problems: { empty: "Ponle un nombre a la carpeta", duplicate: "Ya existe una carpeta con ese nombre", full: "Hasta 20 carpetas" },
    removeFolder: "Eliminar carpeta", filters: "Filtrar creaciones",
  },
});

export const folderLabel = (f: Folder, c: OrgCopy) => (f.preset ? c.presets[f.preset] : (f.name ?? ""));
