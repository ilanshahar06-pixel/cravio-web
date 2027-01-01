import { useEffect, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { planActiveStep, understood } from "@/lib/build-plan";
import { thinkingCopy } from "@/lib/thinking/copy";
import { ShowMore } from "@/components/ui/ShowMore";

/**
 * "Thinking…": what Cravio is doing for the build in progress. It reads the request back,
 * names the parts it found, and logs each step as it starts, with a soft purple pulse.
 */
export function ThinkingBlock({
  lang,
  prompt,
  steps,
  startedAt,
  expectedSeconds,
}: {
  lang: Lang;
  prompt: string;
  steps: string[];
  startedAt: number | null;
  expectedSeconds: number;
}) {
  const c = thinkingCopy(lang);
  const [open, setOpen] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);
  const elapsed = startedAt ? now - startedAt : 0;
  const active = planActiveStep(steps.length, elapsed, expectedSeconds * 1000);
  const parts = understood(prompt, lang);

  return (
    <section className="rounded-2xl border border-white/10 bg-background/80 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? c.collapse : c.expand}
        className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-start transition hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/50"
      >
        <span aria-hidden className="relative grid h-3 w-3 place-items-center">
          <span className="absolute h-3 w-3 rounded-full bg-purple-400/40 motion-safe:animate-ping" />
          <span className="h-2 w-2 rounded-full bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,.9)]" />
        </span>
        <span className="bg-gradient-to-r from-purple-200 via-white to-purple-200 bg-clip-text text-sm font-medium text-transparent">
          {c.thinking}
        </span>
        <span dir="ltr" className="text-[11px] tabular-nums text-white/40">
          {Math.floor(elapsed / 1000)}s
        </span>
        <ChevronDown
          className={`ms-auto h-4 w-4 text-white/40 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-2.5 border-t border-white/[.06] px-3.5 pb-3 pt-2.5 text-[13px] leading-6 text-white/70">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-purple-700/70 dark:text-purple-300/70">
              {c.reading}
            </div>
            <ShowMore watch={prompt}>
              <p dir="auto" className="whitespace-pre-wrap text-white/80">
                {prompt}
              </p>
            </ShowMore>
          </div>
          {parts.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-purple-700/70 dark:text-purple-300/70">
                {c.noticed}
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {parts.map((p) => (
                  <span
                    key={p}
                    className="rounded-full border border-purple-400/25 bg-purple-500/10 px-2 py-0.5 text-[11.5px] text-purple-100"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}
          <ol className="space-y-1" aria-live="polite">
            {steps.slice(0, active + 1).map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                {i < active ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-purple-700 dark:text-purple-300 drop-shadow-[0_0_6px_rgba(192,132,252,.8)]"
                    strokeWidth={3}
                  />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-purple-400/25 border-t-purple-300 motion-safe:animate-spin" />
                )}
                <span className={i < active ? "text-white/45" : "text-white"}>
                  {i === active && <span className="text-purple-700/80 dark:text-purple-300/80">{c.now}: </span>}
                  {s}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
