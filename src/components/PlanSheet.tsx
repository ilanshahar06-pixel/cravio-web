// "Plan first": shows Cravio's 3-step roadmap and a few one-tap questions before a build.
// Nothing is charged until the creator approves.
import { useEscape } from "@/hooks/useEscape";
import { useState } from "react";
import { Check, Loader2, RotateCcw, Target, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { planCopy } from "@/lib/markup/copy";
import { composePlannedPrompt, type BuildPlan } from "@/lib/markup/plan";
import { ShowMore } from "@/components/ui/ShowMore";

export function PlanSheet({
  lang,
  dir,
  prompt,
  plan,
  loading,
  failed,
  onRetry,
  onApprove,
  onClose,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  prompt: string;
  plan: BuildPlan | null;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onApprove: (finalPrompt: string) => void;
  onClose: () => void;
}) {
  const c = planCopy(lang);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  useEscape(true, onClose);

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        dir={dir}
        role="dialog"
        aria-label={c.title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-cyan-300/40 bg-[#0b0816]/95 shadow-[0_0_44px_rgba(34,211,238,.25)] sm:rounded-3xl"
      >
        <header className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Target className="h-6 w-6 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,.8)]" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg">{c.title}</h2>
            <ShowMore lines={2}>
              <p className="whitespace-pre-wrap text-xs text-muted-foreground" dir="auto">
                {prompt}
              </p>
            </ShowMore>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-300/50 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
            {c.free}
          </span>
          <button
            onClick={onClose}
            aria-label={c.back}
            className="rounded-full p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div
              role="status"
              className="flex flex-col items-center gap-3 py-12 text-sm text-cyan-100"
            >
              <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
              {c.planning}
            </div>
          ) : failed || !plan ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 py-10 text-center text-sm"
            >
              <p>{c.failed}</p>
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5"
              >
                <RotateCcw className="h-4 w-4" /> {c.back}
              </button>
            </div>
          ) : (
            <>
              <h3 className="mb-3 text-sm font-semibold text-purple-200">{c.roadmap}</h3>
              <ol className="relative space-y-3 border-s border-purple-400/40 ps-5">
                {plan.steps.map((s, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -start-[30px] top-0 grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-purple-500 to-cyan-400 text-xs font-bold text-white shadow-[0_0_12px_rgba(168,85,247,.7)]">
                      {i + 1}
                    </span>
                    <p className="text-sm leading-relaxed">{s}</p>
                  </li>
                ))}
              </ol>

              {plan.questions.length > 0 && (
                <>
                  <h3 className="mb-3 mt-6 text-sm font-semibold text-purple-200">{c.questions}</h3>
                  <div className="space-y-4">
                    {plan.questions.map((q, i) => (
                      <fieldset key={i}>
                        <legend className="mb-2 text-sm">{q.q}</legend>
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt) => {
                            const on = answers[i] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={on}
                                onClick={() => setAnswers((a) => ({ ...a, [i]: on ? "" : opt }))}
                                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${on ? "border-cyan-300 bg-cyan-400/20 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,.5)]" : "border-white/15 text-purple-100 hover:border-purple-300/60"}`}
                              >
                                {on && <Check className="h-3.5 w-3.5" />}
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <footer className="flex items-center gap-2 border-t border-white/10 px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            {c.back}
          </button>
          <button
            disabled={loading || !plan}
            onClick={() => plan && onApprove(composePlannedPrompt(prompt, plan, answers, c))}
            className="ms-auto rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(168,85,247,.7)] transition hover:scale-[1.02] disabled:opacity-40"
          >
            {c.approve}
          </button>
        </footer>
      </div>
    </div>
  );
}
