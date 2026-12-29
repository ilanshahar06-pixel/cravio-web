// Creator Collections & Featured Picks: pure rules (validation, slugs, ordering, ownership).
// Server functions and the database enforce the same rules; these are shared and tested.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const COLLECTION_TITLE_MAX = 60;
export const COLLECTION_DESC_MAX = 280;
export const MAX_COLLECTIONS = 20;
export const MAX_COLLECTION_ITEMS = 50;
export const FEATURED_SHELF_MAX = 3;

const CONTROL = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;

/** Plain text: no tags, no control or direction characters, single spaces. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.normalize("NFKC").replace(/<[^>]*>/g, " ").replace(CONTROL, "").replace(/\s+/g, " ").trim().slice(0, max).trim();
}

export type TitleProblem = "empty" | "long" | null;
export function collectionTitleProblem(v: unknown): TitleProblem {
  const raw = typeof v === "string" ? v.normalize("NFKC").replace(/<[^>]*>/g, " ").replace(CONTROL, "").replace(/\s+/g, " ").trim() : "";
  if (raw.length < 1) return "empty";
  if (raw.length > COLLECTION_TITLE_MAX) return "long";
  return null;
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
export const isCollectionSlug = (v: unknown): v is string => typeof v === "string" && SLUG_RE.test(v);

/** URL-safe slug from a title. Titles with no Latin letters or digits (Hebrew, Arabic…) become "collection". */
export function slugify(title: string): string {
  const s = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return s || "collection";
}

/** The first free slug among `base`, `base-2`, `base-3`… for this owner. */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const s = `${base}-${i}`;
    if (!used.has(s)) return s;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/**
 * The items a creator may put in a collection: their own published creations only, each once, in
 * the order given, at most MAX_COLLECTION_ITEMS. Returns rows ready to insert.
 */
export function normalizeItems(collectionId: string, projectIds: readonly string[], allowed: ReadonlySet<string>): { collection_id: string; project_id: string; position: number }[] {
  const seen = new Set<string>();
  const out: { collection_id: string; project_id: string; position: number }[] = [];
  for (const id of projectIds) {
    if (seen.has(id) || !allowed.has(id)) continue;
    seen.add(id);
    out.push({ collection_id: collectionId, project_id: id, position: out.length });
    if (out.length >= MAX_COLLECTION_ITEMS) break;
  }
  return out;
}

/** Moves one entry up (-1) or down (+1) in a list, without leaving it. */
export function moveItem<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Only the owner edits a collection (staff curate the featured flag through their own action). */
export const canEditCollection = (viewerId: string | null | undefined, ownerId: string): boolean => !!viewerId && viewerId === ownerId;

export type CollectionRow = { id: string; owner_id: string; title: string; description: string | null; slug: string; is_public: boolean; is_featured: boolean; sort_order: number; updated_at?: string };
export type ItemRow = { collection_id: string; project_id: string; position: number };
export type PublicProject = { id: string; name: string; publish_slug: string | null; thumbnail_url?: string | null; is_published: boolean };

export type CollectionCard = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  slug: string;
  isPublic: boolean;
  isFeatured: boolean;
  sortOrder: number;
  creatorName?: string;
  items: { id: string; name: string; slug: string | null; thumbnail: string | null }[];
};

/**
 * Builds collection cards. Public views keep only published creations (and drop empty collections);
 * the owner's view keeps everything so drafts can still be arranged.
 */
export function assembleCollections(cols: readonly CollectionRow[], items: readonly ItemRow[], projects: readonly PublicProject[], opts: { publicOnly: boolean; names?: ReadonlyMap<string, string> }): CollectionCard[] {
  const proj = new Map(projects.map((p) => [p.id, p]));
  const byCol = new Map<string, ItemRow[]>();
  for (const it of items) byCol.set(it.collection_id, [...(byCol.get(it.collection_id) ?? []), it]);
  const out: CollectionCard[] = [];
  for (const c of cols) {
    if (opts.publicOnly && !c.is_public) continue;
    const list = (byCol.get(c.id) ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((it) => proj.get(it.project_id))
      .filter((p): p is PublicProject => !!p && (!opts.publicOnly || (p.is_published && !!p.publish_slug)))
      .map((p) => ({ id: p.id, name: p.name, slug: p.publish_slug, thumbnail: p.thumbnail_url ?? null }));
    if (opts.publicOnly && !list.length) continue;
    out.push({ id: c.id, ownerId: c.owner_id, title: c.title, description: c.description ?? "", slug: c.slug, isPublic: c.is_public, isFeatured: c.is_featured, sortOrder: c.sort_order, creatorName: opts.names?.get(c.owner_id), items: list });
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
}

/** Featured Picks: featured, public collections by curator order, at most FEATURED_SHELF_MAX. */
export function featuredShelf(cards: readonly CollectionCard[]): CollectionCard[] {
  return cards.filter((c) => c.isFeatured && c.isPublic && c.items.length > 0).slice().sort((a, b) => a.sortOrder - b.sortOrder).slice(0, FEATURED_SHELF_MAX);
}

// ---------- Copy ----------

export type CollectionsCopy = {
  title: string;
  manage: string;
  newCollection: string;
  name: string;
  description: string;
  isPublic: string;
  isPrivate: string;
  pick: string;
  noPublished: string;
  save: string;
  saved: string;
  remove: string;
  confirmRemove: string;
  removed: string;
  moveUp: string;
  moveDown: string;
  empty: string;
  ownerEmpty: string;
  comingSoon: string;
  failed: string;
  close: string;
  count: string;
  featuredTitle: string;
  featuredSub: string;
  by: string;
  curateTitle: string;
  curateHelp: string;
  feature: string;
  unfeature: string;
  curateEmpty: string;
  errors: { title: string; titleLong: string; limit: string; notFound: string };
};

export const COLLECTIONS_COPY: Record<Lang, CollectionsCopy> = localized<CollectionsCopy>({
  en: {
    title: "Collections",
    manage: "Manage collections",
    newCollection: "New collection",
    name: "Name",
    description: "Description (optional)",
    isPublic: "Public",
    isPrivate: "Only me",
    pick: "Published creations in this collection",
    noPublished: "Publish a creation first to add it to a collection.",
    save: "Save",
    saved: "Collection saved",
    remove: "Delete",
    confirmRemove: "Delete the collection “{title}”? Your creations stay as they are.",
    removed: "Collection deleted",
    moveUp: "Move up",
    moveDown: "Move down",
    empty: "No collections yet.",
    ownerEmpty: "Group your published creations into collections, and they'll show here.",
    comingSoon: "Collections are coming soon.",
    failed: "Something went wrong. Please try again.",
    close: "Close",
    count: "{n} creations",
    featuredTitle: "Featured picks",
    featuredSub: "Hand-picked collections from the Cravio team this week",
    by: "by {name}",
    curateTitle: "Featured picks",
    curateHelp: "Featured collections show at the top of the Arcade, in this order (up to 3).",
    feature: "Feature",
    unfeature: "Remove from featured",
    curateEmpty: "No public collections yet.",
    errors: { title: "Give the collection a name.", titleLong: "That name is too long (60 characters max).", limit: "You've reached the limit of 20 collections.", notFound: "That collection no longer exists." },
  },
  he: {
    title: "אוספים",
    manage: "ניהול אוספים",
    newCollection: "אוסף חדש",
    name: "שם",
    description: "תיאור (לא חובה)",
    isPublic: "ציבורי",
    isPrivate: "רק אני",
    pick: "יצירות שפורסמו באוסף הזה",
    noPublished: "פרסמו יצירה קודם כדי להוסיף אותה לאוסף.",
    save: "שמירה",
    saved: "האוסף נשמר",
    remove: "מחיקה",
    confirmRemove: "למחוק את האוסף „{title}”? היצירות עצמן נשארות.",
    removed: "האוסף נמחק",
    moveUp: "למעלה",
    moveDown: "למטה",
    empty: "עוד אין אוספים.",
    ownerEmpty: "קבצו את היצירות שפרסמתם לאוספים, והם יופיעו כאן.",
    comingSoon: "אוספים יגיעו בקרוב.",
    failed: "משהו השתבש. נסו שוב.",
    close: "סגירה",
    count: "{n} יצירות",
    featuredTitle: "הבחירות שלנו",
    featuredSub: "אוספים שצוות קרביו בחר השבוע",
    by: "מאת {name}",
    curateTitle: "הבחירות שלנו",
    curateHelp: "אוספים נבחרים מופיעים בראש הארקייד, בסדר הזה (עד 3).",
    feature: "לבחירות",
    unfeature: "הסרה מהבחירות",
    curateEmpty: "עוד אין אוספים ציבוריים.",
    errors: { title: "תנו שם לאוסף.", titleLong: "השם ארוך מדי (עד 60 תווים).", limit: "הגעתם למגבלה של 20 אוספים.", notFound: "האוסף הזה כבר לא קיים." },
  },
  ar: {
    title: "المجموعات",
    manage: "إدارة المجموعات",
    newCollection: "مجموعة جديدة",
    name: "الاسم",
    description: "الوصف (اختياري)",
    isPublic: "عامة",
    isPrivate: "لي فقط",
    pick: "الإبداعات المنشورة في هذه المجموعة",
    noPublished: "انشر إبداعًا أولًا لتضيفه إلى مجموعة.",
    save: "حفظ",
    saved: "تم حفظ المجموعة",
    remove: "حذف",
    confirmRemove: "حذف المجموعة «{title}»؟ تبقى إبداعاتك كما هي.",
    removed: "تم حذف المجموعة",
    moveUp: "تحريك لأعلى",
    moveDown: "تحريك لأسفل",
    empty: "لا مجموعات بعد.",
    ownerEmpty: "اجمع إبداعاتك المنشورة في مجموعات لتظهر هنا.",
    comingSoon: "المجموعات قادمة قريبًا.",
    failed: "حدث خطأ. حاول مجددًا.",
    close: "إغلاق",
    count: "{n} إبداعات",
    featuredTitle: "اختياراتنا",
    featuredSub: "مجموعات اختارها فريق Cravio هذا الأسبوع",
    by: "بواسطة {name}",
    curateTitle: "اختياراتنا",
    curateHelp: "تظهر المجموعات المختارة أعلى الأركيد بهذا الترتيب (حتى 3).",
    feature: "إضافة للاختيارات",
    unfeature: "إزالة من الاختيارات",
    curateEmpty: "لا مجموعات عامة بعد.",
    errors: { title: "أعطِ المجموعة اسمًا.", titleLong: "الاسم طويل جدًا (60 حرفًا كحد أقصى).", limit: "وصلت إلى حد 20 مجموعة.", notFound: "هذه المجموعة لم تعد موجودة." },
  },
  ru: {
    title: "Подборки",
    manage: "Управление подборками",
    newCollection: "Новая подборка",
    name: "Название",
    description: "Описание (необязательно)",
    isPublic: "Публичная",
    isPrivate: "Только я",
    pick: "Опубликованные работы в подборке",
    noPublished: "Сначала опубликуйте работу, чтобы добавить её в подборку.",
    save: "Сохранить",
    saved: "Подборка сохранена",
    remove: "Удалить",
    confirmRemove: "Удалить подборку «{title}»? Сами работы останутся.",
    removed: "Подборка удалена",
    moveUp: "Выше",
    moveDown: "Ниже",
    empty: "Подборок пока нет.",
    ownerEmpty: "Объединяйте опубликованные работы в подборки — они появятся здесь.",
    comingSoon: "Подборки скоро появятся.",
    failed: "Что-то пошло не так. Попробуйте ещё раз.",
    close: "Закрыть",
    count: "Работ: {n}",
    featuredTitle: "Выбор редакции",
    featuredSub: "Подборки, выбранные командой Cravio на этой неделе",
    by: "автор: {name}",
    curateTitle: "Выбор редакции",
    curateHelp: "Избранные подборки показываются вверху Аркады в этом порядке (до 3).",
    feature: "В избранное",
    unfeature: "Убрать из избранного",
    curateEmpty: "Публичных подборок пока нет.",
    errors: { title: "Дайте подборке название.", titleLong: "Слишком длинное название (до 60 символов).", limit: "Достигнут лимит в 20 подборок.", notFound: "Эта подборка больше не существует." },
  },
  es: {
    title: "Colecciones",
    manage: "Gestionar colecciones",
    newCollection: "Nueva colección",
    name: "Nombre",
    description: "Descripción (opcional)",
    isPublic: "Pública",
    isPrivate: "Solo yo",
    pick: "Creaciones publicadas en esta colección",
    noPublished: "Publica una creación primero para añadirla a una colección.",
    save: "Guardar",
    saved: "Colección guardada",
    remove: "Eliminar",
    confirmRemove: "¿Eliminar la colección «{title}»? Tus creaciones no cambian.",
    removed: "Colección eliminada",
    moveUp: "Subir",
    moveDown: "Bajar",
    empty: "Aún no hay colecciones.",
    ownerEmpty: "Agrupa tus creaciones publicadas en colecciones y aparecerán aquí.",
    comingSoon: "Las colecciones llegarán pronto.",
    failed: "Algo salió mal. Inténtalo de nuevo.",
    close: "Cerrar",
    count: "{n} creaciones",
    featuredTitle: "Selección destacada",
    featuredSub: "Colecciones elegidas por el equipo de Cravio esta semana",
    by: "de {name}",
    curateTitle: "Selección destacada",
    curateHelp: "Las colecciones destacadas aparecen arriba en el Arcade, en este orden (hasta 3).",
    feature: "Destacar",
    unfeature: "Quitar de destacados",
    curateEmpty: "Aún no hay colecciones públicas.",
    errors: { title: "Ponle un nombre a la colección.", titleLong: "El nombre es demasiado largo (máx. 60 caracteres).", limit: "Has llegado al límite de 20 colecciones.", notFound: "Esa colección ya no existe." },
  },
});

export const collectionsCopy = (lang: Lang): CollectionsCopy => COLLECTIONS_COPY[lang] ?? COLLECTIONS_COPY.en;
