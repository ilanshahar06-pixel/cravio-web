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
      toast.error(e instanceof Error && e.message ? e.message : c.failed);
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
      paymentsNote
      currentPlan={credits.data && credits.data.plan !== "free" ? credits.data.plan : null}
      onChoosePlan={(plan: PlanId) =>
        save(() => chooseFn({ data: { plan } }), fill(c.activated, { plan: c.names[plan] }))
      }
      onDepletedChoice={(choice: DepletedChoice) =>
        save(() => overageFn({ data: { choice } }), choice === "payg" ? c.paygOn : c.waitOn)
      }
    />
  );
}
