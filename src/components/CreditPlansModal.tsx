import { YEARLY_DISCOUNT, paymentCopy, priceCents, type BillingInterval } from "@/lib/payments/stripe";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Crown,
  Loader2,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import {
  ACTION_COSTS,
  ACTION_ORDER,
  CREDIT_PLANS,
  FEATURED_PLAN,
  PAYG_LIVE,
  actionsPerMonth,
  costLabel,
  creditPlansCopy,
  fill,
  formatNumber,
  formatPrice,
  planById,
  savingsPercent,
  type ActionWeight,
  type CreditPlan,
  type DepletedChoice,
  type PlanId,
} from "@/lib/credit-plans";

export type CreditPlansMode = "plans" | "depleted";

const WEIGHT_STYLE: Record<ActionWeight, string> = {
  light: "text-cyan-300 border-cyan-400/30 bg-cyan-400/10",
  medium: "text-purple-200 border-purple-400/35 bg-purple-500/15",
  heavy: "text-fuchsia-200 border-fuchsia-400/35 bg-fuchsia-500/15",
  advisory: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
};

/**
 * The credit plans, with what each action costs, and the dialog shown when the monthly credits run
 * out (`mode="depleted"`): wait for the reset on the daily free limits, or go on pay-as-you-go.
 * It only shows the choices; what a choice does is up to `onChoosePlan` and `onDepletedChoice`
 * (either may return a promise, and the button shows it working until it settles).
 */
export function CreditPlansModal({
  open,
  onOpenChange,
  lang,
  dir,
  mode = "plans",
  reason,
  paymentsNote = false,
  currentPlan = null,
  onChoosePlan,
  onDepletedChoice,
  billing = false,
  onManage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lang: Lang;
  dir: "rtl" | "ltr";
  mode?: CreditPlansMode;
  /** Why it opened: today's free credits, or the plan's week or month ran out (month by default). */
  reason?: "day" | "week" | "month";
  /** Says that plans turn on free of charge while payments aren't connected. */
  paymentsNote?: boolean;
  currentPlan?: PlanId | null;
  onChoosePlan?: (plan: PlanId, interval: BillingInterval) => void | Promise<void>;
  onDepletedChoice?: (choice: DepletedChoice) => void | Promise<void>;
  /** Shows the monthly / yearly switch (real payments). */
  billing?: boolean;
  /** Opens the billing portal (change card, switch or cancel). */
  onManage?: () => void | Promise<void>;
}) {
  const pc = paymentCopy(lang);
  const [interval, setInterval] = useState<BillingInterval>("month");
  const c = creditPlansCopy(lang);
  // The depleted dialog can open the plans ("or upgrade") and come back.
  const [view, setView] = useState<CreditPlansMode>(mode);
  const [selected, setSelected] = useState<PlanId>(currentPlan ?? FEATURED_PLAN);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setView(mode);
      setSelected(currentPlan ?? FEATURED_PLAN);
      setPending(null);
    }
  }, [open, mode, currentPlan]);

  async function run(key: string, action: (() => void | Promise<void>) | undefined) {
    if (pending) return;
    setPending(key);
    try {
      await action?.();
      onOpenChange(false);
    } catch {
      // The handler shows its own error; the dialog stays open to try again.
    } finally {
      setPending(null);
    }
  }

  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const wide = view === "plans";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          className={`fixed left-1/2 top-1/2 z-[81] flex max-h-[92dvh] w-[calc(100vw-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0c0817]/90 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_60px_rgba(168,85,247,0.22)] outline-none backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 ${wide ? "max-w-4xl" : "max-w-lg"}`}
        >
          {/* Soft neon light behind the glass. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(600px_260px_at_15%_-10%,rgba(168,85,247,0.28),transparent_70%),radial-gradient(520px_240px_at_95%_110%,rgba(34,211,238,0.16),transparent_70%)]"
          />
          <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
            <div className="min-w-0">
              {view === "plans" && mode === "depleted" && (
                <button
                  type="button"
                  onClick={() => setView("depleted")}
                  className="mb-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <Back className="h-3.5 w-3.5" /> {c.back}
                </button>
              )}
              <Dialog.Title className="text-xl font-extrabold tracking-tight sm:text-2xl">
                {view === "plans" ? (
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-purple-700 dark:text-purple-300 drop-shadow-[0_0_8px_rgba(168,85,247,0.9)]" />
                    {c.title}
                  </span>
                ) : reason === "week" ? (
                  c.depletedTitleWeek
                ) : (
                  c.depletedTitle
                )}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-white/60">
                {view === "plans"
                  ? reason === "day" && mode === "plans"
                    ? c.outToday
                    : c.sub
                  : c.depletedSub}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label={c.close}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
            {view === "plans" ? (
              <>
                {/* Monthly / yearly is always shown, so the yearly saving is clear even before live checkout. */}
                <PlansGrid
                  lang={lang}
                  billing={billing}
                  interval={interval}
                  onInterval={setInterval}
                  selected={selected}
                  onSelect={setSelected}
                  currentPlan={currentPlan}
                  pending={pending}
                  onChoose={(id) => run(id, onChoosePlan && (() => onChoosePlan(id, interval)))}
                />
                <CostLegend lang={lang} plan={planById(selected)} />
                {paymentsNote && (
                  <p className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] px-3 py-2 text-center text-xs text-cyan-100/85">
                    {c.freeForNow}
                  </p>
                )}
                {onManage && currentPlan && (
                  <div className="mt-3 text-center">
                    <button type="button" onClick={() => void onManage()} className="text-xs font-semibold text-cyan-200 underline-offset-2 hover:underline">{pc.manage}</button>
                  </div>
                )}
                <p className="mt-3 text-center text-[11px] text-white/40">{c.footnote}</p>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                <ChoiceCard
                  icon={<Clock className="h-5 w-5 text-cyan-300" />}
                  title={c.waitTitle}
                  body={reason === "week" ? c.waitBodyWeek : c.waitBody}
                  cta={c.waitCta}
                  tone="cyan"
                  busy={pending === "wait"}
                  disabled={!!pending}
                  onClick={() => run("wait", onDepletedChoice && (() => onDepletedChoice("wait")))}
                />
                {PAYG_LIVE && <ChoiceCard
                  icon={<Zap className="h-5 w-5 text-purple-200" />}
                  title={c.paygTitle}
                  body={c.paygBody}
                  cta={c.paygCta}
                  badge={c.paygBadge}
                  tone="purple"
                  busy={pending === "payg"}
                  disabled={!!pending}
                  onClick={() => run("payg", onDepletedChoice && (() => onDepletedChoice("payg")))}
                />}
                <button
                  type="button"
                  onClick={() => setView("plans")}
                  className="mx-auto mt-1 rounded-full px-3 py-1.5 text-sm font-semibold text-purple-200/90 underline-offset-4 transition hover:text-white hover:underline"
                >
                  {c.seePlans}
                </button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * The monthly / yearly switch and the plan cards. The switch is always there: prices follow the
 * chosen interval whether or not live checkout is connected (`billing`); choosing a plan without
 * live checkout stays the honest free-for-now activation handled by the caller.
 */
export function PlansGrid({
  lang,
  billing,
  interval,
  onInterval,
  selected,
  onSelect,
  currentPlan,
  pending,
  onChoose,
}: {
  lang: Lang;
  billing: boolean;
  interval: BillingInterval;
  onInterval: (i: BillingInterval) => void;
  selected: PlanId;
  onSelect: (id: PlanId) => void;
  currentPlan: PlanId | null;
  pending: string | null;
  onChoose: (id: PlanId) => void;
}) {
  const pc = paymentCopy(lang);
  const c = creditPlansCopy(lang);
  return (
    <div data-billing={billing ? "live" : "preview"}>
      <div className="mb-4 flex justify-center">
        <div role="radiogroup" aria-label={`${pc.monthly} / ${pc.yearly}`} className="inline-flex rounded-full border border-white/10 bg-black/40 p-1 text-sm">
          {(["month", "year"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={interval === k} onClick={() => onInterval(k)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-semibold transition ${interval === k ? "bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-[0_0_16px_rgba(168,85,247,.6)]" : "text-white/60 hover:text-white"}`}>
              {k === "month" ? pc.monthly : pc.yearly}
              {k === "year" && <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">{fill(pc.save, { n: YEARLY_DISCOUNT * 100 })}</span>}
            </button>
          ))}
        </div>
      </div>
      <div role="radiogroup" aria-label={c.title} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CREDIT_PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            lang={lang}
            selected={selected === plan.id}
            current={currentPlan === plan.id}
            busy={pending === plan.id}
            disabled={!!pending}
            interval={interval}
            onSelect={() => onSelect(plan.id)}
            onChoose={() => onChoose(plan.id)}
          />
        ))}
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  lang,
  selected,
  current,
  busy,
  disabled,
  interval = "month",
  onSelect,
  onChoose,
}: {
  interval?: BillingInterval;
  plan: CreditPlan;
  lang: Lang;
  selected: boolean;
  current: boolean;
  busy: boolean;
  disabled: boolean;
  onSelect: () => void;
  onChoose: () => void;
}) {
  const c = creditPlansCopy(lang);
  const save = savingsPercent(plan);
  const featured = !!plan.featured;
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative flex cursor-pointer flex-col rounded-2xl border p-4 outline-none transition focus-visible:ring-2 focus-visible:ring-purple-400 ${
        featured
          ? "border-purple-400/60 bg-gradient-to-b from-purple-500/20 to-white/[0.03] shadow-[0_0_32px_rgba(168,85,247,0.35)]"
          : "border-white/10 bg-white/[0.04] hover:border-white/20"
      } ${selected ? "ring-2 ring-cyan-300/70" : ""}`}
    >
      {featured && (
        <span className="absolute -top-2.5 start-4 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-2.5 py-0.5 text-[11px] font-bold shadow-[0_0_14px_rgba(217,70,239,0.7)]">
          <Crown className="h-3 w-3" /> {c.featured}
        </span>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-white/85" dir="ltr">
          {c.names[plan.id]}
        </span>
        {current && (
          <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            {c.current}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-white/50">{c.blurbs[plan.id]}</p>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="text-3xl font-black tracking-tight" dir="ltr">
          {formatPrice(interval === "year" ? priceCents(plan.id, "year") / 100 : plan.price, lang)}
        </span>
        <span className="text-xs text-white/50">{interval === "year" ? paymentCopy(lang).perYear : c.perMonth}</span>
      </div>
      {interval === "year" && (
        <p className="text-[11px] text-emerald-300/80" dir="ltr">≈ {formatPrice(Math.round(priceCents(plan.id, "year") / 12) / 100, lang)}{c.perMonth.startsWith("/") ? c.perMonth : ` ${c.perMonth}`}</p>
      )}
      <ul className="mt-3 flex flex-1 flex-col gap-1.5 text-sm">
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
          <span className="font-semibold">
            {fill(c.monthly, { n: formatNumber(plan.monthly, lang) })}
          </span>
        </li>
        <li className="flex items-start gap-2 text-white/70">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/70" />
          {plan.weekly ? fill(c.weekly, { n: formatNumber(plan.weekly, lang) }) : c.noWeekly}
        </li>
        {save > 0 && (
          <li className="flex items-start gap-2 text-emerald-300/90">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
            {fill(c.save, { n: formatNumber(save, lang) })}
          </li>
        )}
      </ul>
      <button
        type="button"
        disabled={disabled || current}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
          onChoose();
        }}
        className={`mt-4 flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition disabled:cursor-default ${
          current
            ? "border border-white/10 text-white/45"
            : featured
              ? "bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.6)] hover:brightness-110 disabled:opacity-60"
              : "border border-white/15 bg-white/5 text-white hover:border-cyan-300/50 hover:bg-cyan-400/10 hover:shadow-[0_0_14px_rgba(34,211,238,0.3)] disabled:opacity-60"
        }`}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {current ? c.current : c.choose}
      </button>
    </div>
  );
}

/** What each kind of action costs, and about how many of it the selected plan pays for. */
function CostLegend({ lang, plan }: { lang: Lang; plan: CreditPlan }) {
  const c = creditPlansCopy(lang);
  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-sm font-bold">{c.costsTitle}</h3>
        <p className="text-xs text-white/50">
          {fill(c.onPlan, { plan: c.names[plan.id] })}{" "}
          <span className="font-semibold text-cyan-200">
            {fill(c.monthly, { n: formatNumber(plan.monthly, lang) })}
          </span>
        </p>
      </div>
      <p className="mt-0.5 text-xs text-white/45">{c.costsSub}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {ACTION_ORDER.map((w) => {
          const n = actionsPerMonth(plan, w);
          return (
            <li
              key={w}
              className="flex flex-col gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white/85">{c.weights[w]}</span>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${WEIGHT_STYLE[w]}`}
                >
                  {costLabel(w, lang)}
                </span>
              </div>
              <span className="text-[11px] leading-snug text-white/45">{c.examples[w]}</span>
              <span className="text-[11px] font-semibold text-white/70">
                {ACTION_COSTS[w].max === 0
                  ? c.unlimited
                  : fill(c.perMonthAbout, { n: formatNumber(n ?? 0, lang) })}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ChoiceCard({
  icon,
  title,
  body,
  cta,
  badge,
  tone,
  busy,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  cta: string;
  badge?: string;
  tone: "cyan" | "purple";
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const purple = tone === "purple";
  return (
    <div
      className={`rounded-2xl border p-4 ${
        purple
          ? "border-purple-400/50 bg-gradient-to-b from-purple-500/20 to-white/[0.03] shadow-[0_0_28px_rgba(168,85,247,0.3)]"
          : "border-cyan-400/25 bg-cyan-400/[0.05]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${purple ? "border-purple-400/40 bg-purple-500/20" : "border-cyan-400/30 bg-cyan-400/10"}`}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold">{title}</h3>
            {badge && (
              <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-white/60">{body}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-60 ${
          purple
            ? "bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.6)] hover:brightness-110"
            : "border border-cyan-300/40 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/20 hover:shadow-[0_0_14px_rgba(34,211,238,0.35)]"
        }`}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {cta}
      </button>
    </div>
  );
}
