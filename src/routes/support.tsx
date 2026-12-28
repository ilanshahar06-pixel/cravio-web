import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ChevronDown, Copy, Mail } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY, SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/legal";
import { LegalPage, legalHead } from "@/components/legal/LegalPage";
import { SupportTickets } from "@/components/support/SupportTickets";
import { parseSupportSearch } from "@/lib/support/prefill";

export const Route = createFileRoute("/support")({
  head: () =>
    legalHead(
      "Support",
      "Submit a Cravio support ticket, follow your replies, and find answers about credits, subscriptions, publishing and accounts.",
      "/support",
    ),
  // "Contact support" links fill in the form; everything untrusted is dropped or cleaned here.
  validateSearch: parseSupportSearch,
  component: SupportPage,
});

function SupportPage() {
  const { lang } = useI18n();
  const c = LEGAL_COPY[lang];
  const prefill = Route.useSearch();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      toast.success(c.copied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the address is on screen to select by hand.
    }
  }

  return (
    <LegalPage title={c.support} intro={c.supportIntro} showUpdated={false}>
      <section aria-labelledby="contact" className="glass rounded-2xl p-5">
        <h2 id="contact" className="flex items-center gap-2 text-lg font-semibold">
          <Mail className="h-5 w-5 text-primary" /> {c.contactTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.contactBody}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span dir="ltr" className="min-w-0 select-all break-all rounded-xl border border-border bg-secondary/50 px-3 py-2 font-mono text-sm">
            {SUPPORT_EMAIL}
          </span>
          <button
            type="button"
            onClick={() => void copy()}
            aria-label={`${c.copy} ${SUPPORT_EMAIL}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {c.copy}
          </button>
          <a
            href={SUPPORT_MAILTO}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Mail className="h-4 w-4" /> {c.email}
          </a>
        </div>
      </section>

      <SupportTickets prefill={prefill} />

      <section aria-labelledby="faq">
        <h2 id="faq" className="mb-3 text-lg font-semibold">{c.faqTitle}</h2>
        <div className="space-y-2">
          {c.faq.map((f) => (
            <details key={f.q} className="glass group rounded-2xl px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </LegalPage>
  );
}
