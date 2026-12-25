import { Hammer, Loader2, Sparkles } from "lucide-react";
import { localized, type Lang } from "@/lib/langs";

export const BUILD_OFFER_COPY = localized({
  he: { title: "בנה את זה עכשיו", hint: "קרביו יתחיל לבנות מיד לפי התוכנית:", cta: "בנה את זה עכשיו", busy: "מתחיל…" },
  en: { title: "Build this now", hint: "Cravio will start building right away from this plan:", cta: "Build this now", busy: "Starting…" },
  ar: { title: "ابنِ هذا الآن", hint: "سيبدأ Cravio البناء فورًا وفق هذه الخطة:", cta: "ابنِ هذا الآن", busy: "جارٍ البدء…" },
  ru: { title: "Собрать прямо сейчас", hint: "Cravio сразу начнёт сборку по этому плану:", cta: "Собрать сейчас", busy: "Запуск…" },
  es: { title: "Constrúyelo ahora", hint: "Cravio empezará a construir ya con este plan:", cta: "Constrúyelo ahora", busy: "Empezando…" },
});

/** The "Build this now" card shown under an advisory answer that offered a build. */
export function BuildOfferCard({
  lang,
  prompt,
  onBuild,
  busy = false,
  disabled = false,
}: {
  lang: Lang;
  prompt: string;
  onBuild: (prompt: string) => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const c = BUILD_OFFER_COPY[lang];
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-primary/35 bg-gradient-to-br from-primary/15 via-card/60 to-cyan-400/10 p-3 shadow-[0_10px_30px_-18px_var(--primary)] backdrop-blur-xl">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Sparkles className="h-4 w-4 shrink-0 text-primary" />
        {c.title}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
      <p dir="auto" className="mt-2 line-clamp-4 rounded-xl border border-border/60 bg-background/50 px-3 py-2 text-[13px] leading-6 text-foreground/90">
        {prompt}
      </p>
      <button
        type="button"
        disabled={busy || disabled}
        onClick={() => onBuild(prompt)}
        className="home-send mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hammer className="h-4 w-4" />}
        {busy ? c.busy : c.cta}
      </button>
    </div>
  );
}
