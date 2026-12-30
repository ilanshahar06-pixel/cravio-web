import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, ShieldCheck, Wand2, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { Lang } from "@/lib/langs";
import { QUALITY_COPY, qualityChecklist, qualityFixPrompt, qualityScore, qualityVerdict, type QualityItem } from "@/lib/quality-check";

const ICON = {
  pass: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />,
  warn: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />,
  fail: <XCircle className="h-4 w-4 shrink-0 text-rose-500" />,
} as const;

/**
 * "Run Quality Check" before publishing: plays the creation in a hidden 390px phone frame and
 * shows a pass / warning / fail checklist, with a one-tap fix sent to the builder's free auto-fix.
 */
export function QualityCheckPanel({
  lang,
  code,
  hasCover,
  onFix,
  onResult,
}: {
  lang: Lang;
  code: string;
  hasCover: boolean;
  /** Sends the fix prompt to the builder (closes the publish window). */
  onFix?: (prompt: string) => void;
  /** Tells the publish window whether something failed (its button then reads "Publish anyway"). */
  onResult?: (verdict: "ready" | "review" | null) => void;
}) {
  const c = QUALITY_COPY[lang];
  const [items, setItems] = useState<QualityItem[] | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    try {
      const { runSimulation } = await import("@/lib/simulator/run");
      const sim = code.trim() ? await runSimulation(code, { width: 390, height: 760, timeout: 9000 }) : null;
      const list = qualityChecklist({ code, sim, hasCover });
      setItems(list);
      onResult?.(qualityVerdict(list));
    } catch {
      toast.error(c.failed);
      onResult?.(null);
    } finally {
      setRunning(false);
    }
  };

  if (!items) {
    return (
      <button
        type="button"
        onClick={() => void run()}
        disabled={running || !code.trim()}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-400/10 py-3 text-sm font-semibold text-foreground transition hover:bg-cyan-400/15 disabled:opacity-60"
      >
        {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4 text-cyan-500" />}
        {running ? c.running : c.run}
      </button>
    );
  }

  const verdict = qualityVerdict(items);
  const score = qualityScore(items);
  const fix = qualityFixPrompt(items);
  return (
    <section aria-label={c.title} className="mt-4 rounded-2xl border border-border bg-card/70 p-3 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <ShieldCheck className={`h-5 w-5 ${verdict === "ready" ? "text-emerald-500" : "text-amber-500"}`} />
        <h4 className="min-w-0 flex-1 text-sm font-semibold">{c.title}</h4>
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${score >= 90 ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : score >= 60 ? "bg-amber-500/15 text-amber-600 dark:text-amber-300" : "bg-rose-500/15 text-rose-600 dark:text-rose-300"}`}>{score}</span>
        <button type="button" onClick={() => void run()} disabled={running} aria-label={c.rerun} title={c.rerun} className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground">
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
        </button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{verdict === "ready" ? c.ready : c.review}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((i) => (
          <li key={i.id} className="flex items-start gap-2 rounded-xl bg-foreground/[0.03] px-2.5 py-1.5 text-sm">
            {ICON[i.status]}
            <span className="min-w-0 flex-1">
              <span className="font-medium">{c.items[i.id].label}</span>
              <span className="block text-xs text-muted-foreground">
                {c.items[i.id][i.status]}
                {i.detail && (i.id === "errors" || (i.id === "viewport" && i.status === "warn") || i.id === "textSize") ? (
                  <bdi dir="ltr" className="ms-1 font-mono">· {i.detail.slice(0, 80)}</bdi>
                ) : null}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {fix && onFix && (
        <button
          type="button"
          onClick={() => onFix(fix)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-[0_0_18px_rgba(34,211,238,.45)] transition hover:brightness-110"
        >
          <Wand2 className="h-4 w-4" /> {c.fix}
        </button>
      )}
    </section>
  );
}
