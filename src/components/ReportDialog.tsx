import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Flag, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/legal";
import {
  REPORT_COPY,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  reportMailto,
  type ReportOutcome,
  type ReportReason,
  type ReportTarget,
} from "@/lib/reports";
import { submitReport } from "@/lib/reports.functions";

/** The report window: a reason, optional details, then a translated outcome (never a raw error). */
export function ReportDialog({
  open,
  onClose,
  targetType,
  targetId,
}: {
  open: boolean;
  onClose: () => void;
  targetType: ReportTarget;
  targetId: string;
}) {
  const { lang, dir } = useI18n();
  const c = REPORT_COPY[lang];
  const send = useServerFn(submitReport);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<ReportOutcome | null>(null);

  function close() {
    onClose();
    // Reset after the closing animation.
    window.setTimeout(() => {
      setReason(null);
      setDetails("");
      setOutcome(null);
      setBusy(false);
    }, 200);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    const r = await send({ data: { targetType, targetId, reason, details } }).catch(() => ({
      outcome: "failed" as const,
    }));
    setBusy(false);
    setOutcome(r.outcome);
    if (r.outcome === "saved") toast.success(c.saved);
  }

  const mailto =
    typeof window === "undefined"
      ? `mailto:${SUPPORT_EMAIL}`
      : reportMailto(SUPPORT_EMAIL, targetType, targetId, reason, window.location.href);
  const message =
    outcome === "saved"
      ? c.saved
      : outcome === "unavailable"
        ? c.unavailable
        : outcome === "limited"
          ? c.limited
          : outcome === "failed"
            ? c.failed
            : null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent dir={dir} className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogTitle className="flex items-center gap-2">
          <Flag className="h-5 w-5 text-destructive" /> {c.title}
        </DialogTitle>
        <DialogDescription>{c.intro}</DialogDescription>

        {message ? (
          <div className="space-y-3" aria-live="polite">
            <p
              role={outcome === "saved" ? "status" : "alert"}
              className={`rounded-xl border p-3 text-sm ${
                outcome === "saved"
                  ? "border-primary/30 bg-primary/10"
                  : "border-destructive/30 bg-destructive/10"
              }`}
            >
              {message}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              {outcome !== "saved" && (
                <a
                  href={mailto}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary"
                >
                  <Mail className="h-4 w-4" /> {c.emailUs}
                </a>
              )}
              {outcome === "failed" || outcome === "limited" ? (
                <button
                  type="button"
                  onClick={() => setOutcome(null)}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  {c.send}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={close}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  {c.close}
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">{c.pick}</legend>
              {REPORT_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                    reason === r ? "border-primary bg-primary/10" : "border-border hover:bg-secondary"
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-primary"
                  />
                  {c.reasons[r]}
                </label>
              ))}
            </fieldset>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{c.details}</span>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value.slice(0, REPORT_DETAILS_MAX))}
                maxLength={REPORT_DETAILS_MAX}
                rows={3}
                placeholder={c.detailsHint}
                className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <span className="block text-end text-[11px] text-muted-foreground">
                {details.length}/{REPORT_DETAILS_MAX}
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="rounded-xl border border-border px-4 py-2 text-sm font-medium transition hover:bg-secondary"
              >
                {c.cancel}
              </button>
              <button
                type="submit"
                disabled={!reason || busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? c.sending : c.send}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** A small "Report" button that opens the report window. */
export function ReportButton({
  targetType,
  targetId,
  className = "",
  label,
}: {
  targetType: ReportTarget;
  targetId: string;
  className?: string;
  label?: string;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  // label "" means icon only: the accessible name is still "Report".
  const title = REPORT_COPY[lang].title;
  const shown = label === "" ? null : (label ?? title);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label || title}
        title={label || title}
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-destructive ${className}`}
      >
        <Flag className="h-3.5 w-3.5" /> {shown}
      </button>
      <ReportDialog open={open} onClose={() => setOpen(false)} targetType={targetType} targetId={targetId} />
    </>
  );
}
