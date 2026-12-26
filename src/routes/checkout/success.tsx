import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Crown, Loader2, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { confirmCheckout } from "@/lib/payments/payments.functions";
import { getMyCredits } from "@/lib/credits.functions";
import { paymentCopy } from "@/lib/payments/stripe";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { fireworks } from "@/lib/fireworks";
import { playSystemSound } from "@/lib/sound";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/checkout/success")({
  validateSearch: (s: Record<string, unknown>): { session_id?: string } =>
    typeof s.session_id === "string" && /^cs_[A-Za-z0-9_]+$/.test(s.session_id) ? { session_id: s.session_id } : {},
  head: () => ({
    meta: [
      { title: "Cravio Pro · Confirming your plan" },
      { name: "description", content: "Confirming your Cravio Pro subscription." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Cravio Pro" },
      { property: "og:description", content: "Confirming your Cravio Pro subscription." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutSuccess,
});

type State = "checking" | "active" | "slow" | "inactive";

function CheckoutSuccess() {
  const { lang, dir } = useI18n();
  const pc = paymentCopy(lang);
  const { session_id } = Route.useSearch();
  const confirmFn = useServerFn(confirmCheckout);
  const creditsFn = useServerFn(getMyCredits);
  const qc = useQueryClient();
  const [state, setState] = useState<State>("checking");
  const celebrated = useRef(false);

  /**
   * Confirms the plan: asks Stripe (through the server) a few times, then the credits themselves,
   * since the webhook may have turned the plan on already. Celebrates only a real, active plan.
   */
  const check = useCallback(async () => {
    setState("checking");
    const { data } = await supabase.auth.getSession();
    if (data.session && session_id) {
      for (let i = 0; i < 5; i++) {
        const r = await confirmFn({ data: { sessionId: session_id } }).catch(() => null);
        if (r?.status === "active") return "active" as const;
        if (r?.status === "inactive") return "inactive" as const;
        await new Promise((res) => setTimeout(res, 1500));
      }
    }
    if (data.session) {
      const credits = await creditsFn().catch(() => null);
      if (credits?.isPro) return "active" as const;
    }
    return "slow" as const;
  }, [session_id, confirmFn, creditsFn]);

  const run = useCallback(() => {
    let alive = true;
    void check().then((next) => {
      if (!alive) return;
      setState(next);
      void qc.invalidateQueries({ queryKey: ["my-credits"] });
      void qc.invalidateQueries({ queryKey: ["billing-summary"] });
      if (next === "active" && !celebrated.current) {
        celebrated.current = true;
        playSystemSound("success");
        fireworks(7, 3200);
      }
    });
    return () => {
      alive = false;
    };
  }, [check, qc]);

  useEffect(() => run(), [run]);

  const title =
    state === "checking" ? pc.successPending : state === "active" ? pc.successTitle : state === "inactive" ? pc.cancelTitle : pc.successPending;

  return (
    <div dir={dir} className="relative grid min-h-dvh place-items-center overflow-hidden bg-background p-6 text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_50%_30%,color-mix(in_oklab,var(--primary)_40%,transparent),transparent_70%)]" />
      <div className="glass relative w-full max-w-md rounded-3xl p-8 text-center" aria-live="polite">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-purple-600 to-cyan-500 text-white shadow-[0_0_50px_rgba(168,85,247,.6)]">
          {state === "checking" ? (
            <Loader2 className="h-9 w-9 animate-spin" />
          ) : state === "active" ? (
            <Crown className="h-10 w-10" />
          ) : (
            <CircleAlert className="h-10 w-10" />
          )}
        </div>
        <h1 className="mt-5 font-display text-3xl font-black">{title}</h1>
        {state === "active" && <p className="mt-3 text-muted-foreground">{pc.successBody}</p>}
        {state === "slow" && <p className="mt-3 text-muted-foreground">{pc.confirmSlow}</p>}
        {state === "inactive" && <p className="mt-3 text-muted-foreground">{pc.inactive}</p>}

        <div className="mt-7 flex flex-col gap-2">
          {state === "slow" && (
            <button
              type="button"
              onClick={run}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 font-bold text-primary-foreground"
            >
              <RotateCcw className="h-4 w-4" /> {pc.retry}
            </button>
          )}
          {state === "inactive" && (
            <Link
              to="/"
              onClick={() => window.setTimeout(() => openCreditPlans({ mode: "plans" }), 300)}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-primary px-5 py-3.5 font-bold text-primary-foreground"
            >
              {pc.seePlans}
            </Link>
          )}
          {state !== "checking" && (
            <Link
              to={state === "active" ? "/" : "/projects"}
              className={
                state === "active"
                  ? "upgrade-glow inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-3.5 font-bold text-white"
                  : "inline-flex w-full items-center justify-center rounded-2xl border border-border px-5 py-3 font-semibold hover:bg-secondary"
              }
            >
              {state === "active" ? pc.start : pc.toProjects}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
