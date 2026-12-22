import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Crown, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { confirmCheckout } from "@/lib/payments/payments.functions";
import { paymentCopy } from "@/lib/payments/stripe";
import { fireworks } from "@/lib/fireworks";
import { playSystemSound } from "@/lib/sound";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/checkout/success")({
  validateSearch: (s: Record<string, unknown>): { session_id?: string } =>
    typeof s.session_id === "string" && /^cs_[A-Za-z0-9_]+$/.test(s.session_id) ? { session_id: s.session_id } : {},
  head: () => ({ meta: [{ title: "Cravio Pro ⚡" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutSuccess,
});

function CheckoutSuccess() {
  const { lang, dir } = useI18n();
  const pc = paymentCopy(lang);
  const { session_id } = Route.useSearch();
  const confirmFn = useServerFn(confirmCheckout);
  const qc = useQueryClient();
  const [state, setState] = useState<"checking" | "active">("checking");

  useEffect(() => {
    let alive = true;
    const celebrate = () => {
      if (!alive) return;
      setState("active");
      playSystemSound("success");
      fireworks(7, 3200);
      void qc.invalidateQueries({ queryKey: ["my-credits"] });
    };
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!session_id || !data.session) return celebrate();
      // The webhook usually arrives first; this makes sure the plan is on even if it hasn't yet.
      for (let i = 0; i < 4 && alive; i++) {
        const r = await confirmFn({ data: { sessionId: session_id } }).catch(() => null);
        if (!r || r.status !== "pending") break;
        await new Promise((res) => setTimeout(res, 1500));
      }
      celebrate();
    })();
    return () => { alive = false; };
  }, [session_id, confirmFn, qc]);

  return (
    <div dir={dir} className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#07040f] p-6 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_50%_30%,rgba(168,85,247,.45),transparent_70%),radial-gradient(500px_300px_at_50%_90%,rgba(34,211,238,.2),transparent_70%)]" />
      <div className="relative w-full max-w-md rounded-3xl border border-purple-400/40 bg-[#0d0819]/80 p-8 text-center shadow-[0_0_80px_-10px_rgba(168,85,247,.8)] backdrop-blur-2xl">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-purple-600 to-cyan-500 shadow-[0_0_50px_rgba(168,85,247,.9)] motion-safe:animate-pulse">
          {state === "checking" ? <Loader2 className="h-9 w-9 animate-spin" /> : <Crown className="h-10 w-10" />}
        </div>
        <h1 className="mt-5 font-display text-3xl font-black">{state === "checking" ? pc.successPending : pc.successTitle}</h1>
        {state === "active" && <p className="mt-3 text-white/75">{pc.successBody}</p>}
        <Link to="/" className="upgrade-glow mt-7 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-3.5 font-bold shadow-[0_0_30px_rgba(168,85,247,.6)]">
          {pc.start}
        </Link>
      </div>
    </div>
  );
}
