import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, HeartHandshake, Zap } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { paymentCopy } from "@/lib/payments/stripe";
import { openCreditPlans } from "@/lib/credit-plans-store";

export const Route = createFileRoute("/checkout/cancel")({
  head: () => ({
    meta: [
      { title: "Checkout cancelled · Cravio" },
      { name: "description", content: "Your Cravio checkout was cancelled and you were not charged." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Checkout cancelled · Cravio" },
      { property: "og:description", content: "Your Cravio checkout was cancelled and you were not charged." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutCancel,
});

function CheckoutCancel() {
  const { lang, dir } = useI18n();
  const pc = paymentCopy(lang);
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  return (
    <div dir={dir} className="relative grid min-h-dvh place-items-center bg-background p-6 text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(500px_300px_at_50%_35%,color-mix(in_oklab,var(--primary)_25%,transparent),transparent_70%)]" />
      <main className="glass relative w-full max-w-md rounded-3xl p-8 text-center">
        <HeartHandshake className="mx-auto h-12 w-12 text-primary" />
        <h1 className="mt-4 font-display text-2xl font-bold">{pc.cancelTitle}</h1>
        <p className="mt-2 text-muted-foreground">{pc.cancelBody}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link
            to="/"
            onClick={() => window.setTimeout(() => openCreditPlans({ mode: "plans" }), 300)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
          >
            <Zap size={16} /> {pc.seePlans}
          </Link>
          <Link to="/projects" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border px-5 py-3 font-semibold hover:bg-secondary">
            <Back size={16} /> {pc.toProjects}
          </Link>
        </div>
      </main>
    </div>
  );
}
