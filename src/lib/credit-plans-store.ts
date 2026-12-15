// Opens the credit plans window from anywhere: an upgrade button, or a build stopped for credits.
// The window itself is rendered once, by CreditPlansHost at the app's root.

export type CreditPlansRequest = {
  mode: "plans" | "depleted";
  /** Why it opened: today's free credits, or the plan's week or month ran out. */
  reason?: "day" | "week" | "month";
  /** A build stopped for credits, sent again once the person chooses how to go on. */
  retryProjectId?: string;
};

type Listener = (req: CreditPlansRequest | null) => void;
const listeners = new Set<Listener>();
let current: CreditPlansRequest | null = null;

export function openCreditPlans(req: CreditPlansRequest = { mode: "plans" }) {
  current = req;
  for (const l of listeners) l(current);
}

export function closeCreditPlans() {
  current = null;
  for (const l of listeners) l(null);
}

export function subscribeCreditPlans(l: Listener): () => void {
  listeners.add(l);
  l(current);
  return () => listeners.delete(l);
}

/** The request for a build stopped for credits: the depleted dialog for a plan, plans for free. */
export function requestForCreditsError(
  reason: "day" | "week" | "month",
  retryProjectId?: string,
): CreditPlansRequest {
  return { mode: reason === "day" ? "plans" : "depleted", reason, retryProjectId };
}
