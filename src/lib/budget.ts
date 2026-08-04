export type ModelTier = "fast" | "smart" | "pro";

/** Estimated credit cost per generation, per model tier. */
export const TIER_COST: Record<ModelTier, number> = {
  fast: 0.2,
  smart: 0.8,
  pro: 2.5,
};

export type BudgetSettings = {
  enabled: boolean;
  monthlyLimit: number; // credits per calendar month
  perGenLimit: number; // credits per single generation
  onExceed: "ask" | "downgrade"; // ask for approval, or auto pick a cheaper model
};

export const DEFAULT_BUDGET: BudgetSettings = {
  enabled: true,
  monthlyLimit: 30,
  perGenLimit: 1,
  onExceed: "ask",
};

const KEY = "cravio.budget";
const PRO_KEY = "cravio.pro";

function monthKey() {
  const d = new Date();
  return `cravio.spend.${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function loadBudget(): BudgetSettings {
  if (typeof window === "undefined") return DEFAULT_BUDGET;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_BUDGET;
    return { ...DEFAULT_BUDGET, ...(JSON.parse(raw) as Partial<BudgetSettings>) };
  } catch {
    return DEFAULT_BUDGET;
  }
}

export function saveBudget(b: BudgetSettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(b));
}

export function getSpend(): number {
  if (typeof window === "undefined") return 0;
  return Number(window.localStorage.getItem(monthKey()) ?? 0);
}

export function addSpend(amount: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(monthKey(), String(getSpend() + amount));
}

export function resetSpend() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(monthKey(), "0");
}

export function isPro(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(PRO_KEY) === "1";
}

export function setPro(v: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRO_KEY, v ? "1" : "0");
}

export type BudgetDecision =
  | { action: "allow"; tier: ModelTier }
  | { action: "downgrade"; tier: ModelTier; from: ModelTier; reason: string }
  | { action: "ask"; tier: ModelTier; reason: string }
  | { action: "block"; reason: string };

const ORDER: ModelTier[] = ["fast", "smart", "pro"];

/** Decide what to do with a requested generation given the budget settings. */
export function checkBudget(tier: ModelTier, b: BudgetSettings, spent: number): BudgetDecision {
  if (!b.enabled || isPro()) return { action: "allow", tier };

  const cost = TIER_COST[tier];
  const overPerGen = cost > b.perGenLimit;
  const overMonthly = spent + cost > b.monthlyLimit;
  if (!overPerGen && !overMonthly) return { action: "allow", tier };

  const reason = overPerGen
    ? `היצירה הזו עולה כ-${cost} קרדיטים, מעל המגבלה שלך ליצירה (${b.perGenLimit})`
    : `זה יחרוג מהמגבלה החודשית שלך (${spent.toFixed(1)}/${b.monthlyLimit} קרדיטים)`;

  if (b.onExceed === "downgrade") {
    const cheaper = ORDER.filter(
      (t) => TIER_COST[t] <= b.perGenLimit && spent + TIER_COST[t] <= b.monthlyLimit,
    ).pop();
    if (cheaper && cheaper !== tier) return { action: "downgrade", tier: cheaper, from: tier, reason };
    return { action: "block", reason };
  }

  return { action: "ask", tier, reason };
}
