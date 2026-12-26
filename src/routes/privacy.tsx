import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY } from "@/lib/legal";
import { LegalPage, LegalSections, legalHead } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () =>
    legalHead(
      "Privacy Policy",
      "What Cravio collects, why, how AI processing and payments work, and the choices you have over your data.",
      "/privacy",
    ),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { lang } = useI18n();
  const c = LEGAL_COPY[lang];
  return (
    <LegalPage title={c.privacy} intro={c.privacyIntro}>
      <LegalSections sections={c.privacySections} />
    </LegalPage>
  );
}
