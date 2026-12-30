import { useEffect, useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { finishTour, nextTourStep, shouldShowTour, TOUR_COPY, TOUR_STEPS } from "@/lib/first-tour";

/** A small 3-step card at the bottom of the builder, the first time only (this device). */
export function FirstTour({ lang, dir }: { lang: Lang; dir: "rtl" | "ltr" }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  // After hydration only: the server never renders the tour.
  useEffect(() => {
    const t = setTimeout(() => setOpen(shouldShowTour(window.localStorage)), 1200);
    return () => clearTimeout(t);
  }, []);
  useEscape(open, () => close());
  if (!open) return null;
  const c = TOUR_COPY[lang] ?? TOUR_COPY.en;
  const step = c.steps[TOUR_STEPS[i]!];
  const close = () => {
    finishTour(window.localStorage);
    setOpen(false);
  };
  const next = nextTourStep(i);
  return (
    <div
      role="dialog"
      aria-label={c.label}
      dir={dir}
      className="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[75] mx-auto max-w-sm rounded-3xl border border-white/10 bg-[#0c0817]/95 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,.6),0_0_40px_rgba(168,85,247,.25)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-bottom-4"
    >
      <button type="button" onClick={close} aria-label={c.skip} className="absolute end-3 top-3 grid h-7 w-7 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pe-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-600/40 to-cyan-500/30 text-xl" aria-hidden>
          {step.emoji}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-cyan-200/80">{c.of.replace("{n}", String(i + 1)).replace("{t}", String(TOUR_STEPS.length))}</p>
          <h2 className="font-display text-base font-bold">{step.title}</h2>
          <p className="mt-1 text-sm text-white/70">{step.body}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex gap-1.5" aria-hidden>
          {TOUR_STEPS.map((s, k) => (
            <span key={s} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-gradient-to-r from-purple-500 to-cyan-400" : "w-1.5 bg-current opacity-25"}`} />
          ))}
        </div>
        <div className="flex gap-2">
          {i > 0 ? (
            <button type="button" onClick={() => setI(i - 1)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/70 hover:text-white">{c.back}</button>
          ) : (
            <button type="button" onClick={close} className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/60 hover:text-white">{c.skip}</button>
          )}
          <button
            type="button"
            onClick={() => (next === null ? close() : setI(next))}
            className="rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-1.5 text-sm font-bold text-white shadow-[0_0_16px_rgba(168,85,247,.5)]"
          >
            {next === null ? c.done : c.next}
          </button>
        </div>
      </div>
    </div>
  );
}
