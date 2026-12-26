import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY, LEGAL_PATHS, LEGAL_UPDATED, type LegalSection } from "@/lib/legal";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";

/** The shared frame of Privacy, Terms and Support: title, back link, readable column, footer links. */
export function LegalPage({
  title,
  intro,
  showUpdated = true,
  children,
}: {
  title: string;
  intro: string;
  showUpdated?: boolean;
  children: ReactNode;
}) {
  const { lang, dir, locale } = useI18n();
  const c = LEGAL_COPY[lang];
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const updated = new Date(`${LEGAL_UPDATED}T00:00:00Z`).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  return (
    <div dir={dir} className="min-h-screen px-4 pb-16 pt-5 text-foreground sm:px-6">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <Back className="h-4 w-4" /> {c.back}
        </Link>
        <LanguageSwitcher />
      </div>
      <main className="mx-auto mt-6 max-w-3xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{title}</h1>
        {showUpdated && (
          <p className="mt-2 text-xs text-muted-foreground">
            {c.updated}: <time dateTime={LEGAL_UPDATED}>{updated}</time>
          </p>
        )}
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{intro}</p>
        <div className="mt-8 space-y-6">{children}</div>
      </main>
      <footer className="mx-auto mt-12 flex max-w-3xl flex-wrap gap-x-5 gap-y-2 border-t border-border pt-5 text-sm text-muted-foreground">
        <Link to={LEGAL_PATHS.privacy} className="hover:text-foreground">{c.privacy}</Link>
        <Link to={LEGAL_PATHS.terms} className="hover:text-foreground">{c.terms}</Link>
        <Link to={LEGAL_PATHS.support} className="hover:text-foreground">{c.support}</Link>
      </footer>
    </div>
  );
}

export function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <>
      {sections.map((s, i) => (
        <section key={s.h} aria-labelledby={`legal-${i}`} className="glass rounded-2xl p-5">
          <h2 id={`legal-${i}`} className="text-lg font-semibold">{s.h}</h2>
          <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
            {s.p.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** Head tags for a legal page (absolute image only, never relative). */
export function legalHead(title: string, description: string, path: string) {
  const full = `${title} · Cravio`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://cravio-web.lovable.app${path}` },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: full },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: `https://cravio-web.lovable.app${path}` }],
  };
}
