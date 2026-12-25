// Arcade search helpers: smart tags that filter by what a game is like, and the last searches,
// kept only on this device. Pure; the page passes localStorage (or nothing on the server).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const SMART_TAGS = ["easy", "hard", "twoPlayer", "trending", "new"] as const;
export type SmartTag = (typeof SMART_TAGS)[number];

export type TaggableGame = {
  id: string;
  category: string;
  difficulty?: number;
  publishedAt?: string | null;
};

const NEW_DAYS = 21;

/** The tags a game earns. `trending` is the set of ids growing fastest this week. */
export function tagsFor(g: TaggableGame, trending: ReadonlySet<string>, now = new Date()): SmartTag[] {
  const out: SmartTag[] = [];
  if (g.difficulty !== undefined && g.difficulty <= 2) out.push("easy");
  if (g.difficulty !== undefined && g.difficulty >= 4) out.push("hard");
  if (g.category === "versus") out.push("twoPlayer");
  if (trending.has(g.id)) out.push("trending");
  if (g.publishedAt) {
    const age = (now.getTime() - new Date(g.publishedAt).getTime()) / 86_400_000;
    if (age >= 0 && age <= NEW_DAYS) out.push("new");
  }
  return out;
}

/** Ids of the n games growing fastest. */
export function trendingIds(games: readonly { id: string; weeklyGrowth: number }[], n = 8): Set<string> {
  return new Set([...games].sort((a, b) => b.weeklyGrowth - a.weeklyGrowth).slice(0, n).map((g) => g.id));
}

export const matchesTag = (g: TaggableGame, tag: SmartTag | null, trending: ReadonlySet<string>, now = new Date()) =>
  !tag || tagsFor(g, trending, now).includes(tag);

// ---------- Recent searches (device only) ----------

export const SEARCH_HISTORY_KEY = "cravio_arcade_searches";
export const MAX_HISTORY = 6;
type Store = Pick<Storage, "getItem" | "setItem"> | null | undefined;

export function readSearchHistory(storage: Store): string[] {
  try {
    const raw = storage?.getItem(SEARCH_HISTORY_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && !!s.trim()).slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

/** Adds a search to the front (no duplicates, any case), keeping the newest few. */
export function pushSearchHistory(term: string, storage: Store): string[] {
  const t = term.trim().replace(/\s+/g, " ").slice(0, 60);
  const prev = readSearchHistory(storage);
  if (t.length < 2) return prev;
  const next = [t, ...prev.filter((s) => s.toLowerCase() !== t.toLowerCase())].slice(0, MAX_HISTORY);
  try {
    storage?.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  return next;
}

export function clearSearchHistory(storage: Store): string[] {
  try {
    storage?.setItem(SEARCH_HISTORY_KEY, "[]");
  } catch {
    /* private mode */
  }
  return [];
}

export type SmartSearchCopy = { tags: string; recent: string; clear: string; names: Record<SmartTag, string> };

export const SMART_SEARCH_COPY: Record<Lang, SmartSearchCopy> = localized({
  he: { tags: "תגיות חכמות", recent: "חיפושים אחרונים", clear: "נקה", names: { easy: "קל", hard: "קשה", twoPlayer: "2 שחקנים", trending: "🔥 חם השבוע", new: "✨ חדש" } },
  en: { tags: "Smart tags", recent: "Recent searches", clear: "Clear", names: { easy: "Easy", hard: "Hard", twoPlayer: "2 players", trending: "🔥 Trending", new: "✨ New" } },
  ar: { tags: "وسوم ذكية", recent: "عمليات البحث الأخيرة", clear: "مسح", names: { easy: "سهل", hard: "صعب", twoPlayer: "لاعبان", trending: "🔥 رائج", new: "✨ جديد" } },
  ru: { tags: "Умные теги", recent: "Недавние запросы", clear: "Очистить", names: { easy: "Легко", hard: "Сложно", twoPlayer: "2 игрока", trending: "🔥 В тренде", new: "✨ Новое" } },
  es: { tags: "Etiquetas inteligentes", recent: "Búsquedas recientes", clear: "Borrar", names: { easy: "Fácil", hard: "Difícil", twoPlayer: "2 jugadores", trending: "🔥 Tendencia", new: "✨ Nuevo" } },
});
