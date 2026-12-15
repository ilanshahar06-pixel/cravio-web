// Credit plans and what actions cost, for the plans modal and its "credits are used up" dialog.
import type { Lang } from "./i18n";

export type PlanId = "starter" | "creator" | "studio" | "max";

export type CreditPlan = {
  id: PlanId;
  /** Price in US dollars per month. */
  price: number;
  /** Credits a month. */
  monthly: number;
  /** A weekly cap inside the month, for the smaller plans; null when there is none. */
  weekly: number | null;
  featured?: boolean;
};

export const CREDIT_PLANS: readonly CreditPlan[] = [
  { id: "starter", price: 10, monthly: 1000, weekly: 200 },
  { id: "creator", price: 25, monthly: 2500, weekly: 500, featured: true },
  { id: "studio", price: 50, monthly: 10000, weekly: null },
  { id: "max", price: 100, monthly: 25000, weekly: null },
];

export const FEATURED_PLAN: PlanId = "creator";

export const planById = (id: PlanId): CreditPlan =>
  CREDIT_PLANS.find((p) => p.id === id) ?? CREDIT_PLANS[0];

export type ActionWeight = "light" | "medium" | "heavy" | "advisory";

/** Credits per action: the lowest and the highest. Advisory chat is free. */
export const ACTION_COSTS: Record<ActionWeight, { min: number; max: number }> = {
  light: { min: 1, max: 1 },
  medium: { min: 2, max: 3 },
  heavy: { min: 5, max: 5 },
  advisory: { min: 0, max: 0 },
};

export const ACTION_ORDER: ActionWeight[] = ["light", "medium", "heavy", "advisory"];

/** About how many actions of a kind a plan's monthly credits pay for (null for free ones). */
export function actionsPerMonth(plan: CreditPlan, weight: ActionWeight): number | null {
  const cost = ACTION_COSTS[weight].max;
  return cost > 0 ? Math.floor(plan.monthly / cost) : null;
}

/** Dollar cost of one credit on a plan, e.g. 0.01. */
export const pricePerCredit = (plan: CreditPlan) => plan.price / plan.monthly;

/** How much cheaper a credit is than on the smallest plan, in whole percent. */
export function savingsPercent(plan: CreditPlan): number {
  const base = pricePerCredit(CREDIT_PLANS[0]);
  return Math.max(0, Math.round((1 - pricePerCredit(plan) / base) * 100));
}

const LOCALE: Record<Lang, string> = {
  he: "he-IL",
  en: "en-US",
  ar: "ar",
  ru: "ru-RU",
  es: "es-ES",
};

/** A number in the person's language, with Western digits so prices read the same everywhere. */
export const formatNumber = (n: number, lang: Lang) =>
  new Intl.NumberFormat(`${LOCALE[lang] ?? "en-US"}-u-nu-latn`).format(n);

/** A price in dollars, written "$25" in every language (without cents when whole). */
export const formatPrice = (usd: number, lang: Lang) =>
  "$" +
  new Intl.NumberFormat(`${LOCALE[lang] ?? "en-US"}-u-nu-latn`, {
    minimumFractionDigits: Number.isInteger(usd) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(usd);

/** "{n}"-style placeholders filled in. */
export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

export type DepletedChoice = "wait" | "payg";

export type CreditPlansCopy = {
  title: string;
  sub: string;
  close: string;
  perMonth: string;
  featured: string;
  current: string;
  choose: string;
  monthly: string;
  weekly: string;
  noWeekly: string;
  save: string;
  names: Record<PlanId, string>;
  blurbs: Record<PlanId, string>;
  costsTitle: string;
  costsSub: string;
  credit: string;
  credits: string;
  free: string;
  onPlan: string;
  perMonthAbout: string;
  unlimited: string;
  weights: Record<ActionWeight, string>;
  examples: Record<ActionWeight, string>;
  depletedTitle: string;
  depletedSub: string;
  waitTitle: string;
  waitBody: string;
  waitCta: string;
  paygTitle: string;
  paygBody: string;
  paygCta: string;
  paygBadge: string;
  seePlans: string;
  back: string;
  footnote: string;
};

const COPY: Record<Lang, CreditPlansCopy> = {
  he: {
    title: "מסלולי קרדיטים",
    sub: "בחרו כמה ליצור. אפשר לשדרג או לבטל בכל רגע.",
    close: "סגירה",
    perMonth: "לחודש",
    featured: "הכי משתלם",
    current: "המסלול שלך",
    choose: "בחירת מסלול",
    monthly: "{n} קרדיטים בחודש",
    weekly: "עד {n} בשבוע",
    noWeekly: "בלי הגבלה שבועית",
    save: "חיסכון של {n}% לקרדיט",
    names: { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" },
    blurbs: {
      starter: "להתחיל ליצור בקצב נוח",
      creator: "ליוצרים שבונים כל שבוע",
      studio: "לפרויקטים גדולים בלי לעצור",
      max: "לצוותים ולעבודה מקצועית",
    },
    costsTitle: "כמה קרדיטים עולה כל פעולה",
    costsSub: "המחיר תלוי בכמה עבודה הפעולה דורשת.",
    credit: "קרדיט",
    credits: "קרדיטים",
    free: "חינם",
    onPlan: "במסלול {plan}:",
    perMonthAbout: "כ-{n} בחודש",
    unlimited: "ללא הגבלה",
    weights: {
      light: "פעולה קלה",
      medium: "פעולה בינונית",
      heavy: "יצירה כבדה / אודיו",
      advisory: "צ'אט ייעוץ",
    },
    examples: {
      light: "תיקון קטן, שינוי טקסט או צבע",
      medium: "הוספת פיצ'ר, עיצוב מחדש של מסך",
      heavy: "יצירה חדשה מאפס, שיר, פודקאסט",
      advisory: "שאלות, רעיונות ותכנון",
    },
    depletedTitle: "הקרדיטים החודשיים שלך נגמרו ⚡",
    depletedSub: "בחרו איך להמשיך. אפשר לשנות את הבחירה בכל רגע בהגדרות.",
    waitTitle: "לחכות לחידוש",
    waitBody: "עד החידוש החודשי ממשיכים עם המכסה היומית החינמית.",
    waitCta: "לחכות לחידוש",
    paygTitle: "להמשיך עם Pro לפי שימוש",
    paygBody: "ממשיכים ליצור בלי הפסקה. קרדיטים נוספים נטענים אוטומטית לפי מה שמשתמשים.",
    paygCta: "להמשיך לפי שימוש",
    paygBadge: "בלי עצירה",
    seePlans: "או לשדרג מסלול",
    back: "חזרה",
    footnote: "המחירים בדולר ארה\"ב. צ'אט הייעוץ תמיד חינמי.",
  },
  en: {
    title: "Credit plans",
    sub: "Choose how much you create. Upgrade or cancel anytime.",
    close: "Close",
    perMonth: "/mo",
    featured: "Best value",
    current: "Your plan",
    choose: "Choose plan",
    monthly: "{n} credits a month",
    weekly: "Up to {n} a week",
    noWeekly: "No weekly cap",
    save: "Save {n}% per credit",
    names: { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" },
    blurbs: {
      starter: "Start creating at an easy pace",
      creator: "For creators who build every week",
      studio: "Big projects without stopping",
      max: "For teams and professional work",
    },
    costsTitle: "Credits per action",
    costsSub: "The cost depends on how much work an action takes.",
    credit: "credit",
    credits: "credits",
    free: "Free",
    onPlan: "On {plan}:",
    perMonthAbout: "≈ {n} a month",
    unlimited: "Unlimited",
    weights: {
      light: "Light action",
      medium: "Medium action",
      heavy: "Heavy creation / audio",
      advisory: "Advisory chat",
    },
    examples: {
      light: "A small fix, a text or color change",
      medium: "A new feature, a screen redesign",
      heavy: "A new creation from scratch, a song, a podcast",
      advisory: "Questions, ideas and planning",
    },
    depletedTitle: "Your monthly credits are exhausted ⚡",
    depletedSub: "Choose how to continue. You can change this anytime in settings.",
    waitTitle: "Wait for reset",
    waitBody: "Until your monthly reset, you go back to the daily free limits.",
    waitCta: "Wait for reset",
    paygTitle: "Continue with Pro pay-as-you-go",
    paygBody: "Keep creating without a break. Extra credits top up automatically as you use them.",
    paygCta: "Continue pay-as-you-go",
    paygBadge: "No interruptions",
    seePlans: "Or upgrade your plan",
    back: "Back",
    footnote: "Prices in US dollars. Advisory chat is always free.",
  },
  ar: {
    title: "خطط الرصيد",
    sub: "اختر قدر ما تبدع. يمكنك الترقية أو الإلغاء في أي وقت.",
    close: "إغلاق",
    perMonth: "/شهريًا",
    featured: "الأفضل قيمة",
    current: "خطتك",
    choose: "اختر الخطة",
    monthly: "{n} رصيد شهريًا",
    weekly: "حتى {n} أسبوعيًا",
    noWeekly: "بلا حد أسبوعي",
    save: "وفّر {n}% لكل رصيد",
    names: { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" },
    blurbs: {
      starter: "ابدأ الإبداع بوتيرة مريحة",
      creator: "للمبدعين الذين يبنون كل أسبوع",
      studio: "مشاريع كبيرة بلا توقف",
      max: "للفرق والعمل الاحترافي",
    },
    costsTitle: "الرصيد لكل إجراء",
    costsSub: "تعتمد التكلفة على حجم العمل الذي يتطلبه الإجراء.",
    credit: "رصيد",
    credits: "رصيد",
    free: "مجاني",
    onPlan: "في خطة {plan}:",
    perMonthAbout: "≈ {n} شهريًا",
    unlimited: "بلا حدود",
    weights: {
      light: "إجراء خفيف",
      medium: "إجراء متوسط",
      heavy: "إبداع ثقيل / صوت",
      advisory: "محادثة استشارية",
    },
    examples: {
      light: "إصلاح صغير، تغيير نص أو لون",
      medium: "ميزة جديدة، إعادة تصميم شاشة",
      heavy: "إبداع جديد من الصفر، أغنية، بودكاست",
      advisory: "أسئلة وأفكار وتخطيط",
    },
    depletedTitle: "نفد رصيدك الشهري ⚡",
    depletedSub: "اختر كيف تتابع. يمكنك تغيير ذلك في أي وقت من الإعدادات.",
    waitTitle: "انتظر التجديد",
    waitBody: "حتى التجديد الشهري تعود إلى الحدود اليومية المجانية.",
    waitCta: "انتظر التجديد",
    paygTitle: "تابع مع Pro حسب الاستخدام",
    paygBody: "واصل الإبداع بلا توقف. يُشحن رصيد إضافي تلقائيًا حسب استخدامك.",
    paygCta: "تابع حسب الاستخدام",
    paygBadge: "بلا انقطاع",
    seePlans: "أو رقِّ خطتك",
    back: "رجوع",
    footnote: "الأسعار بالدولار الأمريكي. المحادثة الاستشارية مجانية دائمًا.",
  },
  ru: {
    title: "Тарифы кредитов",
    sub: "Выберите, сколько создавать. Меняйте или отменяйте в любой момент.",
    close: "Закрыть",
    perMonth: "/мес",
    featured: "Выгоднее всего",
    current: "Ваш тариф",
    choose: "Выбрать тариф",
    monthly: "{n} кредитов в месяц",
    weekly: "До {n} в неделю",
    noWeekly: "Без недельного лимита",
    save: "Экономия {n}% на кредите",
    names: { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" },
    blurbs: {
      starter: "Начните создавать в удобном темпе",
      creator: "Для авторов, которые творят каждую неделю",
      studio: "Большие проекты без остановок",
      max: "Для команд и профессиональной работы",
    },
    costsTitle: "Кредиты за действие",
    costsSub: "Цена зависит от того, сколько работы требует действие.",
    credit: "кредит",
    credits: "кредита",
    free: "Бесплатно",
    onPlan: "На тарифе {plan}:",
    perMonthAbout: "≈ {n} в месяц",
    unlimited: "Без ограничений",
    weights: {
      light: "Лёгкое действие",
      medium: "Среднее действие",
      heavy: "Большое творение / аудио",
      advisory: "Чат-консультант",
    },
    examples: {
      light: "Мелкая правка, смена текста или цвета",
      medium: "Новая функция, редизайн экрана",
      heavy: "Новое творение с нуля, песня, подкаст",
      advisory: "Вопросы, идеи и планирование",
    },
    depletedTitle: "Месячные кредиты закончились ⚡",
    depletedSub: "Выберите, как продолжить. Это можно изменить в настройках.",
    waitTitle: "Дождаться обновления",
    waitBody: "До месячного обновления действуют бесплатные дневные лимиты.",
    waitCta: "Дождаться обновления",
    paygTitle: "Продолжить с Pro по факту",
    paygBody:
      "Творите без перерыва. Дополнительные кредиты пополняются автоматически по мере использования.",
    paygCta: "Продолжить по факту",
    paygBadge: "Без перерывов",
    seePlans: "Или повысить тариф",
    back: "Назад",
    footnote: "Цены в долларах США. Чат-консультант всегда бесплатный.",
  },
  es: {
    title: "Planes de créditos",
    sub: "Elige cuánto creas. Mejora o cancela cuando quieras.",
    close: "Cerrar",
    perMonth: "/mes",
    featured: "Mejor valor",
    current: "Tu plan",
    choose: "Elegir plan",
    monthly: "{n} créditos al mes",
    weekly: "Hasta {n} por semana",
    noWeekly: "Sin límite semanal",
    save: "Ahorra un {n}% por crédito",
    names: { starter: "Starter", creator: "Creator", studio: "Studio", max: "Max" },
    blurbs: {
      starter: "Empieza a crear a tu ritmo",
      creator: "Para quienes crean cada semana",
      studio: "Proyectos grandes sin parar",
      max: "Para equipos y trabajo profesional",
    },
    costsTitle: "Créditos por acción",
    costsSub: "El costo depende de cuánto trabajo requiere la acción.",
    credit: "crédito",
    credits: "créditos",
    free: "Gratis",
    onPlan: "En {plan}:",
    perMonthAbout: "≈ {n} al mes",
    unlimited: "Ilimitado",
    weights: {
      light: "Acción ligera",
      medium: "Acción media",
      heavy: "Creación pesada / audio",
      advisory: "Chat de asesoría",
    },
    examples: {
      light: "Un ajuste pequeño, cambiar texto o color",
      medium: "Una función nueva, rediseñar una pantalla",
      heavy: "Una creación desde cero, una canción, un pódcast",
      advisory: "Preguntas, ideas y planificación",
    },
    depletedTitle: "Se agotaron tus créditos mensuales ⚡",
    depletedSub: "Elige cómo seguir. Puedes cambiarlo cuando quieras en ajustes.",
    waitTitle: "Esperar al reinicio",
    waitBody: "Hasta el reinicio mensual vuelves a los límites diarios gratuitos.",
    waitCta: "Esperar al reinicio",
    paygTitle: "Seguir con Pro de pago por uso",
    paygBody:
      "Sigue creando sin pausas. Los créditos extra se recargan solos a medida que los usas.",
    paygCta: "Seguir con pago por uso",
    paygBadge: "Sin interrupciones",
    seePlans: "O mejora tu plan",
    back: "Volver",
    footnote: "Precios en dólares estadounidenses. El chat de asesoría siempre es gratis.",
  },
};

export const creditPlansCopy = (lang: Lang): CreditPlansCopy => COPY[lang] ?? COPY.en;

/** "1 credit", "2–3 credits", or "Free", in the person's language. */
export function costLabel(weight: ActionWeight, lang: Lang): string {
  const c = creditPlansCopy(lang);
  const { min, max } = ACTION_COSTS[weight];
  if (max === 0) return c.free;
  const n =
    min === max ? formatNumber(min, lang) : `${formatNumber(min, lang)}–${formatNumber(max, lang)}`;
  return `${n} ${max === 1 ? c.credit : c.credits}`;
}
