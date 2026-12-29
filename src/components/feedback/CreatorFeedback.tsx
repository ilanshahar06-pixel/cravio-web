// "Send feedback to creator" (button + dialog) and the creator's feedback inbox.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bug, CheckCheck, Flag, Lightbulb, Loader2, MessageSquareHeart, PartyPopper } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cravioConfirm } from "@/components/ConfirmHost";
import { useCreatorAccount } from "@/lib/creator-account";
import { useI18n } from "@/lib/i18n";
import { fill } from "@/lib/teaser";
import { FEEDBACK_KINDS, FEEDBACK_MAX, feedbackCopy, feedbackProblem, stripHtml, type FeedbackCopy, type FeedbackKind } from "@/lib/feedback/creator-feedback";
import { listMyFeedback, markFeedbackRead, reportFeedback, sendCreatorFeedback } from "@/lib/feedback/creator-feedback.functions";

type Target = { kind: "publish"; slug: string } | { kind: "share"; shareId: string };
const KIND_ICON = { idea: Lightbulb, bug: Bug, praise: PartyPopper } as const;

const errText = (c: FeedbackCopy, e: unknown) => {
  const m = e instanceof Error ? e.message : "";
  if (m === "migration") return c.comingSoon;
  return m in c.errors ? c.errors[m as keyof FeedbackCopy["errors"]] : c.errors.failed;
};

/** The button. Hidden for the creator themselves; signed-out visitors are sent to sign in. */
export function FeedbackButton({ target, creatorId, className = "", compact = false }: { target: Target; creatorId?: string | null; className?: string; compact?: boolean }) {
  const { lang } = useI18n();
  const c = feedbackCopy(lang);
  const { data: viewerId = null } = useCreatorAccount();
  const [open, setOpen] = useState(false);
  if (creatorId && viewerId === creatorId) return null;
  const cls = compact ? className : `inline-flex items-center gap-1.5 text-sm font-semibold transition ${className}`;
  if (!viewerId)
    return (
      <Link to="/auth" className={cls} title={c.signIn} aria-label={compact ? c.button : undefined}>
        <MessageSquareHeart className="h-4 w-4" /> {!compact && c.button}
      </Link>
    );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cls} title={c.button} aria-label={compact ? c.button : undefined}>
        <MessageSquareHeart className="h-4 w-4" /> {!compact && c.button}
      </button>
      {open && <FeedbackDialog target={target} onClose={() => setOpen(false)} />}
    </>
  );
}

function FeedbackDialog({ target, onClose }: { target: Target; onClose: () => void }) {
  const { lang, dir } = useI18n();
  const c = feedbackCopy(lang);
  const sendFn = useServerFn(sendCreatorFeedback);
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);
  const problem = feedbackProblem(message);
  const send = useMutation({
    mutationFn: () => sendFn({ data: { target, kind, message } }),
    onSuccess: () => {
      toast.success(c.sent);
      onClose();
    },
    onError: (e) => toast.error(errText(c, e)),
  });
  const len = stripHtml(message).length;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir={dir} className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-popover">
        <DialogTitle>{c.title}</DialogTitle>
        <DialogDescription>{c.intro}</DialogDescription>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (!problem) send.mutate();
          }}
        >
          <div role="radiogroup" aria-label={c.title} className="flex flex-wrap gap-1.5">
            {FEEDBACK_KINDS.map((k) => {
              const Icon = KIND_ICON[k];
              return (
                <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${kind === k ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}>
                  <Icon className="h-3.5 w-3.5" /> {c.kinds[k]}
                </button>
              );
            })}
          </div>
          <div>
            <label htmlFor="feedback-message" className="mb-1 block text-sm font-medium">{c.message}</label>
            <textarea
              id="feedback-message"
              dir="auto"
              rows={4}
              maxLength={FEEDBACK_MAX + 50}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder={c.placeholder}
              aria-invalid={touched && !!problem}
              aria-describedby="feedback-help"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base outline-none focus:border-primary sm:text-sm"
            />
            <p id="feedback-help" className="mt-1 flex justify-between gap-2 text-[11px]">
              <span className={touched && problem ? "text-destructive" : "text-muted-foreground"}>{touched && problem ? c.errors[problem] : " "}</span>
              <span className={len > FEEDBACK_MAX ? "text-destructive" : "text-muted-foreground"} dir="ltr">
                {fill(c.counter, { n: len, max: FEEDBACK_MAX })}
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={send.isPending} className="lux-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50">
              {send.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {c.send}
            </button>
            <button type="button" onClick={onClose} className="rounded-xl border border-border px-4 py-2 text-sm">{c.close}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Unread feedback count + list, used inside the creator's notifications. */
export function useFeedbackInbox(enabled: boolean) {
  const fn = useServerFn(listMyFeedback);
  return useQuery({ queryKey: ["creator-feedback"], queryFn: () => fn(), enabled, retry: false, staleTime: 30_000 });
}

/** The inbox section shown in the notifications window. Nothing before the migration. */
export function FeedbackInbox({ enabled }: { enabled: boolean }) {
  const { lang, locale } = useI18n();
  const c = feedbackCopy(lang);
  const qc = useQueryClient();
  const q = useFeedbackInbox(enabled);
  const readFn = useServerFn(markFeedbackRead);
  const reportFn = useServerFn(reportFeedback);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["creator-feedback"] });
  const read = useMutation({ mutationFn: (ids?: string[]) => readFn({ data: { ids } }), onSuccess: refresh, onError: (e) => toast.error(errText(c, e)) });
  const report = useMutation({
    mutationFn: (id: string) => reportFn({ data: { id } }),
    onSuccess: () => {
      toast.success(c.reported);
      refresh();
    },
    onError: (e) => toast.error(errText(c, e)),
  });
  const r = q.data;
  if (!r || !r.ready || !r.items.length) return null;
  return (
    <section aria-labelledby="feedback-inbox-h" className="border-t border-border pt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 id="feedback-inbox-h" className="flex items-center gap-1.5 text-sm font-semibold">
          <MessageSquareHeart className="h-4 w-4 text-primary" /> {c.inboxTitle}
        </h3>
        {r.unread > 0 && (
          <button type="button" disabled={read.isPending} onClick={() => read.mutate(undefined)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <CheckCheck className="h-3.5 w-3.5" /> {c.markRead}
          </button>
        )}
      </div>
      <ul className="divide-y divide-border">
        {r.items.map((f) => {
          const Icon = KIND_ICON[f.kind];
          return (
            <li key={f.id} className={`py-2.5 ${f.isRead ? "text-muted-foreground" : "text-foreground"}`}>
              <div className="flex items-start gap-2">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-label={c.kinds[f.kind]} />
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-line break-words text-sm" dir="auto">{f.message}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {c.kinds[f.kind]} ·{" "}
                    {f.project.slug ? (
                      <a href={`/p/${f.project.slug}`} className="hover:underline" dir="auto">{fill(c.on, { name: f.project.name })}</a>
                    ) : (
                      <span dir="auto">{fill(c.on, { name: f.project.name })}</span>
                    )}{" "}
                    · {new Date(f.createdAt).toLocaleDateString(locale)}
                  </p>
                  <div className="mt-1 flex gap-3 text-[11px]">
                    {!f.isRead && (
                      <button type="button" onClick={() => read.mutate([f.id])} className="text-muted-foreground hover:text-foreground">{c.markRead}</button>
                    )}
                    <button
                      type="button"
                      disabled={report.isPending}
                      onClick={async () => {
                        if (await cravioConfirm(c.confirmReport)) report.mutate(f.id);
                      }}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive"
                    >
                      <Flag className="h-3 w-3" /> {c.report}
                    </button>
                  </div>
                </div>
                {!f.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
