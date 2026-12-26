// Credit plans and what actions cost, for the plans modal and its "credits are used up" dialog.
import type { Lang } from "./i18n";
import { langMeta, localized } from "@/lib/langs";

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

const LOCALE = (lang: Lang) => langMeta(lang).locale;

/** A number in the person's language, with Western digits so prices read the same everywhere. */
export const formatNumber = (n: number, lang: Lang) =>
  new Intl.NumberFormat(`${LOCALE(lang)}-u-nu-latn`).format(n);

/** A price in dollars, written "$25" in every language (without cents when whole). */
export const formatPrice = (usd: number, lang: Lang) =>
  "$" +
  new Intl.NumberFormat(`${LOCALE(lang)}-u-nu-latn`, {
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
  depletedTitleWeek: string;
  waitBodyWeek: string;
  outToday: string;
  freeForNow: string;
  activated: string;
  paygOn: string;
  waitOn: string;
  failed: string;
  freeName: string;
  usageDay: string;
  usageWeek: string;
  usageMonth: string;
  paygUsed: string;
  manage: string;
  toFree: string;
  toFreeDone: string;
  paygOff: string;
  paygOffDone: string;
  meterMonth: string;
  meterWeek: string;
  meterDay: string;
  planOn: string;
  planPerks: string;
  freePerks: string;
};

const COPY: Record<Lang, CreditPlansCopy> = localized({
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
    depletedTitleWeek: "הקרדיטים השבועיים שלך נגמרו ⚡",
    waitBodyWeek: "עד החידוש השבועי ממשיכים עם המכסה היומית החינמית.",
    outToday: "הקרדיטים החינמיים של היום נגמרו. הם מתחדשים בחצות, או שאפשר לבחור מסלול.",
    freeForNow: "התשלומים עוד לא מחוברים: בינתיים כל מסלול נפתח מיד וללא חיוב.",
    activated: "מסלול {plan} פעיל ✨",
    paygOn: "תשלום לפי שימוש הופעל ⚡",
    waitOn: "עד החידוש ממשיכים עם הקרדיטים היומיים החינמיים",
    failed: "משהו השתבש, נסו שוב",
    freeName: "חינם",
    usageDay: "{used} מתוך {limit} קרדיטים היום",
    usageWeek: "{used} מתוך {limit} השבוע",
    usageMonth: "{used} מתוך {limit} החודש",
    paygUsed: "{n} קרדיטים לפי שימוש החודש",
    manage: "מסלולים וקרדיטים",
    toFree: "מעבר למסלול החינמי",
    toFreeDone: "עברת למסלול החינמי",
    paygOff: "כיבוי תשלום לפי שימוש",
    paygOffDone: "תשלום לפי שימוש כובה",
    meterMonth: "קרדיטים החודש",
    meterWeek: "השבוע",
    meterDay: "קרדיטים חינמיים היום",
    planOn: "את/ה במסלול {plan}",
    planPerks: "שירים עד 12 דקות באיכות סטודיו, ייצוא ZIP, נעילת רמיקס ומודל ה-AI המתקדם.",
    freePerks: "{n} קרדיטים חינמיים בכל יום. מסלול נותן קרדיטים חודשיים ואת כל יכולות הפרו.",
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
    depletedTitleWeek: "Your weekly credits are exhausted ⚡",
    waitBodyWeek: "Until your weekly reset, you go back to the daily free limits.",
    outToday: "Today's free credits are used up. They reset at midnight, or pick a plan.",
    freeForNow:
      "Payments aren't connected yet: for now every plan turns on right away, free of charge.",
    activated: "{plan} plan is on ✨",
    paygOn: "Pay-as-you-go is on ⚡",
    waitOn: "Until the reset you're on the daily free credits",
    failed: "Something went wrong, try again",
    freeName: "Free",
    usageDay: "{used} of {limit} credits today",
    usageWeek: "{used} of {limit} this week",
    usageMonth: "{used} of {limit} this month",
    paygUsed: "{n} pay-as-you-go credits this month",
    manage: "Plans & credits",
    toFree: "Switch to the free plan",
    toFreeDone: "You're on the free plan",
    paygOff: "Turn off pay-as-you-go",
    paygOffDone: "Pay-as-you-go is off",
    meterMonth: "Credits this month",
    meterWeek: "This week",
    meterDay: "Free credits today",
    planOn: "You're on {plan}",
    planPerks:
      "12-minute songs in studio quality, ZIP export, remix lock and the advanced AI model.",
    freePerks: "{n} free credits every day. A plan adds monthly credits and every Pro feature.",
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
    depletedTitleWeek: "نفد رصيدك الأسبوعي ⚡",
    waitBodyWeek: "حتى التجديد الأسبوعي تعود إلى الحدود اليومية المجانية.",
    outToday: "نفد رصيد اليوم المجاني. يتجدد عند منتصف الليل، أو اختر خطة.",
    freeForNow: "المدفوعات غير مربوطة بعد: حاليًا تُفعَّل كل خطة فورًا ومجانًا.",
    activated: "خطة {plan} مفعّلة ✨",
    paygOn: "تم تفعيل الدفع حسب الاستخدام ⚡",
    waitOn: "حتى التجديد تستخدم الرصيد اليومي المجاني",
    failed: "حدث خطأ، حاول مجددًا",
    freeName: "مجاني",
    usageDay: "{used} من {limit} رصيد اليوم",
    usageWeek: "{used} من {limit} هذا الأسبوع",
    usageMonth: "{used} من {limit} هذا الشهر",
    paygUsed: "{n} رصيد حسب الاستخدام هذا الشهر",
    manage: "الخطط والرصيد",
    toFree: "الانتقال إلى الخطة المجانية",
    toFreeDone: "أنت على الخطة المجانية",
    paygOff: "إيقاف الدفع حسب الاستخدام",
    paygOffDone: "تم إيقاف الدفع حسب الاستخدام",
    meterMonth: "رصيد هذا الشهر",
    meterWeek: "هذا الأسبوع",
    meterDay: "الرصيد المجاني اليوم",
    planOn: "أنت على خطة {plan}",
    planPerks:
      "أغانٍ حتى 12 دقيقة بجودة استوديو، تصدير ZIP، قفل الريمكس ونموذج الذكاء الاصطناعي المتقدم.",
    freePerks: "{n} رصيد مجاني كل يوم. الخطة تضيف رصيدًا شهريًا وكل ميزات Pro.",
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
    depletedTitleWeek: "Недельные кредиты закончились ⚡",
    waitBodyWeek: "До недельного обновления действуют бесплатные дневные лимиты.",
    outToday:
      "Бесплатные кредиты на сегодня закончились. Они обновятся в полночь, или выберите тариф.",
    freeForNow: "Оплата пока не подключена: сейчас любой тариф включается сразу и бесплатно.",
    activated: "Тариф {plan} включён ✨",
    paygOn: "Оплата по факту включена ⚡",
    waitOn: "До обновления действуют бесплатные дневные кредиты",
    failed: "Что-то пошло не так, попробуйте ещё раз",
    freeName: "Бесплатный",
    usageDay: "{used} из {limit} кредитов сегодня",
    usageWeek: "{used} из {limit} на этой неделе",
    usageMonth: "{used} из {limit} в этом месяце",
    paygUsed: "{n} кредитов по факту в этом месяце",
    manage: "Тарифы и кредиты",
    toFree: "Перейти на бесплатный тариф",
    toFreeDone: "Вы на бесплатном тарифе",
    paygOff: "Выключить оплату по факту",
    paygOffDone: "Оплата по факту выключена",
    meterMonth: "Кредиты в этом месяце",
    meterWeek: "На этой неделе",
    meterDay: "Бесплатные кредиты сегодня",
    planOn: "Ваш тариф: {plan}",
    planPerks:
      "Песни до 12 минут в студийном качестве, экспорт ZIP, запрет ремиксов и продвинутая модель ИИ.",
    freePerks:
      "{n} бесплатных кредитов каждый день. Тариф добавляет месячные кредиты и все функции Pro.",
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
    depletedTitleWeek: "Se agotaron tus créditos semanales ⚡",
    waitBodyWeek: "Hasta el reinicio semanal vuelves a los límites diarios gratuitos.",
    outToday: "Se agotaron los créditos gratis de hoy. Se renuevan a medianoche, o elige un plan.",
    freeForNow:
      "Los pagos aún no están conectados: por ahora cada plan se activa al instante y sin cargo.",
    activated: "El plan {plan} está activo ✨",
    paygOn: "Pago por uso activado ⚡",
    waitOn: "Hasta el reinicio usas los créditos diarios gratis",
    failed: "Algo salió mal, inténtalo de nuevo",
    freeName: "Gratis",
    usageDay: "{used} de {limit} créditos hoy",
    usageWeek: "{used} de {limit} esta semana",
    usageMonth: "{used} de {limit} este mes",
    paygUsed: "{n} créditos de pago por uso este mes",
    manage: "Planes y créditos",
    toFree: "Pasar al plan gratis",
    toFreeDone: "Estás en el plan gratis",
    paygOff: "Desactivar pago por uso",
    paygOffDone: "Pago por uso desactivado",
    meterMonth: "Créditos este mes",
    meterWeek: "Esta semana",
    meterDay: "Créditos gratis hoy",
    planOn: "Estás en {plan}",
    planPerks:
      "Canciones de hasta 12 minutos en calidad de estudio, exportación ZIP, bloqueo de remix y el modelo de IA avanzado.",
    freePerks:
      "{n} créditos gratis cada día. Un plan suma créditos mensuales y todas las funciones Pro.",
  },
});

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

// ---------- Charging: what an action costs and which credits pay for it ----------

/** Free accounts get this many credits a day: four new creations, as before credits. */
export const FREE_DAILY_CREDITS = 20;

/** The plan a stored row is on. The old Pro (a free trial while it lasts) counts as Studio. */
export function tierOf(
  plan: string | null | undefined,
  proUntil: string | null | undefined,
  now = new Date(),
): PlanId | "free" {
  if (proUntil && new Date(proUntil) <= now) return "free";
  if (plan === "pro") return "studio";
  return CREDIT_PLANS.some((p) => p.id === plan) ? (plan as PlanId) : "free";
}

/**
 * Credits for one build request. New creations and songs or podcasts are heavy (5); a short edit
 * is light (1); a longer one, or one with files, is medium (2 or 3). Paid auto-fixes are light.
 */
export function actionCost(a: {
  isNew: boolean;
  audio: boolean;
  isFix: boolean;
  promptLength: number;
  attachments: number;
}): number {
  if (a.isFix) return ACTION_COSTS.light.max;
  if (a.isNew || a.audio) return ACTION_COSTS.heavy.max;
  if (a.attachments > 0 || a.promptLength > 600) return ACTION_COSTS.medium.max;
  if (a.promptLength <= 140) return ACTION_COSTS.light.max;
  return ACTION_COSTS.medium.min;
}

const TZ = "Asia/Jerusalem";

/** YYYY-MM-DD in Jerusalem time. */
function dayIn(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** Today, this week (starting Sunday) and this month, in Jerusalem time. */
export function periodKeys(now = new Date()): { day: string; week: string; month: string } {
  const day = dayIn(now);
  const [y, m, dd] = day.split("-").map(Number);
  const local = new Date(Date.UTC(y, m - 1, dd));
  const sunday = new Date(local.getTime() - local.getUTCDay() * 86400000);
  return { day, week: `w:${sunday.toISOString().slice(0, 10)}`, month: `m:${day.slice(0, 7)}` };
}

/** Midnight in Jerusalem at the start of a calendar date, as an ISO time. */
function jerusalemMidnight(y: number, m: number, d: number): string {
  const guess = Date.UTC(y, m - 1, d);
  // Jerusalem is UTC+2 or +3: find the offset at that moment and step back by it.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date(guess));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  return new Date(guess - h * 3600000).toISOString();
}

/** When today's, this week's and this month's credits start again. */
export function nextResets(now = new Date()): { day: string; week: string; month: string } {
  const [y, m, d] = dayIn(now).split("-").map(Number);
  const local = new Date(Date.UTC(y, m - 1, d));
  const tomorrow = new Date(local.getTime() + 86400000);
  const nextSunday = new Date(local.getTime() + (7 - local.getUTCDay()) * 86400000);
  const at = (x: Date) =>
    jerusalemMidnight(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate());
  return {
    day: at(tomorrow),
    week: at(nextSunday),
    month: jerusalemMidnight(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1),
  };
}

/** A person's usage, with counts already zeroed for periods that have ended. */
export type Usage = {
  tier: PlanId | "free";
  dayUsed: number;
  weekUsed: number;
  monthUsed: number;
  /** The choice made when the plan's credits ran out, and the period it was made in. */
  overage: DepletedChoice | null;
  overageKey: string | null;
  keys: { day: string; week: string; month: string };
};

/** Which credits pay for a request. */
export type ChargeBucket = "free" | "plan" | "overage" | "bonus";
export type ChargeResult =
  | { ok: true; bucket: ChargeBucket }
  | {
      ok: false;
      /** day: free credits for today; week / month: the plan's credits, with no choice made yet. */
      reason: "day" | "week" | "month";
    };

/** The plan period whose credits are used up, if any ("week" first, as it ends sooner). */
export function exhaustedPeriod(u: Usage, cost = 1): "week" | "month" | null {
  if (u.tier === "free") return null;
  const plan = planById(u.tier);
  if (u.monthUsed + cost > plan.monthly) return "month";
  if (plan.weekly !== null && u.weekUsed + cost > plan.weekly) return "week";
  return null;
}

/** The key of the period that ran out, so "wait for reset" lasts exactly until it starts again. */
export const exhaustedKey = (u: Usage, period: "week" | "month") =>
  period === "week" ? u.keys.week : u.keys.month;

/**
 * Decides which credits pay for a request of `cost` credits:
 * - free accounts use the daily free credits;
 * - plans use their monthly (and weekly) credits;
 * - past those, pay-as-you-go goes on, "wait for reset" falls back to the daily free credits, and
 *   with no choice yet the request stops so the person can choose.
 */
/**
 * Pay-as-you-go is off until usage billing is really connected: nothing is counted or charged as
 * overage, and the option isn't offered. Turning it on needs metered billing in Stripe first.
 */
export const PAYG_LIVE = false;

export function decideCharge(u: Usage, cost: number, opts: { paygLive?: boolean } = {}): ChargeResult {
  const freeOk = u.dayUsed + cost <= FREE_DAILY_CREDITS;
  if (u.tier === "free")
    return freeOk ? { ok: true, bucket: "free" } : { ok: false, reason: "day" };
  const period = exhaustedPeriod(u, cost);
  if (!period) return { ok: true, bucket: "plan" };
  if (u.overage === "payg" && (opts.paygLive ?? PAYG_LIVE)) return { ok: true, bucket: "overage" };
  if (u.overage === "wait" && u.overageKey === exhaustedKey(u, period))
    return freeOk ? { ok: true, bucket: "free" } : { ok: false, reason: "day" };
  return { ok: false, reason: period };
}

/** Error messages carry this tag so the app can open the plans or the "credits ran out" dialog. */
export const CREDITS_ERROR_TAG = "[cravio-credits:";

/** The error message for a request stopped for credits: a tag, then a sentence for anyone reading it. */
export function creditsErrorMessage(reason: "day" | "week" | "month"): string {
  const text =
    reason === "day"
      ? "נגמרו הקרדיטים החינמיים של היום. הם מתחדשים בחצות, או שאפשר לבחור מסלול."
      : reason === "week"
        ? "הקרדיטים השבועיים במסלול נגמרו."
        : "הקרדיטים החודשיים במסלול נגמרו.";
  return `${CREDITS_ERROR_TAG}${reason}] ${text}`;
}

/** The reason in a "stopped for credits" error message, or null for any other error. */
export function readCreditsError(
  message: string | null | undefined,
): "day" | "week" | "month" | null {
  const m = (message ?? "").match(/\[cravio-credits:(day|week|month)\]/);
  return m ? (m[1] as "day" | "week" | "month") : null;
}

/** An error message without the credits tag, for showing. */
export const stripCreditsTag = (message: string) =>
  message.replace(/\[cravio-credits:(day|week|month)\]\s*/, "");
