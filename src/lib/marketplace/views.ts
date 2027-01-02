// Marketplace views: the three tabs (Discover / My items / My listings) and the client-side sort.
// Only data the marketplace already has: no new fields, no ratings.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import type { Listing, MarketCategory } from "./rules";

export const MARKET_TABS = ["discover", "mine", "manage"] as const;
export type MarketTab = (typeof MARKET_TABS)[number];
export const isMarketTab = (v: unknown): v is MarketTab => typeof v === "string" && (MARKET_TABS as readonly string[]).includes(v);

export const MARKET_SORTS = ["newest", "priceAsc", "priceDesc", "freeFirst"] as const;
export type MarketSort = (typeof MARKET_SORTS)[number];
export const isMarketSort = (v: unknown): v is MarketSort => typeof v === "string" && (MARKET_SORTS as readonly string[]).includes(v);

const time = (iso: string) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
};

/** A sorted copy (never the original); ties fall back to newest first, then id, so the order is stable. */
export function sortListings<T extends Pick<Listing, "id" | "priceCents" | "createdAt">>(list: readonly T[], sort: MarketSort): T[] {
  const newest = (a: T, b: T) => time(b.createdAt) - time(a.createdAt) || a.id.localeCompare(b.id);
  const price = (l: T) => Math.max(0, Number.isFinite(l.priceCents) ? l.priceCents : 0);
  const by: Record<MarketSort, (a: T, b: T) => number> = {
    newest,
    priceAsc: (a, b) => price(a) - price(b) || newest(a, b),
    priceDesc: (a, b) => price(b) - price(a) || newest(a, b),
    freeFirst: (a, b) => Number(price(a) > 0) - Number(price(b) > 0) || newest(a, b),
  };
  return [...list].sort(by[sort]);
}

/** A listing the person manages: their own, in any state. */
export type SellerListing = Listing & {
  /** Shown in the marketplace (published and approved). */
  visible: boolean;
  /** Waiting for a moderator, or taken down by one: the seller can't show it themselves. */
  review: "none" | "pending" | "removed";
};

/**
 * "My items": what the person got (claimed or bought) plus what they sell, from the listings
 * already loaded. Their own hidden listings come from the management list. One entry per listing.
 */
export function myProducts(published: readonly Listing[], ownedIds: ReadonlySet<string>, userId: string | null | undefined, sellerListings: readonly Listing[] = []): Listing[] {
  const out = new Map<string, Listing>();
  for (const l of published) if (ownedIds.has(l.id) || (!!userId && l.sellerId === userId)) out.set(l.id, l);
  for (const l of sellerListings) if (!!userId && l.sellerId === userId && !out.has(l.id)) out.set(l.id, l);
  return [...out.values()];
}

/** The tab's list after category, search and sort. */
export function listingsForTab<T extends Listing>(list: readonly T[], cat: MarketCategory | "all", q: string, sort: MarketSort): T[] {
  const s = q.trim().toLowerCase();
  const hit = list
    .filter((l) => cat === "all" || l.category === cat)
    .filter((l) => !s || l.title.toLowerCase().includes(s) || l.description.toLowerCase().includes(s) || l.sellerName.toLowerCase().includes(s));
  return sortListings(hit, sort);
}

/** What the server may say about a seller's change; anything else reads as "unavailable". */
export type ManageError = "underReview" | "notReady" | "title" | "description" | "price" | "verifiedOnly" | "notFound" | "failed" | "safety";

export function manageErrorCode(message: string | null | undefined): ManageError {
  const m = (message ?? "").trim();
  if (m === "MARKET_NOT_READY" || m === "notReady") return "notReady";
  if (m === "SAFETY_BLOCKED") return "safety";
  return (["underReview", "title", "description", "price", "verifiedOnly", "notFound"] as const).find((k) => k === m) ?? "failed";
}

export type MarketViewCopy = {
  tabs: Record<MarketTab, string>;
  sortLabel: string;
  sorts: Record<MarketSort, string>;
  signInFor: string;
  signIn: string;
  mineEmpty: string;
  manageEmpty: string;
  edit: string;
  save: string;
  cancel: string;
  hide: string;
  show: string;
  hidden: string;
  live: string;
  pending: string;
  removed: string;
  saved: string;
  hiddenToast: string;
  shownToast: string;
  underReview: string;
  safety: string;
};

export const MARKET_VIEW_COPY: Record<Lang, MarketViewCopy> = localized({
  he: {
    tabs: { discover: "גלה", mine: "המוצרים שלי", manage: "הניהול שלי" },
    sortLabel: "מיון", sorts: { newest: "חדשים", priceAsc: "מחיר: נמוך לגבוה", priceDesc: "מחיר: גבוה לנמוך", freeFirst: "חינם קודם" },
    signInFor: "התחברו כדי לראות את המוצרים שלכם.", signIn: "התחברות", mineEmpty: "עוד אין לכם מוצרים. מה שתקבלו או תפרסמו יופיע כאן.", manageEmpty: "עוד לא פרסמתם פריטים בשוק.",
    edit: "עריכה", save: "שמירה", cancel: "ביטול", hide: "הסתרה", show: "הצגה", hidden: "מוסתר", live: "מוצג בשוק", pending: "בבדיקה", removed: "הוסר על ידי הצוות",
    saved: "נשמר", hiddenToast: "הפריט הוסתר מהשוק", shownToast: "הפריט מוצג שוב בשוק",
    underReview: "הפריט בבדיקה של הצוות, ויוצג אחרי האישור.", safety: "התוכן לא עבר את בדיקת הבטיחות.",
  },
  en: {
    tabs: { discover: "Discover", mine: "My items", manage: "My listings" },
    sortLabel: "Sort", sorts: { newest: "Newest", priceAsc: "Price: low to high", priceDesc: "Price: high to low", freeFirst: "Free first" },
    signInFor: "Sign in to see your items.", signIn: "Sign in", mineEmpty: "No items yet. What you get or publish shows up here.", manageEmpty: "You haven't listed anything yet.",
    edit: "Edit", save: "Save", cancel: "Cancel", hide: "Hide", show: "Show", hidden: "Hidden", live: "Live", pending: "In review", removed: "Removed by the team",
    saved: "Saved", hiddenToast: "Hidden from the marketplace", shownToast: "Shown in the marketplace again",
    underReview: "This item is being reviewed by the team and will show once approved.", safety: "This content didn't pass the safety check.",
  },
  ar: {
    tabs: { discover: "اكتشف", mine: "منتجاتي", manage: "إدارتي" },
    sortLabel: "ترتيب", sorts: { newest: "الأحدث", priceAsc: "السعر: من الأقل للأعلى", priceDesc: "السعر: من الأعلى للأقل", freeFirst: "المجاني أولاً" },
    signInFor: "سجّل الدخول لرؤية منتجاتك.", signIn: "تسجيل الدخول", mineEmpty: "لا توجد منتجات بعد. ما تحصل عليه أو تنشره يظهر هنا.", manageEmpty: "لم تنشر أي عنصر بعد.",
    edit: "تعديل", save: "حفظ", cancel: "إلغاء", hide: "إخفاء", show: "إظهار", hidden: "مخفي", live: "معروض", pending: "قيد المراجعة", removed: "أزاله الفريق",
    saved: "تم الحفظ", hiddenToast: "تم إخفاء العنصر من السوق", shownToast: "العنصر معروض في السوق مجدداً",
    underReview: "العنصر قيد مراجعة الفريق وسيظهر بعد الموافقة.", safety: "لم يجتز المحتوى فحص الأمان.",
  },
  ru: {
    tabs: { discover: "Обзор", mine: "Мои товары", manage: "Мои публикации" },
    sortLabel: "Сортировка", sorts: { newest: "Новые", priceAsc: "Цена: по возрастанию", priceDesc: "Цена: по убыванию", freeFirst: "Сначала бесплатные" },
    signInFor: "Войдите, чтобы увидеть свои товары.", signIn: "Войти", mineEmpty: "Пока нет товаров. Полученное или опубликованное появится здесь.", manageEmpty: "Вы ещё ничего не опубликовали.",
    edit: "Изменить", save: "Сохранить", cancel: "Отмена", hide: "Скрыть", show: "Показать", hidden: "Скрыто", live: "В маркете", pending: "На проверке", removed: "Удалено командой",
    saved: "Сохранено", hiddenToast: "Скрыто из маркета", shownToast: "Снова показано в маркете",
    underReview: "Команда проверяет этот товар; он появится после одобрения.", safety: "Контент не прошёл проверку безопасности.",
  },
  es: {
    tabs: { discover: "Descubrir", mine: "Mis productos", manage: "Mi gestión" },
    sortLabel: "Ordenar", sorts: { newest: "Más nuevos", priceAsc: "Precio: menor a mayor", priceDesc: "Precio: mayor a menor", freeFirst: "Gratis primero" },
    signInFor: "Inicia sesión para ver tus productos.", signIn: "Iniciar sesión", mineEmpty: "Aún no tienes productos. Lo que obtengas o publiques aparecerá aquí.", manageEmpty: "Aún no has publicado nada.",
    edit: "Editar", save: "Guardar", cancel: "Cancelar", hide: "Ocultar", show: "Mostrar", hidden: "Oculto", live: "Publicado", pending: "En revisión", removed: "Retirado por el equipo",
    saved: "Guardado", hiddenToast: "Ocultado del marketplace", shownToast: "Visible de nuevo en el marketplace",
    underReview: "El equipo está revisando este producto; se mostrará cuando se apruebe.", safety: "El contenido no pasó la revisión de seguridad.",
  },
});
