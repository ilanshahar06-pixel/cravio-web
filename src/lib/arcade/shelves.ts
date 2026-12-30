// The Arcade's calm layout: shelves of 2–3 cards on the main screen, and sub-screens inside the
// Arcade ("View all" for a shelf, the weekly challenge, the Hall of Fame), chosen by ?view=.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { ARCADE_CATEGORIES, weeklyTop5, type ArcadeCategory, type ArcadeGame } from "@/lib/arcade-catalog";

/** Cards a shelf shows on the main screen (all of them are on its "View all" screen). */
export const SHELF_PREVIEW = 3;

export type CommunityLike = { id: string; category: string };
export type ShelfItem<C extends CommunityLike> = { kind: "game"; game: ArcadeGame } | { kind: "community"; item: C };
export type ShelfId = "featured" | `cat:${ArcadeCategory}` | "community" | "favorites";
export type Shelf<C extends CommunityLike> = { id: ShelfId; items: ShelfItem<C>[] };

export const itemKey = (it: ShelfItem<CommunityLike>) => (it.kind === "game" ? `g:${it.game.id}` : `p:${it.item.id}`);

/**
 * The main screen's shelves, in order: this week's picks (flagship, featured creations, then the
 * week's top games), community creations, one per Arcade category that has games, and favorites
 * (only when something is hearted). A shelf with nothing in it is left out.
 */
export function buildShelves<C extends CommunityLike>(o: {
  games: readonly ArcadeGame[];
  community: readonly C[];
  featuredIds?: readonly string[];
  /** Hearted catalog game ids and hearted community creation ids. */
  likedGames?: ReadonlySet<string>;
  likedCommunity?: ReadonlySet<string>;
}): Shelf<C>[] {
  const featured = new Set(o.featuredIds ?? []);
  const seen = new Set<string>();
  const pick: ShelfItem<C>[] = [];
  const add = (it: ShelfItem<C>) => {
    const k = itemKey(it);
    if (!seen.has(k)) { seen.add(k); pick.push(it); }
  };
  for (const g of o.games) if (g.flagship) add({ kind: "game", game: g });
  for (const c of o.community) if (featured.has(c.id)) add({ kind: "community", item: c });
  for (const g of weeklyTop5([...o.games])) add({ kind: "game", game: g });

  const shelves: Shelf<C>[] = [{ id: "featured", items: pick }];
  // Community creations right after the week's picks. Featured creations first, otherwise as
  // listed (newest first from the server).
  const community = [...o.community].sort((a, b) => Number(featured.has(b.id)) - Number(featured.has(a.id)));
  shelves.push({ id: "community", items: community.map((item) => ({ kind: "community" as const, item })) });
  for (const cat of ARCADE_CATEGORIES) {
    shelves.push({ id: `cat:${cat}`, items: o.games.filter((g) => g.category === cat).map((game) => ({ kind: "game" as const, game })) });
  }
  shelves.push({
    id: "favorites",
    items: [
      ...o.games.filter((g) => o.likedGames?.has(g.id)).map((game) => ({ kind: "game" as const, game })),
      ...o.community.filter((c) => o.likedCommunity?.has(c.id)).map((item) => ({ kind: "community" as const, item })),
    ],
  });
  return shelves.filter((s) => s.items.length > 0);
}

/** What a shelf shows on the main screen. */
export const shelfPreview = <C extends CommunityLike>(s: Shelf<C>, n = SHELF_PREVIEW): ShelfItem<C>[] => s.items.slice(0, Math.max(0, n));

/** A sub-screen of the Arcade: a whole shelf, the weekly challenge or the Hall of Fame. */
export type ArcadeView = { kind: "shelf"; id: ShelfId } | { kind: "challenge" } | { kind: "hall" };

export function parseArcadeView(v: unknown): ArcadeView | null {
  if (v === "challenge" || v === "hall") return { kind: v };
  if (v === "featured" || v === "community" || v === "favorites") return { kind: "shelf", id: v };
  if (typeof v === "string" && v.startsWith("cat:") && (ARCADE_CATEGORIES as readonly string[]).includes(v.slice(4))) return { kind: "shelf", id: v as ShelfId };
  return null;
}

export const viewParam = (v: ArcadeView): string => (v.kind === "shelf" ? v.id : v.kind);

/** The shelf a sub-screen shows, or null when it is (now) empty or unknown. */
export const findShelf = <C extends CommunityLike>(shelves: readonly Shelf<C>[], id: ShelfId): Shelf<C> | null => shelves.find((s) => s.id === id) ?? null;

/** Search or a filter replaces the shelves with plain results. */
export const searchActive = (q: string, tag: unknown, cat: string) => q.trim().length > 0 || tag != null || cat !== "all";

export type ShelfCopy = {
  featured: string;
  community: string;
  challenges: string;
  viewAll: string;
  backToArcade: string;
  weekly: string;
  weeklySub: string;
  hall: string;
  filters: string;
  results: string;
  clear: string;
  loading: string;
};

export const SHELF_COPY: Record<Lang, ShelfCopy> = localized({
  he: { featured: "מומלצים השבוע", community: "יצירות הקהילה", challenges: "אתגרים ומובילים", viewAll: "הצג הכל", backToArcade: "חזרה לארקייד", weekly: "אתגר השבוע", weeklySub: "משחק אחד, שבוע אחד, מקום ראשון אחד", hall: "היכל התהילה", filters: "סינון", results: "תוצאות", clear: "ניקוי", loading: "טוען משחקים…" },
  en: { featured: "Picks of the week", community: "Community creations", challenges: "Challenges & leaders", viewAll: "View all", backToArcade: "Back to Arcade", weekly: "Weekly challenge", weeklySub: "One game, one week, one winner", hall: "Hall of Fame", filters: "Filters", results: "Results", clear: "Clear", loading: "Loading games…" },
  ar: { featured: "مختارات الأسبوع", community: "إبداعات المجتمع", challenges: "التحديات والمتصدرون", viewAll: "عرض الكل", backToArcade: "العودة إلى الأركيد", weekly: "تحدي الأسبوع", weeklySub: "لعبة واحدة، أسبوع واحد، فائز واحد", hall: "قاعة المشاهير", filters: "تصفية", results: "النتائج", clear: "مسح", loading: "جارٍ تحميل الألعاب…" },
  ru: { featured: "Выбор недели", community: "Творения сообщества", challenges: "Челленджи и лидеры", viewAll: "Показать все", backToArcade: "Назад в аркаду", weekly: "Челлендж недели", weeklySub: "Одна игра, одна неделя, один победитель", hall: "Зал славы", filters: "Фильтры", results: "Результаты", clear: "Сбросить", loading: "Загружаем игры…" },
  es: { featured: "Destacados de la semana", community: "Creaciones de la comunidad", challenges: "Retos y líderes", viewAll: "Ver todo", backToArcade: "Volver al Arcade", weekly: "Reto de la semana", weeklySub: "Un juego, una semana, un ganador", hall: "Salón de la Fama", filters: "Filtros", results: "Resultados", clear: "Borrar", loading: "Cargando juegos…" },
});
