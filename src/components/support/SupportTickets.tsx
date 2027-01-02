import { useEffect, useId, useState } from "react";
import { MenuSelect } from "@/components/ui/menu-select";
import { errorPrefillMessage, type SupportPrefill } from "@/lib/support/prefill";
import { OPS_COPY } from "@/lib/staff/ops-copy";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Inbox, Loader2, Mail, Send, ShieldCheck, TicketCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/legal";
import { fill } from "@/lib/teaser";
import {
  CREATION_REF_MAX,
  MESSAGE_MAX,
  REPLY_MAX,
  SUBJECT_MAX,
  SUPPORT_COPY,
  TICKET_CATEGORIES,
  supportErrorCode,
  validateTicket,
  type SupportCopy,
  type TicketCategory,
  type TicketProblem,
  type TicketStatus,
} from "@/lib/support/tickets";
import { getStaffStatus } from "@/lib/staff/staff.functions";
import { createSupportTicket, getMyTicketThread, listMyTickets, replyToMyTicket, type MyTicket } from "@/lib/support/support.functions";

const STATUS_STYLE: Record<TicketStatus, string> = {
  open: "bg-primary/15 text-primary",
  waiting_user: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  resolved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  closed: "bg-muted text-muted-foreground",
};

export function TicketStatusBadge({ status, label }: { status: TicketStatus; label: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[status]}`}>{label}</span>;
}

const field = "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 aria-[invalid=true]:border-destructive";

/** The email fallback, shown whenever in-app tickets can't be used. */
function EmailFallback({ c }: { c: SupportCopy }) {
  return (
    <div role="status" className="rounded-2xl border border-border bg-secondary/40 p-4">
      <p className="font-semibold">{c.notReadyTitle}</p>
      <p className="mt-1 text-sm text-muted-foreground">{c.notReadyBody}</p>
      <a href={SUPPORT_MAILTO} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
        <Mail className="h-4 w-4" /> <span dir="ltr">{SUPPORT_EMAIL}</span>
      </a>
    </div>
  );
}

/** The whole in-app support area: the ticket form and, when signed in, My tickets. */
/** `prefill` comes from /support's sanitized query string (see lib/support/prefill). */
export function SupportTickets({ prefill }: { prefill?: SupportPrefill } = {}) {
  const { lang, dir } = useI18n();
  const c = SUPPORT_COPY[lang] ?? SUPPORT_COPY.en;
  const { data: viewer, isPending: accountPending } = useCreatorAccount();
  // The account is only known in the browser: render as "loading" until hydrated so the server
  // and the first client render match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const viewerPending = !mounted || accountPending;
  const viewerId = mounted ? viewer : null;
  const signedIn = !!viewerId;
  const listFn = useServerFn(listMyTickets);
  const mine = useQuery({ queryKey: ["support-tickets", viewerId], queryFn: () => listFn(), enabled: signedIn, staleTime: 15_000, retry: false });
  const notReady = signedIn && mine.data?.ready === false;
  const [openTicket, setOpenTicket] = useState<MyTicket | null>(null);
  const staffFn = useServerFn(getStaffStatus);
  const staff = useQuery({ queryKey: ["staff-status", viewerId], queryFn: () => staffFn(), enabled: signedIn, staleTime: 60_000, retry: false });

  return (
    <div dir={dir} className="space-y-6">
      {notReady ? (
        <EmailFallback c={c} />
      ) : (
        <TicketForm c={c} prefill={prefill} signedIn={signedIn} accountEmail={mine.data?.email ?? null} waiting={viewerPending || (signedIn && mine.isPending)} />
      )}
      {signedIn && !notReady && (
        <section aria-labelledby="my-tickets" className="glass rounded-2xl p-5">
          <h2 id="my-tickets" className="flex items-center gap-2 text-lg font-semibold">
            <Inbox className="h-5 w-5 text-primary" /> {c.myTickets}
          </h2>
          {openTicket ? (
            <TicketThread c={c} ticket={openTicket} onBack={() => setOpenTicket(null)} />
          ) : mine.isPending ? (
            <div className="mt-3 space-y-2" role="status" aria-label={c.sending}>
              {[0, 1].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-foreground/[0.06]" />)}
            </div>
          ) : mine.isError ? (
            <p className="mt-3 text-sm text-muted-foreground">{c.errors.failed}</p>
          ) : (mine.data?.tickets.length ?? 0) === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">{c.noTickets}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {mine.data!.tickets.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setOpenTicket(t)}
                    className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-start transition hover:bg-secondary/60"
                  >
                    <span dir="ltr" className="shrink-0 font-mono text-xs text-muted-foreground">{t.code}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.subject}</span>
                    <TicketStatusBadge status={t.status} label={c.statuses[t.status]} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {(staff.data?.permissions.length ?? 0) > 0 && (
        <Link to="/staff" className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20">
          <ShieldCheck className="h-4 w-4" /> {c.staffConsole}
        </Link>
      )}
      {!signedIn && !viewerPending && <p className="text-sm text-muted-foreground">{c.signInForTickets}</p>}
    </div>
  );
}

function TicketForm({ c, prefill, signedIn, accountEmail, waiting }: { c: SupportCopy; prefill?: SupportPrefill; signedIn: boolean; accountEmail: string | null; waiting: boolean }) {
  const qc = useQueryClient();
  const createFn = useServerFn(createSupportTicket);
  const id = useId();
  const { lang } = useI18n();
  const [category, setCategory] = useState<TicketCategory>(prefill?.category ?? "bug");
  const [subject, setSubject] = useState("");
  // The prefilled error line follows the language (set after hydration) until the person types.
  const [typed, setMessage] = useState<string | null>(null);
  const message = typed ?? errorPrefillMessage(prefill?.error, (OPS_COPY[lang] ?? OPS_COPY.en).errorLabel);
  const [creationRef, setCreationRef] = useState(prefill?.creationRef ?? "");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [problems, setProblems] = useState<TicketProblem[]>([]);
  const [sent, setSent] = useState<{ code: string; email: string; signedIn: boolean } | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  // Fill in the account's email once it's known, unless the person already typed one.
  useEffect(() => {
    if (accountEmail && !emailTouched) setEmail(accountEmail);
  }, [accountEmail, emailTouched]);

  const submit = useMutation({
    mutationFn: () => createFn({ data: { category, subject, message, creationRef: creationRef || undefined, email } }),
    onSuccess: (r) => {
      if (r.status === "saved") {
        setSent({ code: r.code, email: email.trim().toLowerCase(), signedIn: r.signedIn });
        setSubject("");
        setMessage("");
        setCreationRef("");
        setProblems([]);
        void qc.invalidateQueries({ queryKey: ["support-tickets"] });
      } else if (r.status === "invalid") {
        setProblems(r.problems);
        toast.error(c.errors.invalid);
      } else if (r.status === "notReady") {
        setUnavailable(true);
      } else {
        toast.error(c.errors[r.status]);
      }
    },
    onError: () => toast.error(c.errors.failed),
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = validateTicket({ category, subject, message, creationRef, email });
    if (!v.ok) {
      setProblems(v.problems);
      return;
    }
    setProblems([]);
    submit.mutate();
  }

  if (unavailable) return <EmailFallback c={c} />;

  if (sent) {
    return (
      <section aria-live="polite" className="glass rounded-2xl p-5 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
        <h2 className="mt-2 text-lg font-semibold">{fill(c.sentTitle, { code: sent.code })}</h2>
        <p dir="ltr" className="mx-auto mt-2 w-fit rounded-xl border border-border bg-secondary/50 px-3 py-1.5 font-mono text-base font-bold tracking-wide">{sent.code}</p>
        <p className="mt-3 text-sm text-muted-foreground">{sent.signedIn ? c.sentBody : fill(c.sentGuest, { code: sent.code, email: sent.email })}</p>
        <button type="button" onClick={() => setSent(null)} className="mt-4 rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary">
          {c.newTicket}
        </button>
      </section>
    );
  }

  const bad = (p: TicketProblem) => problems.includes(p);
  const err = (p: TicketProblem) =>
    bad(p) ? <p id={`${id}-${p}-err`} className="mt-1 text-xs text-destructive">{c.problems[p]}</p> : null;

  return (
    <section aria-labelledby={`${id}-title`} className="glass rounded-2xl p-5">
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-lg font-semibold">
        <TicketCheck className="h-5 w-5 text-primary" /> {c.formTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{c.formIntro}</p>
      <form onSubmit={onSubmit} noValidate className="mt-4 space-y-3">
        <div>
          <label htmlFor={`${id}-cat`} className="mb-1 block text-sm font-medium">{c.category}</label>
          <MenuSelect id={`${id}-cat`} label={c.category} value={category} onChange={setCategory} options={TICKET_CATEGORIES.map((k) => ({ value: k, label: c.categories[k] }))} className={`${field} flex h-auto w-full`} />
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <label htmlFor={`${id}-subj`} className="text-sm font-medium">{c.subject}</label>
            <span className="text-[11px] tabular-nums text-muted-foreground">{fill(c.counter, { n: subject.length, max: SUBJECT_MAX })}</span>
          </div>
          <input id={`${id}-subj`} value={subject} maxLength={SUBJECT_MAX} required onChange={(e) => setSubject(e.target.value)} className={field} aria-invalid={bad("subject")} aria-describedby={bad("subject") ? `${id}-subject-err` : undefined} />
          {err("subject")}
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <label htmlFor={`${id}-msg`} className="text-sm font-medium">{c.message}</label>
            <span className="text-[11px] tabular-nums text-muted-foreground">{fill(c.counter, { n: message.length, max: MESSAGE_MAX })}</span>
          </div>
          <textarea id={`${id}-msg`} value={message} maxLength={MESSAGE_MAX} required rows={5} onChange={(e) => setMessage(e.target.value)} className={`${field} resize-y`} aria-invalid={bad("message")} aria-describedby={bad("message") ? `${id}-message-err` : undefined} />
          {err("message")}
        </div>
        <div>
          <label htmlFor={`${id}-ref`} className="mb-1 block text-sm font-medium">{c.creationRef}</label>
          <input id={`${id}-ref`} value={creationRef} maxLength={CREATION_REF_MAX} placeholder={c.creationRefHint} onChange={(e) => setCreationRef(e.target.value)} className={field} aria-invalid={bad("creationRef")} aria-describedby={bad("creationRef") ? `${id}-creationRef-err` : undefined} />
          {err("creationRef")}
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="mb-1 block text-sm font-medium">{c.email}</label>
          <input
            id={`${id}-email`}
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            required
            onChange={(e) => {
              setEmailTouched(true);
              setEmail(e.target.value);
            }}
            className={field}
            aria-invalid={bad("email")}
            aria-describedby={bad("email") ? `${id}-email-err` : undefined}
          />
          {signedIn && accountEmail && !bad("email") && <p className="mt-1 text-xs text-muted-foreground">{c.emailSignedIn}</p>}
          {err("email")}
        </div>
        <button
          type="submit"
          disabled={submit.isPending || waiting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:w-auto"
        >
          {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submit.isPending ? c.sending : c.submit}
        </button>
      </form>
    </section>
  );
}

function TicketThread({ c, ticket, onBack }: { c: SupportCopy; ticket: MyTicket; onBack: () => void }) {
  const { locale } = useI18n();
  const qc = useQueryClient();
  const threadFn = useServerFn(getMyTicketThread);
  const replyFn = useServerFn(replyToMyTicket);
  const [body, setBody] = useState("");
  const key = ["support-thread", ticket.id];
  const thread = useQuery({ queryKey: key, queryFn: () => threadFn({ data: { ticketId: ticket.id } }), refetchInterval: 30_000, retry: false });
  const status = thread.data?.status ?? ticket.status;
  const reply = useMutation({
    mutationFn: () => replyFn({ data: { ticketId: ticket.id, body } }),
    onSuccess: () => {
      setBody("");
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: (e) => toast.error(c.errors[supportErrorCode(e instanceof Error ? e.message : "")]),
  });
  const when = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return iso;
    }
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {c.back}
        </button>
        <span dir="ltr" className="font-mono text-xs text-muted-foreground">{ticket.code}</span>
        <TicketStatusBadge status={status} label={c.statuses[status]} />
      </div>
      <p className="mt-2 break-words font-semibold">{ticket.subject}</p>
      <ol className="mt-3 space-y-2" aria-live="polite">
        {thread.isPending && <li className="h-14 animate-pulse rounded-xl bg-foreground/[0.06]" />}
        {thread.isError && <li className="text-sm text-muted-foreground">{c.errors[supportErrorCode(thread.error instanceof Error ? thread.error.message : "")]}</li>}
        {thread.data?.messages.map((m) => (
          <li key={m.id} className={`max-w-[92%] rounded-2xl border px-3 py-2 ${m.from === "user" ? "ms-auto border-primary/30 bg-primary/10" : "me-auto border-border bg-secondary/50"}`}>
            <p className="text-[11px] font-semibold text-muted-foreground">
              {m.from === "user" ? c.you : m.from === "staff" ? c.staff : c.system} · {when(m.at)}
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{m.body}</p>
          </li>
        ))}
      </ol>
      {status === "closed" ? (
        <p className="mt-3 text-sm text-muted-foreground">{c.closedNote}</p>
      ) : (
        <form
          className="mt-3 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim()) reply.mutate();
          }}
        >
          <label className="sr-only" htmlFor={`reply-${ticket.id}`}>{c.reply}</label>
          <textarea id={`reply-${ticket.id}`} value={body} rows={2} maxLength={REPLY_MAX} placeholder={c.replyPlaceholder} onChange={(e) => setBody(e.target.value)} className={`${field} min-h-[44px] flex-1 resize-y`} />
          <button type="submit" disabled={!body.trim() || reply.isPending} aria-label={c.send} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50">
            {reply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}
            <span className="hidden sm:inline">{c.send}</span>
          </button>
        </form>
      )}
    </div>
  );
}
