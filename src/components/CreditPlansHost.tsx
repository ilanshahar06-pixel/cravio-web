import { getPaymentsStatus, openBillingPortal, startCheckout } from "@/lib/payments/payments.functions";
import { billingErrorCode, billingErrorText, paymentCopy, type BillingInterval } from "@/lib/payments/stripe";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditPlansModal } from "@/components/CreditPlansModal";
import { useI18n } from "@/lib/i18n";
import { choosePlan, getMyCredits, setOverageChoice } from "@/lib/credits.functions";
import { creditPlansCopy, fill, type DepletedChoice, type PlanId } from "@/lib/credit-plans";
import {
  closeCreditPlans,
  subscribeCreditPlans,
  type CreditPlansRequest,
} from "@/lib/credit-plans-store";
import { retryBuild } from "@/lib/background-jobs";

/**
 * The credit plans window, once for the whole app. Anything can open it with openCreditPlans();
 * a choice is saved on the server, and a build that stopped for credits is sent again.
 */
export function CreditPlansHost() {
  const { lang, dir } = useI18n();
  const qc = useQueryClient();
  const [req, setReq] = useState<CreditPlansRequest | null>(null);
  useEffect(() => subscribeCreditPlans(setReq), []);
  const creditsFn = useServerFn(getMyCredits);
  const chooseFn = useServerFn(choosePlan);
  const checkoutFn = useServerFn(startCheckout);
  const portalFn = useServerFn(openBillingPortal);
  const statusFn = useServerFn(getPaymentsStatus);
  const payments = useQuery({ queryKey: ["payments-status"], queryFn: () => statusFn(), enabled: !!req, staleTime: 5 * 60_000 });
  const pc = paymentCopy(lang);
  const overageFn = useServerFn(setOverageChoice);
  const credits = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => creditsFn(),
    enabled: !!req,
    staleTime: 10_000,
  });
  const c = creditPlansCopy(lang);

  async function save<T>(work: () => Promise<T>, done: string) {
    try {
      const state = await work();
      qc.setQueryData(["my-credits"], state);
      void qc.invalidateQueries({ queryKey: ["my-credits"] });
      void qc.invalidateQueries({ queryKey: ["fixes"] });
      toast.success(done);
      if (req?.retryProjectId) retryBuild(req.retryProjectId);
    } catch (e) {
      toast.error(billingErrorText(billingErrorCode(e instanceof Error ? e.message : ""), pc));
      throw e; // keeps the window open
    }
  }

  return (
    <CreditPlansModal
      open={!!req}
      onOpenChange={(open) => {
        if (!open) closeCreditPlans();
      }}
      lang={lang}
      dir={dir}
      mode={req?.mode ?? "plans"}
      reason={req?.reason}
      paymentsNote={!payments.data?.live}
      billing={!!payments.data?.live}
      onManage={payments.data?.live ? async () => {
        const r = await portalFn().catch(() => ({ failed: true as const }));
        if ("url" in r && r.url) window.location.assign(r.url);
        else toast.error("noCustomer" in r ? pc.noCustomer : "notConfigured" in r ? pc.notConfigured : pc.portalFailed);
      } : undefined}
      currentPlan={credits.data && credits.data.plan !== "free" ? credits.data.plan : null}
      onChoosePlan={async (plan: PlanId, interval: BillingInterval) => {
        // Real payments: off to Stripe Checkout. Without a key: the free-for-now mode.
        if (payments.data?.live) {
          try {
            const r = await checkoutFn({ data: { plan, interval, origin: window.location.origin } });
            if ("url" in r && r.url) {
              toast(pc.redirecting);
              window.location.assign(r.url);
              await new Promise(() => {}); // keeps the button busy while the page changes
            }
            // Payments switched off on the server since this window opened: say so, never charge-free.
            toast.error(pc.notConfigured);
            throw new Error("BILLING_NOT_CONFIGURED");
          } catch (e) {
            if (!(e instanceof Error && e.message === "BILLING_NOT_CONFIGURED")) toast.error(billingErrorText(billingErrorCode(e instanceof Error ? e.message : ""), pc));
            throw e;
          }
        }
        return save(() => chooseFn({ data: { plan } }), fill(c.activated, { plan: c.names[plan] }));
      }}
      onDepletedChoice={(choice: DepletedChoice) =>
        save(() => overageFn({ data: { choice } }), choice === "payg" ? c.paygOn : c.waitOn)
      }
    />
  );
}
