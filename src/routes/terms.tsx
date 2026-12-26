import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY } from "@/lib/legal";
import { LegalPage, LegalSections, legalHead } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () =>
    legalHead(
      "Terms of Service",
      "The rules for using Cravio: your account, your content, acceptable use, publishing, plans and payments.",
      "/terms",
    ),
  component: TermsPage,
});

function TermsPage() {
  const { lang } = useI18n();
  const c = LEGAL_COPY[lang];
  return (
    <LegalPage title={c.terms} intro={c.termsIntro}>
      <LegalSections sections={c.termsSections} />
    </LegalPage>
  );
}
