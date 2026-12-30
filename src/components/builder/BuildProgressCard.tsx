import { useEffect, useId, useState } from "react";
import { Check, ChevronDown, Loader2, RotateCcw, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { fill } from "@/lib/teaser";
import { PROGRESS_COPY, stepLabel, type ProgressKind, type ProgressState, type ProgressView } from "@/lib/build-progress";

/** One step's marker: ✓ done, a spinning ring now, a dashed circle waiting, ✕ where it stopped. */
function Marker({ state }: { state: ProgressState }) {
  if (state === "done") {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_10px_-2px_color-mix(in_oklch,var(--primary)_70%,transparent)]">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center text-primary">
        <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={2.5} />
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/50">
        <X className="h-3 w-3" strokeWidth={3} />
      </span>
    );
  }
  return <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-muted-foreground/45" />;
}

function Bar({ view }: { view: ProgressView }) {
  const pct = Math.round((view.done / Math.max(1, view.total)) * 100);
  return (
    <div aria-hidden className="h-1 overflow-hidden rounded-full bg-foreground/[0.07]">
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${view.failedAt ? "bg-destructive/70" : "bg-gradient-to-r from-purple-500 to-cyan-400"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function Steps({ view, kind, lang }: { view: ProgressView; kind: ProgressKind; lang: Lang }) {
  const c = PROGRESS_COPY[lang] ?? PROGRESS_COPY.en;
  return (
    <ol className="space-y-2">
      {view.steps.map((s) => (
        <li key={s.id} className="flex items-center gap-2.5 text-sm" aria-current={s.state === "active" ? "step" : undefined}>
          <Marker state={s.state} />
          <span className={s.state === "waiting" ? "text-muted-foreground" : s.state === "failed" ? "font-semibold text-destructive" : s.state === "active" ? "font-semibold text-foreground" : "text-foreground/85"}>
            {stepLabel(c, s.id, kind)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The build's progress in the chat, under the request: a title, "2 of 5", a thin bar and the steps.
 * When every step is done it folds to one line that opens again; when the build fails it shows the
 * step it stopped at and "Try again".
 */
export function BuildProgressCard({
  view,
  kind,
  lang,
  dir,
  error,
  onRetry,
  onDismiss,
  reportHref,
  reportLabel,
}: {
  view: ProgressView;
  kind: ProgressKind;
  lang: Lang;
  dir: "rtl" | "ltr";
  /** A short, user-safe error summary when the build failed. */
  error?: string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  reportHref?: string;
  reportLabel?: string;
}) {
  const c = PROGRESS_COPY[lang] ?? PROGRESS_COPY.en;
  const listId = useId();
  const [open, setOpen] = useState(!view.finished);
  // Folds when the build finishes; a new build opens it again.
  useEffect(() => setOpen(!view.finished), [view.finished]);
  const count = fill(c.count, { done: String(view.done), total: String(view.total) });
  const active = view.steps.find((s) => s.state === "active");
  const status = view.failedAt ? c.failed : view.finished ? c.finished : active ? stepLabel(c, active.id, kind) : c.title;

  if (view.finished && !open) {
    return (
      <section dir={dir} aria-label={c.title} className="rounded-2xl border border-primary/20 bg-card/80 shadow-[0_10px_30px_-20px_rgba(124,58,237,0.5)] backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls={listId}
          className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-start text-sm transition hover:bg-primary/5"
        >
          <Marker state="done" />
          <span className="min-w-0 flex-1 truncate font-semibold">{c.finished}</span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{count}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </section>
    );
  }

  return (
    <section
      dir={dir}
      aria-label={c.title}
      className={`space-y-3 rounded-2xl border bg-card/85 p-3.5 shadow-[0_12px_40px_-20px_rgba(124,58,237,0.5)] backdrop-blur-xl ${view.failedAt ? "border-destructive/40" : "border-primary/20"}`}
    >
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate text-sm font-bold">{view.failedAt ? c.failed : c.title}</h3>
        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">{count}</span>
        {view.finished && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-expanded
            aria-controls={listId}
            aria-label={c.hide}
            title={c.hide}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground"
          >
            <ChevronDown className="h-4 w-4 rotate-180" />
          </button>
        )}
      </div>
      <Bar view={view} />
      <div id={listId}>
        <Steps view={view} kind={kind} lang={lang} />
      </div>
      {view.failedAt && (
        <div className="space-y-2.5 border-t border-border pt-3">
          <p className="text-sm font-semibold text-destructive">{fill(c.stoppedAt, { step: stepLabel(c, view.failedAt, kind) })}</p>
          {error && <p className="break-words text-xs text-muted-foreground">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {onRetry && (
              <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90">
                <RotateCcw className="h-3.5 w-3.5" /> {c.retry}
              </button>
            )}
            {reportHref && reportLabel && (
              <a href={reportHref} className="inline-flex items-center rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-foreground/5">{reportLabel}</a>
            )}
            {onDismiss && (
              <button type="button" onClick={onDismiss} aria-label="✕" className="ms-auto grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
      {/* Screen readers hear each change once. */}
      <span role="status" aria-live="polite" className="sr-only">{status}</span>
    </section>
  );
}

/**
 * Phones: the same progress as one line above the preview. A tap opens the steps under it.
 */
export function BuildProgressLine({ view, kind, lang, dir }: { view: ProgressView; kind: ProgressKind; lang: Lang; dir: "rtl" | "ltr" }) {
  const c = PROGRESS_COPY[lang] ?? PROGRESS_COPY.en;
  const [open, setOpen] = useState(false);
  const listId = useId();
  const active = view.steps.find((s) => s.state === "active" || s.state === "failed");
  const label = view.failedAt ? fill(c.stoppedAt, { step: stepLabel(c, view.failedAt, kind) }) : view.finished ? c.finished : active ? stepLabel(c, active.id, kind) : c.title;
  const count = fill(c.count, { done: String(view.done), total: String(view.total) });
  return (
    <div dir={dir} className={`shrink-0 overflow-hidden rounded-2xl border bg-card/90 backdrop-blur-xl ${view.failedAt ? "border-destructive/40" : "border-primary/20"}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={listId} className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-sm">
        <Marker state={view.failedAt ? "failed" : view.finished ? "done" : "active"} />
        <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{count}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <div className="px-3"><Bar view={view} /></div>
      <div id={listId} hidden={!open} className="px-3 pb-3 pt-2.5">
        <Steps view={view} kind={kind} lang={lang} />
      </div>
      {!open && <div className="h-2" />}
    </div>
  );
}
