// Stripe payments without the SDK: prices, the request encoding, webhook signatures and what each
// event means for a person's plan. Pure and tested; the network calls are in stripe.server.ts.

import type { Lang } from "@/lib/i18n";
import { CREDIT_PLANS, type PlanId } from "@/lib/credit-plans";
import { localized } from "@/lib/langs";

export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];
/** Paying for a year costs 12 months less 12.5% (for example $5/mo → $52.50/yr). */
export const YEARLY_DISCOUNT = 0.125;
const PAID_IDS = CREDIT_PLANS.map((p) => p.id);
export const isPaidPlan = (v: unknown): v is PlanId => typeof v === "string" && (PAID_IDS as string[]).includes(v);

/** The price in cents for a plan and billing interval. */
export function priceCents(plan: PlanId, interval: BillingInterval): number {
  const p = CREDIT_PLANS.find((x) => x.id === plan);
  if (!p) throw new Error("unknown plan");
  const month = Math.round(p.price * 100);
  return interval === "month" ? month : Math.round(month * 12 * (1 - YEARLY_DISCOUNT));
}

/** Stripe's form encoding, with nested objects and arrays as a[b][0][c]=v. */
export function formEncode(obj: Record<string, unknown>, prefix = ""): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => parts.push(typeof item === "object" && item !== null ? formEncode(item as Record<string, unknown>, `${key}[${i}]`) : `${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(item))}`));
    else if (typeof v === "object") parts.push(formEncode(v as Record<string, unknown>, key));
    else parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return parts.filter(Boolean).join("&");
}

async function hmacHex(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/** Signs a payload the way Stripe does (used by tests and local checks). */
export async function signStripePayload(payload: string, secret: string, t: number): Promise<string> {
  return `t=${t},v1=${await hmacHex(secret, `${t}.${payload}`)}`;
}
/**
 * Checks the Stripe-Signature header: an HMAC-SHA256 of "t.payload" with the endpoint secret,
 * no older than `toleranceSec`.
 */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300): Promise<boolean> {
  if (!header || !secret) return false;
  const items = header.split(",").map((s) => s.trim().split("=") as [string, string]);
  const t = Number(items.find(([k]) => k === "t")?.[1]);
  const sigs = items.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(t) || !sigs.length || Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = await hmacHex(secret, `${t}.${payload}`);
  return sigs.some((s) => sameText(s, expected));
}

/**
 * Whether paid plans may open without paying (the old free-for-now mode). Fails closed: only with
 * no Stripe key, CRAVIO_PAYMENTS_DEMO set to exactly "1", and never in production.
 */
export function demoPaymentsAllowed(env: Record<string, string | undefined>): boolean {
  if (env.STRIPE_SECRET_KEY?.trim()) return false;
  if (env.NODE_ENV === "production") return false;
  return env.CRAVIO_PAYMENTS_DEMO === "1";
}

/** Subscription states that may (re)open a plan. Anything else (canceled, unpaid…) never does. */
export const LIVE_SUBSCRIPTION_STATUSES = ["active", "trialing"] as const;
export function subscriptionIsLive(sub: { status?: unknown } | null | undefined): boolean {
  return !!sub && (LIVE_SUBSCRIPTION_STATUSES as readonly string[]).includes(String(sub.status));
}

/** How a plan is shown in Settings: Free, Pro Monthly or Pro Yearly. */
export function billingKind(plan: string | null | undefined, interval: string | null | undefined): "free" | "monthly" | "yearly" {
  if (!plan || plan === "free") return "free";
  return interval === "year" ? "yearly" : "monthly";
}

/**
 * The line item for a plan: a fixed Stripe price when one is set for it on the server
 * (STRIPE_PRICE_<PLAN>_MONTHLY / _YEARLY, e.g. STRIPE_PRICE_STARTER_YEARLY=price_…), otherwise an
 * inline price from the plan table. A value that isn't a Stripe price id is ignored.
 */
export function resolvePriceLine(
  plan: PlanId,
  interval: BillingInterval,
  env: Record<string, string | undefined>,
): { price: string } | { price_data: Record<string, unknown> } {
  const key = `STRIPE_PRICE_${plan.toUpperCase()}_${interval === "year" ? "YEARLY" : "MONTHLY"}`;
  const id = env[key]?.trim();
  if (id && /^price_[A-Za-z0-9]+$/.test(id)) return { price: id };
  return {
    price_data: {
      currency: "usd",
      unit_amount: priceCents(plan, interval),
      recurring: { interval },
      product_data: { name: `Cravio Pro · ${plan.charAt(0).toUpperCase()}${plan.slice(1)}` },
    },
  };
}

/** Billing error codes the app shows as sentences (never Stripe's or the server's own text). */
export type BillingError = "not_configured" | "no_customer" | "use_portal" | "failed";
export function billingErrorCode(message: string | null | undefined): BillingError {
  const m = message ?? "";
  if (/STRIPE_NOT_CONFIGURED|BILLING_UNAVAILABLE|NOT_CONFIGURED|PAYMENT_REQUIRED/.test(m)) return "not_configured";
  if (/NO_CUSTOMER/.test(m)) return "no_customer";
  if (/USE_PORTAL/.test(m)) return "use_portal";
  return "failed";
}

export function billingErrorText(code: BillingError, c: PaymentCopy): string {
  return code === "not_configured" ? c.notConfigured : code === "no_customer" ? c.noCustomer : code === "use_portal" ? c.usePortal : c.failed;
}

export type PlanChange = {
  userId: string;
  plan: PlanId | "free";
  /** When access ends (cancelled at period end), or null while it renews. */
  proUntil: string | null;
  customerId?: string;
  subscriptionId?: string;
  interval?: BillingInterval;
  welcome?: boolean;
};

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

/** What a Stripe event means for the person's plan, or null for events that change nothing. */
export function planChangeFromEvent(event: { type: string; data: { object: Obj } }, now = new Date()): PlanChange | null {
  const o = event.data.object;
  const meta = (o.metadata ?? {}) as Obj;
  const userId = str(meta.user_id) ?? str(o.client_reference_id);
  if (!userId) return null;
  const plan = isPaidPlan(meta.plan) ? meta.plan : null;
  const interval = meta.interval === "year" ? "year" : meta.interval === "month" ? "month" : undefined;
  switch (event.type) {
    case "checkout.session.completed": {
      if (!plan || (o.payment_status !== "paid" && o.payment_status !== "no_payment_required")) return null;
      return { userId, plan, proUntil: null, customerId: str(o.customer), subscriptionId: str(o.subscription), interval, welcome: true };
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      if (!plan) return null;
      const status = String(o.status);
      const end = typeof o.current_period_end === "number" ? new Date(o.current_period_end * 1000).toISOString() : null;
      if (status === "active" || status === "trialing")
        return { userId, plan, proUntil: o.cancel_at_period_end ? end : null, customerId: str(o.customer), subscriptionId: str(o.id), interval };
      if (status === "past_due") {
        // A few days' grace while the card is retried.
        return { userId, plan, proUntil: new Date(now.getTime() + 3 * 86_400_000).toISOString(), customerId: str(o.customer), subscriptionId: str(o.id) };
      }
      return { userId, plan: "free", proUntil: null, customerId: str(o.customer), subscriptionId: str(o.id) };
    }
    case "customer.subscription.deleted":
      return { userId, plan: "free", proUntil: null, customerId: str(o.customer), subscriptionId: str(o.id) };
    default:
      return null;
  }
}

export type PaymentCopy = {
  monthly: string;
  yearly: string;
  save: string;
  perYear: string;
  notConfigured: string;
  redirecting: string;
  failed: string;
  successTitle: string;
  successBody: string;
  successPending: string;
  start: string;
  cancelTitle: string;
  cancelBody: string;
  back: string;
  welcomeAlert: string;
  manage: string;
  /** Plan labels in Settings. */
  planFree: string;
  planMonthly: string;
  planYearly: string;
  opening: string;
  portalFailed: string;
  noCustomer: string;
  usePortal: string;
  /** The success page while the subscription is being confirmed. */
  confirmSlow: string;
  retry: string;
  inactive: string;
  toProjects: string;
  seePlans: string;
};

export const PAYMENT_COPY: Record<Lang, PaymentCopy> = localized({
  he: {
    monthly: "חודשי",
    yearly: "שנתי",
    save: "חיסכון {n}%",
    perYear: "לשנה",
    notConfigured: "התשלומים עדיין לא זמינים. נסו שוב בקרוב 💜",
    redirecting: "מעבירים לדף התשלום המאובטח…",
    failed: "לא הצלחנו לפתוח את דף התשלום. נסו שוב.",
    successTitle: "ברוך הבא ל-Cravio Pro! ⚡",
    successBody: "כל הנעילות נפתחו: ייצוא לחנויות, קרדיטים מורחבים, עורך קוד מלא וסנכרון GitHub.",
    successPending: "מאשרים את התשלום…",
    start: "בואו ניצור משהו מדהים 🚀",
    cancelTitle: "התשלום בוטל",
    cancelBody: "לא חויבתם. אפשר לחזור ולשדרג בכל רגע.",
    back: "חזרה לאפליקציה",
    welcomeAlert: "ברוך הבא ל-Cravio Pro! כל הנעילות נפתחו ⚡",
    manage: "ניהול המנוי",
    planFree: "חינמי",
    planMonthly: "Pro חודשי",
    planYearly: "Pro שנתי",
    opening: "פותחים…",
    portalFailed: "לא הצלחנו לפתוח את ניהול המנוי. נסו שוב בעוד רגע.",
    noCustomer: "עדיין אין מנוי בתשלום בחשבון הזה.",
    usePortal: "כדי לעבור לחינמי, בטלו את המנוי ב\"ניהול המנוי\". המסלול יישאר פעיל עד סוף התקופה ששולמה.",
    confirmSlow: "האישור לוקח יותר זמן מהרגיל. אם חויבתם, המסלול יופעל תוך דקה.",
    retry: "בדיקה שוב",
    inactive: "המנוי הזה כבר לא פעיל, ולכן המסלול לא הופעל. אפשר לבחור מסלול מחדש.",
    toProjects: "ליצירות שלי",
    seePlans: "לצפייה במסלולים",
  },
  en: {
    monthly: "Monthly",
    yearly: "Yearly",
    save: "Save {n}%",
    perYear: "/yr",
    notConfigured: "Payments aren't available yet. Please check back soon 💜",
    redirecting: "Taking you to the secure checkout…",
    failed: "Couldn't open the checkout. Please try again.",
    successTitle: "Welcome to Cravio Pro! ⚡",
    successBody: "Everything is unlocked: store export, extended credits, the full code editor and GitHub sync.",
    successPending: "Confirming your payment…",
    start: "Let's build something amazing 🚀",
    cancelTitle: "Checkout cancelled",
    cancelBody: "You weren't charged. You can upgrade any time.",
    back: "Back to the app",
    welcomeAlert: "Welcome to Cravio Pro! Everything is unlocked ⚡",
    manage: "Manage subscription",
    planFree: "Free",
    planMonthly: "Pro Monthly",
    planYearly: "Pro Yearly",
    opening: "Opening…",
    portalFailed: "We couldn't open subscription management. Please try again in a moment.",
    noCustomer: "There's no paid subscription on this account yet.",
    usePortal: "To switch to Free, cancel in \"Manage subscription\". Your plan stays active until the end of the paid period.",
    confirmSlow: "Confirmation is taking longer than usual. If you were charged, your plan will turn on within a minute.",
    retry: "Check again",
    inactive: "This subscription is no longer active, so no plan was turned on. You can choose a plan again.",
    toProjects: "Go to my creations",
    seePlans: "See plans",
  },
  ar: {
    monthly: "شهري",
    yearly: "سنوي",
    save: "وفّر {n}%",
    perYear: "/سنويًا",
    notConfigured: "المدفوعات غير متاحة بعد. عُد قريبًا 💜",
    redirecting: "ننقلك إلى صفحة الدفع الآمنة…",
    failed: "تعذر فتح صفحة الدفع. حاول مجددًا.",
    successTitle: "مرحبًا بك في Cravio Pro! ⚡",
    successBody: "تم فتح كل شيء: التصدير للمتاجر، أرصدة موسّعة، محرر الكود الكامل ومزامنة GitHub.",
    successPending: "جارٍ تأكيد الدفع…",
    start: "لنصنع شيئًا مذهلًا 🚀",
    cancelTitle: "تم إلغاء الدفع",
    cancelBody: "لم يتم خصم أي مبلغ. يمكنك الترقية في أي وقت.",
    back: "العودة إلى التطبيق",
    welcomeAlert: "مرحبًا بك في Cravio Pro! تم فتح كل شيء ⚡",
    manage: "إدارة الاشتراك",
    planFree: "مجاني",
    planMonthly: "Pro شهري",
    planYearly: "Pro سنوي",
    opening: "جارٍ الفتح…",
    portalFailed: "تعذّر فتح إدارة الاشتراك. حاول مجددًا بعد قليل.",
    noCustomer: "لا يوجد اشتراك مدفوع في هذا الحساب بعد.",
    usePortal: "للانتقال إلى المجاني، ألغِ الاشتراك من «إدارة الاشتراك». تبقى خطتك فعّالة حتى نهاية الفترة المدفوعة.",
    confirmSlow: "يستغرق التأكيد وقتًا أطول من المعتاد. إذا خُصم المبلغ فستُفعّل خطتك خلال دقيقة.",
    retry: "التحقق مجددًا",
    inactive: "هذا الاشتراك لم يعد فعّالًا، لذلك لم تُفعّل أي خطة. يمكنك اختيار خطة من جديد.",
    toProjects: "إلى إبداعاتي",
    seePlans: "عرض الخطط",
  },
  ru: {
    monthly: "Помесячно",
    yearly: "На год",
    save: "Экономия {n}%",
    perYear: "/год",
    notConfigured: "Оплата пока недоступна. Загляните чуть позже 💜",
    redirecting: "Переходим к защищённой оплате…",
    failed: "Не удалось открыть оплату. Попробуйте ещё раз.",
    successTitle: "Добро пожаловать в Cravio Pro! ⚡",
    successBody: "Всё открыто: экспорт в магазины, расширенные кредиты, полный редактор кода и синхронизация с GitHub.",
    successPending: "Подтверждаем оплату…",
    start: "Создадим что-то потрясающее 🚀",
    cancelTitle: "Оплата отменена",
    cancelBody: "Деньги не списаны. Обновиться можно в любой момент.",
    back: "Вернуться в приложение",
    welcomeAlert: "Добро пожаловать в Cravio Pro! Всё открыто ⚡",
    manage: "Управление подпиской",
    planFree: "Бесплатный",
    planMonthly: "Pro помесячно",
    planYearly: "Pro на год",
    opening: "Открываем…",
    portalFailed: "Не удалось открыть управление подпиской. Попробуйте чуть позже.",
    noCustomer: "У этого аккаунта пока нет платной подписки.",
    usePortal: "Чтобы перейти на бесплатный тариф, отмените подписку в «Управление подпиской». Тариф будет действовать до конца оплаченного периода.",
    confirmSlow: "Подтверждение занимает больше времени, чем обычно. Если деньги списаны, тариф включится в течение минуты.",
    retry: "Проверить снова",
    inactive: "Эта подписка больше не активна, поэтому тариф не включён. Можно выбрать тариф заново.",
    toProjects: "К моим творениям",
    seePlans: "Посмотреть тарифы",
  },
  es: {
    monthly: "Mensual",
    yearly: "Anual",
    save: "Ahorra {n}%",
    perYear: "/año",
    notConfigured: "Los pagos aún no están disponibles. Vuelve pronto 💜",
    redirecting: "Te llevamos al pago seguro…",
    failed: "No se pudo abrir el pago. Inténtalo de nuevo.",
    successTitle: "¡Bienvenido a Cravio Pro! ⚡",
    successBody: "Todo desbloqueado: exportación a tiendas, créditos ampliados, editor de código completo y sincronización con GitHub.",
    successPending: "Confirmando tu pago…",
    start: "Creemos algo increíble 🚀",
    cancelTitle: "Pago cancelado",
    cancelBody: "No se te cobró nada. Puedes mejorar tu plan cuando quieras.",
    back: "Volver a la app",
    welcomeAlert: "¡Bienvenido a Cravio Pro! Todo desbloqueado ⚡",
    manage: "Gestionar suscripción",
    planFree: "Gratis",
    planMonthly: "Pro mensual",
    planYearly: "Pro anual",
    opening: "Abriendo…",
    portalFailed: "No pudimos abrir la gestión de la suscripción. Inténtalo de nuevo en un momento.",
    noCustomer: "Esta cuenta aún no tiene una suscripción de pago.",
    usePortal: "Para pasar a Gratis, cancela en «Gestionar suscripción». Tu plan sigue activo hasta el final del periodo pagado.",
    confirmSlow: "La confirmación está tardando más de lo normal. Si se te cobró, tu plan se activará en un minuto.",
    retry: "Comprobar de nuevo",
    inactive: "Esta suscripción ya no está activa, así que no se activó ningún plan. Puedes elegir un plan de nuevo.",
    toProjects: "Ir a mis creaciones",
    seePlans: "Ver planes",
  },
});
export const paymentCopy = (lang: string): PaymentCopy => PAYMENT_COPY[lang as Lang] ?? PAYMENT_COPY.en;
