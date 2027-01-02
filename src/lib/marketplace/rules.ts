// Verified Creator Marketplace rules. Prices are always the full listed price: no discounts,
// coupons, sales or crossed-out prices anywhere. Paid listings need a verified creator, and paid
// checkout is not open yet, so paid items say so honestly.
import type { Lang } from "@/lib/i18n";
import { langMeta, localized } from "@/lib/langs";

export const MARKET_CATEGORIES = ["template", "kit", "game", "app"] as const;
export type MarketCategory = (typeof MARKET_CATEGORIES)[number];
export const MAX_PRICE_CENTS = 50_000;
/** Paid checkout isn't connected yet; flip when it is. */
export const PAID_CHECKOUT_OPEN = false;

export type Listing = {
  id: string;
  title: string;
  description: string;
  category: MarketCategory;
  priceCents: number;
  cover: string | null;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
  slug: string | null;
  createdAt: string;
};

export const isMarketCategory = (v: unknown): v is MarketCategory => typeof v === "string" && (MARKET_CATEGORIES as readonly string[]).includes(v);

/** The full price, e.g. "$12" or "$4.99"; 0 is "Free". One price, never a discount. */
export function formatListingPrice(cents: number, lang: Lang, free: string): string {
  if (!Number.isFinite(cents) || cents <= 0) return free;
  const usd = Math.round(cents) / 100;
  return new Intl.NumberFormat(langMeta(lang).locale, { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(usd) ? 0 : 2, numberingSystem: "latn" }).format(usd);
}

/** Only verified creators can put a price on a listing. */
export const canSellPaid = (verified: boolean) => verified;

export type ListingDraft = { title: string; description: string; category: string; priceCents: number };
export type ListingProblem = "title" | "description" | "category" | "price" | "verifiedOnly";

/** What's wrong with a listing before it goes live (empty list: ready). */
export function validateListing(d: ListingDraft, sellerVerified: boolean): ListingProblem[] {
  const out: ListingProblem[] = [];
  const t = d.title.trim();
  if (t.length < 2 || t.length > 80) out.push("title");
  if (d.description.length > 1200) out.push("description");
  if (!isMarketCategory(d.category)) out.push("category");
  if (!Number.isInteger(d.priceCents) || d.priceCents < 0 || d.priceCents > MAX_PRICE_CENTS) out.push("price");
  else if (d.priceCents > 0 && !canSellPaid(sellerVerified)) out.push("verifiedOnly");
  return out;
}

/**
 * Changing a listing's price: any whole-cent price in range, and above zero only for a verified
 * creator. A price left as it was is never a problem, so the words can still be edited.
 */
export function editPriceProblem(current: number, next: number, sellerVerified: boolean): "price" | "verifiedOnly" | null {
  if (next === current) return null;
  const p = validateListing({ title: "ok", description: "", category: "app", priceCents: next }, sellerVerified)[0];
  return p === "price" || p === "verifiedOnly" ? p : null;
}

/** A typed price in dollars to cents; NaN when it isn't a number (an emptied box is never "free"). */
export const dollarsToCents = (text: string): number => (text.trim() === "" ? NaN : Math.round(Number(text) * 100));

/** Category filter and search (title, description, seller). Newest first. */
export function filterListings(list: readonly Listing[], cat: MarketCategory | "all", q: string): Listing[] {
  const s = q.trim().toLowerCase();
  return list
    .filter((l) => cat === "all" || l.category === cat)
    .filter((l) => !s || l.title.toLowerCase().includes(s) || l.description.toLowerCase().includes(s) || l.sellerName.toLowerCase().includes(s))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** What the detail sheet offers. A paid listing from an unverified seller is never shown as buyable. */
export function listingAction(l: Pick<Listing, "priceCents" | "sellerVerified">, owned: boolean): "owned" | "getFree" | "checkoutSoon" | "unavailable" {
  if (owned) return "owned";
  if (l.priceCents <= 0) return "getFree";
  if (!l.sellerVerified) return "unavailable";
  return "checkoutSoon"; // until PAID_CHECKOUT_OPEN, paid items never pretend to be buyable
}

/**
 * Who may clone or download a listing's creation: its seller, or someone with an entitlement
 * (claimed for free or bought). Anyone else, signed in or not, is refused.
 */
export function canAccessListing(o: { userId: string | null | undefined; sellerId: string | null | undefined; hasEntitlement: boolean }): boolean {
  if (!o.userId) return false;
  return o.hasEntitlement || (!!o.sellerId && o.sellerId === o.userId);
}

/** What the detail sheet treats as owned: in the library, or your own listing. */
export const ownsListing = (owned: boolean, sellerId: string, userId: string | null | undefined): boolean => owned || (!!userId && sellerId === userId);

/** Every error the marketplace server functions may throw: codes, never database text. */
export type MarketError = ListingProblem | "notReady" | "checkoutSoon" | "alreadyListed" | "notFound" | "notOwned" | "failed";
const MARKET_ERRORS: readonly string[] = ["title", "description", "category", "price", "verifiedOnly", "notReady", "checkoutSoon", "alreadyListed", "notFound", "notOwned", "failed"];

export function marketErrorCode(message: string | null | undefined): MarketError {
  const m = (message ?? "").trim();
  if (m === "MARKET_NOT_READY") return "notReady";
  if (m === "CHECKOUT_SOON") return "checkoutSoon";
  return MARKET_ERRORS.includes(m) ? (m as MarketError) : "failed";
}

/** A database error to a code: a missing table means "opens soon"; nothing technical leaks. */
export function marketDbError(e: { message?: string; code?: string } | null | undefined): MarketError {
  const m = e?.message ?? "";
  if (e?.code === "42P01" || e?.code === "PGRST205" || /does not exist|schema cache|relation/i.test(m)) return "notReady";
  if (/verified/i.test(m)) return "verifiedOnly";
  if (/duplicate|unique/i.test(m)) return "alreadyListed";
  return "failed";
}

export function marketErrorText(code: MarketError, c: MarketCopy): string {
  if (code === "notReady") return c.notReady;
  if (code === "checkoutSoon") return c.checkoutSoonBody;
  if (code === "alreadyListed") return c.alreadyListed;
  if (code === "notOwned") return c.notOwned;
  if (code === "notFound" || code === "failed") return c.unavailable;
  return c.problems[code];
}

export type MarketCopy = {
  title: string;
  subtitle: string;
  search: string;
  all: string;
  categories: Record<MarketCategory, string>;
  free: string;
  verified: string;
  by: string;
  getFree: string;
  owned: string;
  open: string;
  checkoutSoon: string;
  checkoutSoonBody: string;
  unavailable: string;
  alreadyListed: string;
  empty: string;
  emptyBody: string;
  notReady: string;
  sell: string;
  sellTitle: string;
  pick: string;
  pickEmpty: string;
  listingTitle: string;
  description: string;
  category: string;
  price: string;
  priceHint: string;
  verifiedOnly: string;
  publish: string;
  published: string;
  claimed: string;
  cloneToEdit: string;
  cloning: string;
  cloned: string;
  downloadZip: string;
  includesNote: string;
  notOwned: string;
  problems: Record<ListingProblem, string>;
};

export const MARKET_COPY: Record<Lang, MarketCopy> = localized({
  he: {
    title: "מרקט היוצרים",
    subtitle: "תבניות, ערכות, משחקים ואפליקציות מיוצרים מאומתים. מחיר מלא והוגן, בלי מבצעים.",
    search: "חיפוש בשוק…",
    all: "הכל",
    categories: { template: "תבניות", kit: "ערכות", game: "משחקים", app: "אפליקציות" },
    free: "חינם",
    verified: "יוצר מאומת",
    by: "מאת",
    getFree: "קבל בחינם",
    owned: "בבעלותך",
    open: "פתח",
    checkoutSoon: "תשלום יגיע בקרוב",
    checkoutSoonBody: "רכישה בתשלום תיפתח בקרוב. המחיר שמוצג הוא המחיר המלא.",
    unavailable: "לא זמין כרגע",
    alreadyListed: "היצירה הזו כבר נמצאת במרקט",
    empty: "השוק עוד ריק",
    emptyBody: "בקרוב כאן יופיעו יצירות מיוצרים מאומתים.",
    notReady: "המרקט נפתח ממש בקרוב.",
    sell: "מכור יצירה",
    sellTitle: "פרסום בשוק",
    pick: "בחרו יצירה שפורסמה",
    pickEmpty: "קודם פרסמו יצירה, ואז תוכלו להציע אותה בשוק.",
    listingTitle: "שם",
    description: "תיאור",
    category: "קטגוריה",
    price: "מחיר (דולר)",
    priceHint: "0 = חינם. המחיר המלא בלבד.",
    verifiedOnly: "מחיר בתשלום זמין ליוצרים מאומתים בלבד. אפשר לפרסם בחינם.",
    publish: "פרסם בשוק",
    published: "פורסם בשוק ✨",
    claimed: "נוסף לספרייה שלך",
    cloneToEdit: "שכפל לעריכה",
    cloning: "משכפל…",
    cloned: "נוצר עותק לעריכה ✨",
    downloadZip: "הורד ZIP",
    includesNote: "כולל עותק שאפשר לערוך בבילדר שלך + קובץ ZIP להורדה.",
    notOwned: "הפריט הזה לא בספרייה שלך. קבלו אותו קודם כדי לערוך או להוריד.",
    problems: { title: "שם של 2 עד 80 תווים", description: "תיאור עד 1,200 תווים", category: "בחרו קטגוריה", price: "מחיר בין 0 ל-500 דולר", verifiedOnly: "מחיר בתשלום ליוצרים מאומתים בלבד" },
  },
  en: {
    title: "Creator Marketplace",
    subtitle: "Templates, kits, games and apps from verified creators. One fair, full price — no sales.",
    search: "Search the marketplace…",
    all: "All",
    categories: { template: "Templates", kit: "Kits", game: "Games", app: "Apps" },
    free: "Free",
    verified: "Verified creator",
    by: "by",
    getFree: "Get for free",
    owned: "In your library",
    open: "Open",
    checkoutSoon: "Checkout coming soon",
    checkoutSoonBody: "Paid purchases open soon. The price shown is the full price.",
    unavailable: "Not available right now",
    alreadyListed: "This creation is already in the marketplace",
    empty: "The marketplace is empty for now",
    emptyBody: "Creations from verified creators will show up here soon.",
    notReady: "The marketplace opens very soon.",
    sell: "Sell a creation",
    sellTitle: "List on the marketplace",
    pick: "Pick a published creation",
    pickEmpty: "Publish a creation first, then you can list it.",
    listingTitle: "Title",
    description: "Description",
    category: "Category",
    price: "Price (USD)",
    priceHint: "0 = free. Full price only.",
    verifiedOnly: "Paid listings are for verified creators. You can list for free.",
    publish: "List it",
    published: "Listed on the marketplace ✨",
    claimed: "Added to your library",
    cloneToEdit: "Clone to editor",
    cloning: "Cloning…",
    cloned: "Your editable copy is ready ✨",
    downloadZip: "Download ZIP",
    includesNote: "Includes an editable copy in your builder + a downloadable ZIP.",
    notOwned: "This item isn't in your library. Get it first to edit or download it.",
    problems: { title: "A title of 2 to 80 characters", description: "A description up to 1,200 characters", category: "Choose a category", price: "A price from $0 to $500", verifiedOnly: "Paid listings are for verified creators only" },
  },
  ar: {
    title: "سوق المبدعين",
    subtitle: "قوالب وحزم وألعاب وتطبيقات من مبدعين موثّقين. سعر كامل وعادل، بلا تخفيضات.",
    search: "ابحث في السوق…",
    all: "الكل",
    categories: { template: "قوالب", kit: "حزم", game: "ألعاب", app: "تطبيقات" },
    free: "مجاني",
    verified: "مبدع موثّق",
    by: "من",
    getFree: "احصل عليه مجانًا",
    owned: "في مكتبتك",
    open: "افتح",
    checkoutSoon: "الدفع قريبًا",
    checkoutSoonBody: "الشراء المدفوع يُفتح قريبًا. السعر المعروض هو السعر الكامل.",
    unavailable: "غير متاح الآن",
    alreadyListed: "هذا الإبداع موجود بالفعل في السوق",
    empty: "السوق فارغ حاليًا",
    emptyBody: "ستظهر هنا قريبًا إبداعات من مبدعين موثّقين.",
    notReady: "السوق يُفتح قريبًا جدًا.",
    sell: "بِع إبداعًا",
    sellTitle: "اعرض في السوق",
    pick: "اختر إبداعًا منشورًا",
    pickEmpty: "انشر إبداعًا أولًا ثم اعرضه.",
    listingTitle: "العنوان",
    description: "الوصف",
    category: "الفئة",
    price: "السعر (دولار)",
    priceHint: "0 = مجاني. السعر الكامل فقط.",
    verifiedOnly: "العروض المدفوعة للمبدعين الموثّقين. يمكنك العرض مجانًا.",
    publish: "اعرضه",
    published: "عُرض في السوق ✨",
    claimed: "أُضيف إلى مكتبتك",
    cloneToEdit: "انسخ للتحرير",
    cloning: "جارٍ النسخ…",
    cloned: "نسختك القابلة للتحرير جاهزة ✨",
    downloadZip: "تنزيل ZIP",
    includesNote: "يشمل نسخة قابلة للتحرير في المحرّر + ملف ZIP للتنزيل.",
    notOwned: "هذا العنصر ليس في مكتبتك. احصل عليه أولًا لتحريره أو تنزيله.",
    problems: { title: "عنوان من 2 إلى 80 حرفًا", description: "وصف حتى 1,200 حرف", category: "اختر فئة", price: "سعر من 0 إلى 500 دولار", verifiedOnly: "العروض المدفوعة للمبدعين الموثّقين فقط" },
  },
  ru: {
    title: "Маркет авторов",
    subtitle: "Шаблоны, наборы, игры и приложения от проверенных авторов. Одна честная полная цена, без скидок.",
    search: "Поиск по маркету…",
    all: "Все",
    categories: { template: "Шаблоны", kit: "Наборы", game: "Игры", app: "Приложения" },
    free: "Бесплатно",
    verified: "Проверенный автор",
    by: "автор",
    getFree: "Получить бесплатно",
    owned: "В вашей библиотеке",
    open: "Открыть",
    checkoutSoon: "Оплата скоро",
    checkoutSoonBody: "Платные покупки скоро откроются. Указана полная цена.",
    unavailable: "Сейчас недоступно",
    alreadyListed: "Это творение уже есть на маркетплейсе",
    empty: "Маркет пока пуст",
    emptyBody: "Скоро здесь появятся творения проверенных авторов.",
    notReady: "Маркет скоро откроется.",
    sell: "Продать творение",
    sellTitle: "Разместить на маркете",
    pick: "Выберите опубликованное творение",
    pickEmpty: "Сначала опубликуйте творение, затем разместите его.",
    listingTitle: "Название",
    description: "Описание",
    category: "Категория",
    price: "Цена (USD)",
    priceHint: "0 = бесплатно. Только полная цена.",
    verifiedOnly: "Платные предложения — только для проверенных авторов. Можно разместить бесплатно.",
    publish: "Разместить",
    published: "Размещено на маркете ✨",
    claimed: "Добавлено в вашу библиотеку",
    cloneToEdit: "Копия в редактор",
    cloning: "Копируем…",
    cloned: "Ваша копия для редактирования готова ✨",
    downloadZip: "Скачать ZIP",
    includesNote: "Включает копию для редактирования в конструкторе + ZIP для скачивания.",
    notOwned: "Этого нет в вашей библиотеке. Сначала получите, чтобы редактировать или скачать.",
    problems: { title: "Название от 2 до 80 символов", description: "Описание до 1 200 символов", category: "Выберите категорию", price: "Цена от $0 до $500", verifiedOnly: "Платные предложения — только для проверенных авторов" },
  },
  es: {
    title: "Mercado de creadores",
    subtitle: "Plantillas, kits, juegos y apps de creadores verificados. Un precio completo y justo, sin rebajas.",
    search: "Buscar en el mercado…",
    all: "Todo",
    categories: { template: "Plantillas", kit: "Kits", game: "Juegos", app: "Apps" },
    free: "Gratis",
    verified: "Creador verificado",
    by: "de",
    getFree: "Obtener gratis",
    owned: "En tu biblioteca",
    open: "Abrir",
    checkoutSoon: "Pago próximamente",
    checkoutSoonBody: "Las compras de pago abren pronto. El precio mostrado es el precio completo.",
    unavailable: "No disponible ahora",
    alreadyListed: "Esta creación ya está en el mercado",
    empty: "El mercado está vacío por ahora",
    emptyBody: "Pronto aparecerán aquí creaciones de creadores verificados.",
    notReady: "El mercado abre muy pronto.",
    sell: "Vender una creación",
    sellTitle: "Publicar en el mercado",
    pick: "Elige una creación publicada",
    pickEmpty: "Publica una creación primero y luego ofrécela.",
    listingTitle: "Título",
    description: "Descripción",
    category: "Categoría",
    price: "Precio (USD)",
    priceHint: "0 = gratis. Solo precio completo.",
    verifiedOnly: "Las ofertas de pago son para creadores verificados. Puedes publicar gratis.",
    publish: "Publicar",
    published: "Publicado en el mercado ✨",
    claimed: "Añadido a tu biblioteca",
    cloneToEdit: "Clonar al editor",
    cloning: "Clonando…",
    cloned: "Tu copia editable está lista ✨",
    downloadZip: "Descargar ZIP",
    includesNote: "Incluye una copia editable en tu editor + un ZIP descargable.",
    notOwned: "Esto no está en tu biblioteca. Consíguelo primero para editarlo o descargarlo.",
    problems: { title: "Un título de 2 a 80 caracteres", description: "Una descripción de hasta 1.200 caracteres", category: "Elige una categoría", price: "Un precio de $0 a $500", verifiedOnly: "Las ofertas de pago son solo para creadores verificados" },
  },
});
