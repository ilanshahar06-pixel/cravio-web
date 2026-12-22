import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, HeartHandshake } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { paymentCopy } from "@/lib/payments/stripe";

export const Route = createFileRoute("/checkout/cancel")({
  head: () => ({ meta: [{ title: "Cravio" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutCancel,
});

function CheckoutCancel() {
  const { lang, dir } = useI18n();
  const pc = paymentCopy(lang);
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  return (
    <div dir={dir} className="relative grid min-h-dvh place-items-center bg-[#07040f] p-6 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(500px_300px_at_50%_35%,rgba(168,85,247,.25),transparent_70%)]" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0819]/80 p-8 text-center shadow-[0_0_50px_-12px_rgba(168,85,247,.6)] backdrop-blur-2xl">
        <HeartHandshake className="mx-auto h-12 w-12 text-purple-300 drop-shadow-[0_0_14px_rgba(168,85,247,.8)]" />
        <h1 className="mt-4 font-display text-2xl font-bold">{pc.cancelTitle}</h1>
        <p className="mt-2 text-white/70">{pc.cancelBody}</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-white/15 px-5 py-3 font-semibold hover:bg-white/10">
          <Back size={16} /> {pc.back}
        </Link>
      </div>
    </div>
  );
}
