// The staff console: each tab appears only when the server says the caller may use it, and every
// action is checked again on the server. Support: tickets + read-only user view (logged).
// Moderators: content reports. Owner/admins: staff accounts and the audit log.
import { MenuSelect } from "@/components/ui/menu-select";
import { forgetTempPassword, keepTempPassword, keptTempPassword, pruneTempPasswords } from "@/lib/staff/temp-passwords";
import { TEMP_AGAIN_COPY } from "./StaffAccountForms";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, BadgeCheck, KeyRound, Crown, Eye, Flag, Inbox, Loader2, Lock, MessageSquareText, Power, ScrollText, Send, ShieldAlert, ShieldCheck, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { fill } from "@/lib/teaser";
import { cravioConfirm } from "@/components/ConfirmHost";
import { TicketStatusBadge } from "@/components/support/SupportTickets";
import { SuperAdminButton } from "@/components/admin/SuperAdminDrawer";
import { RoleBadge } from "./RoleBadge";
import { StaffSetPassword, StaffUsernameSignIn, TempPasswordPanel } from "./StaffAccountForms";
import { normalizeStaffUsername, staffUsernameProblem } from "@/lib/staff/staff-accounts";
import { SAFETY_COPY, autoReviewFirst, moderatorActions, type ModeratorAction } from "@/lib/moderation/safety-review";
import { staffModerateReport } from "@/lib/moderation/moderation.functions";
import { SUPPORT_COPY, TICKET_STATUSES, REPLY_MAX, type TicketStatus } from "@/lib/support/tickets";
import { LOWER_ROLES, STAFF_COPY, isStaffCode, type AuditAction, type StaffCopy, type StaffRole } from "@/lib/staff/permissions";
import { OPS_COPY, type OpsCopy } from "@/lib/staff/ops-copy";
import { cannedReplies, cannedReply, insertTemplate } from "@/lib/support/canned-replies";
import { QUEUE_FILTERS, filterQueue, slaOf, sortQueue, sortReports, type QueueFilter } from "@/lib/support/sla";
import {
  emergencyDisableStaff,
  getStaffStatus,
  listAuditLogs,
  listStaffMembers,
  revokeStaffMember,
  saveStaffMember,
  setStaffActive,
  staffGetTicket,
  staffInvestigateUser,
  staffListReports,
  staffListTickets,
  staffReplyTicket,
  staffSetReportStatus,
  staffSetTicketStatus,
  type InvestigationView,
  type ReportRow,
  resetStaffPassword,
  type StaffMember,
  type StaffTicketRow,
} from "@/lib/staff/staff.functions";

type Tab = "tickets" | "reports" | "staff" | "audit";
const field = "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";
const chip = (on: boolean) => `shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${on ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`;
const errMsg = (c: StaffCopy, e: unknown) => {
  const m = e instanceof Error ? e.message : "";
  if (m === "migration") return c.needsMigration;
  if (m in c.staffProblems) return c.staffProblems[m as keyof StaffCopy["staffProblems"]];
  return c.failed;
};

function SlaBadges({ o, t }: { o: OpsCopy; t: StaffTicketRow }) {
  const s = slaOf(t);
  return (
    <>
      {s.priority === "high" && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive"><Flag className="h-3 w-3" />{o.highPriority}</span>}
      {s.state === "warning" && <span className="inline-flex shrink-0 items-center rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">{fill(o.waiting, { age: s.ageLabel })}</span>}
      {s.state === "overdue" && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-destructive-foreground"><AlertTriangle className="h-3 w-3" />{fill(o.overdue, { age: s.ageLabel })}</span>}
    </>
  );
};

function useWhen() {
  const { locale } = useI18n();
  return (iso: string) => {
    try {
      return new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return iso;
    }
  };
}

export function StaffConsole() {
  const { lang, dir } = useI18n();
  const c = STAFF_COPY[lang] ?? STAFF_COPY.en;
  const { data: viewer, isPending: accountPending } = useCreatorAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const viewerPending = !mounted || accountPending;
  const viewerId = mounted ? viewer : null;
  const statusFn = useServerFn(getStaffStatus);
  const me = useQuery({ queryKey: ["staff-status", viewerId], queryFn: () => statusFn(), enabled: !!viewerId, staleTime: 30_000, retry: false });
  const perms = new Set(me.data?.permissions ?? []);
  const tabs: { id: Tab; label: string; Icon: typeof Inbox; show: boolean }[] = [
    { id: "tickets", label: c.tabs.tickets, Icon: Inbox, show: perms.has("tickets.view") || perms.has("tickets.billing") },
    { id: "reports", label: c.tabs.reports, Icon: Flag, show: perms.has("reports.view") },
    { id: "staff", label: c.tabs.staff, Icon: Users, show: perms.has("staff.manage") },
    { id: "audit", label: c.tabs.audit, Icon: ScrollText, show: perms.has("audit.view") },
  ];
  const visible = tabs.filter((t) => t.show);
  const [tab, setTab] = useState<Tab | null>(null);
  const current = visible.find((t) => t.id === tab)?.id ?? visible[0]?.id ?? null;

  const shell = (body: React.ReactNode) => (
    <main dir={dir} className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> Cravio
      </Link>
      <h1 className="mt-3 flex items-center gap-2 font-display text-2xl font-bold">
        <ShieldCheck className="h-6 w-6 text-primary" /> {c.title}
      </h1>
      {body}
    </main>
  );

  if (viewerPending || (viewerId && me.isPending)) return shell(<p className="mt-6 text-sm text-muted-foreground" role="status">{c.loading}</p>);
  if (!viewerId)
    return shell(
      <>
        <Notice icon={<Lock className="h-4 w-4" />}>{c.signIn}</Notice>
        <StaffUsernameSignIn />
      </>,
    );
  if (me.data?.disabled) return shell(<Notice icon={<Lock className="h-4 w-4" />}>{c.staffProblems.disabled}</Notice>);
  if (me.data?.mustChangePassword) return shell(<StaffSetPassword />);
  if (!visible.length) {
    if (me.data?.permissions.length) return shell(<div className="mt-4"><SuperAdminButton /></div>);
    return shell(<Notice icon={<Lock className="h-4 w-4" />}>{me.data?.isOwner === false && me.data?.migrated === false ? c.needsMigration : c.notAllowed}</Notice>);
  }

  const badges = [...(me.data?.isOwner ? [{ label: c.owner, owner: true }] : []), ...(me.data?.roles ?? []).map((r) => ({ label: c.roles[r], owner: false }))];
  return shell(
    <>
      <p className="mt-1 text-sm text-muted-foreground">{c.intro}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {badges.map((b) => <RoleBadge key={b.label} label={b.label} owner={b.owner} />)}
        <span className="ms-auto">
          {me.data?.isOwner ? (
            <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-200">
              <Crown className="h-3.5 w-3.5" /> {(OPS_COPY[lang] ?? OPS_COPY.en).adminPage}
            </Link>
          ) : (
            <SuperAdminButton />
          )}
        </span>
      </div>
      {me.data?.migrated === false && <Notice icon={<ShieldAlert className="h-4 w-4" />}>{c.needsMigration}</Notice>}
      <div role="tablist" className="mt-5 flex gap-1 overflow-x-auto rounded-full border border-border bg-foreground/[0.03] p-1">
        {visible.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={current === id}
            onClick={() => setTab(id)}
            className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${current === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {current === "tickets" && <TicketsTab c={c} canInvestigate={perms.has("user.investigate")} />}
        {current === "reports" && <ReportsTab c={c} />}
        {current === "staff" && <StaffTab c={c} isOwner={!!me.data?.isOwner} viewerId={viewerId} />}
        {current === "audit" && <AuditTab c={c} />}
      </div>
    </>,
  );
}

function Notice({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-border bg-secondary/50 p-3 text-sm text-muted-foreground">
      <span className="mt-0.5 shrink-0">{icon}</span> {children}
    </p>
  );
}

function ListState({ c, q, empty }: { c: StaffCopy; q: { isPending: boolean; isError: boolean; error: unknown }; empty: boolean }) {
  if (q.isPending) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-foreground/[0.06]" />)}</div>;
  if (q.isError) return <Notice icon={<ShieldAlert className="h-4 w-4" />}>{errMsg(c, q.error)}</Notice>;
  if (empty) return <p className="py-6 text-center text-sm text-muted-foreground">{c.empty}</p>;
  return null;
}

// ---------- Tickets ----------

export function TicketsTab({ c, canInvestigate }: { c: StaffCopy; canInvestigate: boolean }) {
  const { lang } = useI18n();
  const sc = SUPPORT_COPY[lang] ?? SUPPORT_COPY.en;
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  const listFn = useServerFn(staffListTickets);
  const [status, setStatus] = useState<TicketStatus | null>("open");
  const [queue, setQueue] = useState<QueueFilter>("all");
  const [open, setOpen] = useState<StaffTicketRow | null>(null);
  const list = useQuery({ queryKey: ["staff-tickets", status], queryFn: () => listFn({ data: { status } }), retry: false, refetchInterval: 60_000 });
  const shown = list.data ? sortQueue(filterQueue(list.data, queue)) : [];
  if (open) return <StaffTicket c={c} row={open} canInvestigate={canInvestigate} onBack={() => setOpen(null)} />;
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button type="button" className={chip(status === null)} onClick={() => setStatus(null)}>{c.all}</button>
        {TICKET_STATUSES.map((s) => (
          <button key={s} type="button" className={chip(status === s)} onClick={() => setStatus(s)}>{sc.statuses[s]}</button>
        ))}
      </div>
      <div role="radiogroup" aria-label={o.filters.all} className="inline-flex rounded-full border border-border p-0.5">
        {QUEUE_FILTERS.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={queue === f} onClick={() => setQueue(f)} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${queue === f ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {o.filters[f]}
          </button>
        ))}
      </div>
      <ListState c={c} q={list} empty={shown.length === 0} />
      <ul className="space-y-2">
        {shown.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => setOpen(t)} className="glass flex w-full min-w-0 flex-col gap-1 rounded-xl px-3 py-2.5 text-start transition hover:bg-secondary/60 sm:flex-row sm:items-center sm:gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span dir="ltr" className="shrink-0 font-mono text-xs text-muted-foreground">{t.code}</span>
                <TicketStatusBadge status={t.status} label={sc.statuses[t.status]} />
                <SlaBadges o={o} t={t} />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.subject}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{sc.categories[t.category]}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StaffTicket({ c, row, canInvestigate, onBack }: { c: StaffCopy; row: StaffTicketRow; canInvestigate: boolean; onBack: () => void }) {
  const { lang } = useI18n();
  const sc = SUPPORT_COPY[lang] ?? SUPPORT_COPY.en;
  const when = useWhen();
  const qc = useQueryClient();
  const getFn = useServerFn(staffGetTicket);
  const replyFn = useServerFn(staffReplyTicket);
  const statusFn = useServerFn(staffSetTicketStatus);
  const investigateFn = useServerFn(staffInvestigateUser);
  const key = ["staff-ticket", row.id];
  const t = useQuery({ queryKey: key, queryFn: () => getFn({ data: { ticketId: row.id } }), retry: false });
  const [body, setBody] = useState("");
  const [view, setView] = useState<InvestigationView | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ["staff-tickets"] });
  };
  const reply = useMutation({
    mutationFn: (s: TicketStatus | null) => replyFn({ data: { ticketId: row.id, body, status: s } }),
    onSuccess: () => {
      setBody("");
      refresh();
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const setStatus = useMutation({
    mutationFn: (s: TicketStatus) => statusFn({ data: { ticketId: row.id, status: s } }),
    onSuccess: () => {
      toast.success(c.done);
      refresh();
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const investigate = useMutation({
    mutationFn: () => investigateFn({ data: { ticketId: row.id } }),
    onSuccess: (v) => setView(v),
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const ticket = t.data?.ticket ?? row;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {sc.back}
        </button>
        <span dir="ltr" className="font-mono text-xs text-muted-foreground">{ticket.code}</span>
        <TicketStatusBadge status={ticket.status} label={sc.statuses[ticket.status]} />
      </div>
      <div className="glass rounded-2xl p-4">
        <p className="break-words font-semibold">{ticket.subject}</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">{c.from}</dt>
          <dd dir="ltr" className="min-w-0 break-all text-start">{ticket.email}{ticket.hasAccount ? "" : ` (${c.guest})`}</dd>
          <dt className="text-muted-foreground">{sc.category}</dt>
          <dd>{sc.categories[ticket.category]}</dd>
          {ticket.creationRef && (
            <>
              <dt className="text-muted-foreground">{c.creation}</dt>
              <dd dir="ltr" className="min-w-0 break-all text-start font-mono">{ticket.creationRef}</dd>
            </>
          )}
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-xs text-muted-foreground" htmlFor="ticket-status">{c.status}</label>
          <MenuSelect id="ticket-status" label={c.status} value={ticket.status} disabled={setStatus.isPending} onChange={(s) => setStatus.mutate(s)} options={TICKET_STATUSES.map((s) => ({ value: s, label: sc.statuses[s] }))} className={`${field} flex h-auto w-auto py-1.5`} />
          {canInvestigate && ticket.hasAccount && !view && (
            <button type="button" onClick={() => investigate.mutate()} disabled={investigate.isPending} className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-secondary disabled:opacity-60">
              {investigate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />} {c.investigate}
            </button>
          )}
        </div>
        {canInvestigate && ticket.hasAccount && !view && <p className="mt-1 text-[11px] text-muted-foreground">{c.investigateNote}</p>}
      </div>

      {view && <Investigation c={c} view={view} onClose={() => setView(null)} />}

      <ol className="space-y-2" aria-live="polite">
        <ListState c={c} q={t} empty={false} />
        {t.data?.messages.map((m) => (
          <li key={m.id} className={`max-w-[92%] rounded-2xl border px-3 py-2 ${m.from === "staff" ? "ms-auto border-primary/30 bg-primary/10" : "me-auto border-border bg-secondary/50"}`}>
            <p className="text-[11px] font-semibold text-muted-foreground">{m.from === "staff" ? sc.staff : m.from === "user" ? ticket.email : sc.system} · {when(m.at)}</p>
            <p className="mt-0.5 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{m.body}</p>
          </li>
        ))}
      </ol>
      <div className="space-y-2">
        <CannedPicker code={ticket.code} onPick={(text) => setBody((b) => insertTemplate(b, text))} />
        <label className="sr-only" htmlFor="staff-reply">{c.replyAs}</label>
        <textarea id="staff-reply" rows={3} value={body} maxLength={REPLY_MAX} placeholder={c.replyAs} onChange={(e) => setBody(e.target.value)} className={`${field} resize-y`} />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!body.trim() || reply.isPending} onClick={() => reply.mutate("waiting_user")} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50">
            {reply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />} {c.sendAndWait}
          </button>
          <button type="button" disabled={!body.trim() || reply.isPending} onClick={() => reply.mutate("resolved")} className="rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-50">
            {c.send} · {sc.statuses.resolved}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Quick replies: inserts an editable template into the reply box (never sends). */
function CannedPicker({ code, onPick }: { code: string; onPick: (text: string) => void }) {
  const { lang } = useI18n();
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground" title={o.quickRepliesHint}>
        <MessageSquareText className="h-3.5 w-3.5" /> {o.quickReplies}
      </span>
      {cannedReplies(lang).map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => {
            const text = cannedReply(t.id, lang, { ticketCode: code });
            if (text) onPick(text);
          }}
          className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium transition hover:border-primary/50 hover:bg-primary/5"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Investigation({ c, view, onClose }: { c: StaffCopy; view: InvestigationView; onClose: () => void }) {
  const when = useWhen();
  return (
    <section aria-label={c.investigate} className="rounded-2xl border border-primary/30 bg-primary/[0.04] p-4">
      <div className="flex items-center gap-2">
        <Lock className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">{c.readOnly}</span>
        <span className="flex-1 text-[11px] text-muted-foreground">{c.investigateNote}</span>
        <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">✕</button>
      </div>

      <h3 className="mt-3 text-sm font-semibold">{c.credits}</h3>
      {view.credits ? (
        <dl className="mt-1 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {[
            [c.plan, view.credits.plan],
            [c.usedToday, view.credits.usedToday],
            [c.usedWeek, view.credits.usedWeek],
            [c.usedMonth, view.credits.usedMonth],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl border border-border bg-background/50 p-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground">{c.empty}</p>
      )}
      {view.aiUsage.length > 0 && (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-muted-foreground">{c.aiUsage}</summary>
          <ul className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3">
            {view.aiUsage.map((u) => (
              <li key={`${u.day}-${u.kind}`} className="tabular-nums"><span dir="ltr">{u.day}</span> · {u.kind}: {u.count}</li>
            ))}
          </ul>
        </details>
      )}

      <h3 className="mt-4 text-sm font-semibold">{c.creations} ({view.creations.length})</h3>
      {view.creations.length === 0 && <p className="text-xs text-muted-foreground">{c.noCreations}</p>}
      <ul className="mt-1 space-y-2">
        {view.creations.map((p) => (
          <li key={p.id} className="rounded-xl border border-border bg-background/50 p-2">
            <details>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium">{p.title || "—"}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.published ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{p.published ? c.published : c.draft}</span>
                <span className="text-[11px] text-muted-foreground">{p.status}</span>
                <span className="text-[11px] text-muted-foreground">{when(p.createdAt)}</span>
              </summary>
              {p.slug && <p dir="ltr" className="mt-1 text-start font-mono text-[11px] text-muted-foreground">/p/{p.slug}</p>}
              <p className="mt-2 text-xs font-semibold">{c.prompts}</p>
              {p.prompts.length === 0 ? (
                <p className="text-xs text-muted-foreground">{c.noPrompts}</p>
              ) : (
                <ol className="mt-1 space-y-1">
                  {p.prompts.map((pr, i) => (
                    <li key={i} className="rounded-lg bg-secondary/50 px-2 py-1 text-xs">
                      {pr.at && <span className="me-1 text-muted-foreground">{when(pr.at)} ·</span>}
                      <span className="whitespace-pre-wrap break-words">{pr.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Reports ----------

const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;
type ReportStatus = (typeof REPORT_STATUSES)[number];
const reportLink = (type: string, id: string): string | null => {
  if (type === "publish") return `/p/${encodeURIComponent(id)}`;
  if (type === "share") return `/s/${encodeURIComponent(id)}`;
  if (type === "arcade") return `/arcade?game=${encodeURIComponent(id)}`;
  return null;
};

export function ReportsTab({ c }: { c: StaffCopy }) {
  const { lang } = useI18n();
  const sc = SAFETY_COPY[lang] ?? SAFETY_COPY.en;
  const when = useWhen();
  const qc = useQueryClient();
  const moderateFn = useServerFn(staffModerateReport);
  const moderate = useMutation({
    mutationFn: (v: { id: string; action: ModeratorAction }) => moderateFn({ data: { reportId: v.id, action: v.action } }),
    onSuccess: () => {
      toast.success(sc.done);
      void qc.invalidateQueries({ queryKey: ["staff-reports"] });
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const runModeration = async (r: ReportRow, action: ModeratorAction) => {
    if (action === "hide_revoke" && !(await cravioConfirm(fill(sc.confirmHideRevoke, { name: r.item?.ownerName ?? "—" })))) return;
    moderate.mutate({ id: r.id, action });
  };
  const listFn = useServerFn(staffListReports);
  const setFn = useServerFn(staffSetReportStatus);
  const [status, setStatus] = useState<ReportStatus | null>("open");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = useQuery({ queryKey: ["staff-reports", status], queryFn: () => listFn({ data: { status } }), retry: false });
  const decide = useMutation({
    mutationFn: (v: { id: string; status: ReportStatus }) => setFn({ data: { reportId: v.id, status: v.status, note: notes[v.id] || undefined } }),
    onSuccess: (_r, v) => {
      toast.success(c.done);
      setNotes((n) => ({ ...n, [v.id]: "" }));
      void qc.invalidateQueries({ queryKey: ["staff-reports"] });
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button type="button" className={chip(status === null)} onClick={() => setStatus(null)}>{c.all}</button>
        {REPORT_STATUSES.map((s) => (
          <button key={s} type="button" className={chip(status === s)} onClick={() => setStatus(s)}>{c.reportStatuses[s]}</button>
        ))}
      </div>
      <ListState c={c} q={list} empty={(list.data?.length ?? 0) === 0} />
      <ul className="space-y-2">
        {autoReviewFirst(sortReports(list.data ?? [])).map((r) => {
          const href = reportLink(r.targetType, r.targetId);
          const auto = r.reason === "auto_safety_review";
          const actions = r.item && (r.status === "open" || r.status === "reviewing") ? moderatorActions(r.item) : [];
          return (
            <li key={r.id} className="glass rounded-xl p-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${auto ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-destructive/10 text-destructive"}`}>
                  {auto ? sc.autoReview : (c.reasons[r.reason as keyof StaffCopy["reasons"]] ?? r.reason)}
                </span>
                {r.item?.status === "pending_review" && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">{sc.pendingBadge}</span>}
                {r.item?.ownerVerified && <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-label="verified" />}
                <span className="text-xs text-muted-foreground">{r.targetType}</span>
                <span dir="ltr" className="min-w-0 truncate font-mono text-xs">{r.targetId}</span>
                <span className="ms-auto text-[11px] text-muted-foreground">{c.reportStatuses[r.status]} · {when(r.createdAt)}</span>
              </div>
              {r.details && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{r.details}</p>}
              {actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {actions.map((a) => (
                    <button
                      key={a}
                      type="button"
                      disabled={moderate.isPending}
                      onClick={() => void runModeration(r, a)}
                      className={
                        a === "approve"
                          ? "rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                          : a === "hide_revoke"
                            ? "rounded-lg bg-destructive px-2.5 py-1.5 text-xs font-bold text-destructive-foreground transition hover:opacity-90 disabled:opacity-50"
                            : "rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50"
                      }
                    >
                      {a === "approve" ? sc.approve : a === "hide" ? sc.hide : sc.hideRevoke}
                    </button>
                  ))}
                </div>
              )}
              {href && (
                <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-medium text-primary underline-offset-2 hover:underline">{c.openItem}</a>
              )}
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor={`note-${r.id}`}>{c.note}</label>
                <input id={`note-${r.id}`} value={notes[r.id] ?? ""} maxLength={1000} placeholder={c.notePlaceholder} onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))} className={`${field} py-1.5`} />
                <div className="flex shrink-0 gap-1.5">
                  {REPORT_STATUSES.filter((s) => s !== r.status && s !== "open").map((s) => (
                    <button key={s} type="button" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: s })} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-secondary disabled:opacity-50">
                      {c.reportStatuses[s]}
                    </button>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- Staff accounts ----------

type Draft = { userId?: string; method: "email" | "username"; email: string; username: string; staffCode: string; displayName: string; role: StaffRole };
const emptyDraft: Draft = { method: "email", email: "", username: "", staffCode: "", displayName: "", role: "support" };

export function StaffTab({ c, isOwner, viewerId }: { c: StaffCopy; isOwner: boolean; viewerId: string }) {
  const { lang } = useI18n();
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  const killFn = useServerFn(emergencyDisableStaff);
  const qc = useQueryClient();
  const listFn = useServerFn(listStaffMembers);
  const saveFn = useServerFn(saveStaffMember);
  const activeFn = useServerFn(setStaffActive);
  const revokeFn = useServerFn(revokeStaffMember);
  const list = useQuery({ queryKey: ["staff-members"], queryFn: () => listFn(), retry: false });
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["staff-members"] });
  const save = useMutation({
    mutationFn: (d: Draft) =>
      saveFn({
        data: {
          userId: d.userId,
          method: d.userId ? "email" : d.method,
          email: d.userId || d.method === "username" ? undefined : d.email,
          username: d.userId || d.method === "email" ? undefined : normalizeStaffUsername(d.username),
          staffCode: d.staffCode,
          displayName: d.displayName,
          role: d.role,
        },
      }),
    onSuccess: (r, d) => {
      if (r.tempPassword) {
        const entry = { name: d.displayName, username: normalizeStaffUsername(d.username), password: r.tempPassword };
        keepTempPassword(localStorage, r.userId, entry);
        setShown({ ...entry, userId: r.userId });
      }
      else toast.success(r.invited ? c.invited : c.linked);
      setDraft(null);
      refresh();
    },
    onError: (e) => {
      const m = e instanceof Error ? e.message : "";
      const errs = o.accounts.errors;
      toast.error(m === "username" ? errs.usernameFormat : m === "usernameReserved" || m === "usernameTaken" ? errs[m] : errMsg(c, e));
    },
  });
  const toggle = useMutation({
    mutationFn: (m: StaffMember) => activeFn({ data: { userId: m.userId, active: !m.active } }),
    onSuccess: refresh,
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const kill = useMutation({
    mutationFn: (m: StaffMember) => killFn({ data: { userId: m.userId } }),
    onSuccess: () => {
      toast.success(o.disabledNow);
      refresh();
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const [shown, setShown] = useState<{ userId: string; name: string; username: string | null; password: string } | null>(null);
  // Temporary passwords kept on this device (never on the server) so they can be shown again,
  // until the member sets their own. Read after hydration.
  const [keptIds, setKeptIds] = useState<string[]>([]);
  useEffect(() => {
    if (list.data) setKeptIds(pruneTempPasswords(localStorage, list.data));
  }, [list.data]);
  const resetFn = useServerFn(resetStaffPassword);
  const reset = useMutation({
    mutationFn: (m: StaffMember) => resetFn({ data: { userId: m.userId } }),
    onSuccess: (r, m) => {
      const entry = { name: m.displayName, username: m.username, password: r.tempPassword };
      keepTempPassword(localStorage, m.userId, entry);
      setKeptIds((ids) => (ids.includes(m.userId) ? ids : [...ids, m.userId]));
      setShown({ ...entry, userId: m.userId });
      refresh();
    },
    onError: (e) => toast.error(errMsg(c, e)),
  });
  const revoke = useMutation({
    mutationFn: (m: StaffMember) => revokeFn({ data: { userId: m.userId } }),
    onSuccess: refresh,
    onError: (e) => toast.error(errMsg(c, e)),
  });
  // Admins hand out the four lower roles; only the owner hands out "admin".
  const roles: StaffRole[] = isOwner ? ["admin", ...LOWER_ROLES] : [...LOWER_ROLES];
  const manageable = (m: StaffMember) => m.userId !== viewerId && (m.role !== "admin" || isOwner);
  const codeOk = !draft || !draft.staffCode || isStaffCode(draft.staffCode);
  const acc = o.accounts;
  const usernameProblem = draft && draft.method === "username" && !draft.userId && draft.username ? staffUsernameProblem(normalizeStaffUsername(draft.username)) : null;

  return (
    <div className="space-y-3">
      {shown && (
        <TempPasswordPanel
          name={shown.name}
          username={shown.username}
          password={shown.password}
          onDone={() => setShown(null)}
          onForget={() => {
            forgetTempPassword(localStorage, shown.userId);
            setKeptIds((ids) => ids.filter((id) => id !== shown.userId));
            setShown(null);
          }}
        />
      )}
      {draft ? (
        <form
          className="glass space-y-3 rounded-2xl p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft && isStaffCode(draft.staffCode) && draft.displayName.trim() && !usernameProblem) save.mutate(draft);
          }}
        >
          {!draft.userId && (
            <fieldset>
              <legend className="mb-1 text-sm font-medium">{acc.method}</legend>
              <div className="flex gap-1.5">
                {(["email", "username"] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={draft.method === m} onClick={() => setDraft({ ...draft, method: m })} className={chip(draft.method === m)}>
                    {m === "email" ? acc.byEmail : acc.byUsername}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {!draft.userId && draft.method === "username" && (
            <div>
              <label htmlFor="staff-new-username" className="mb-1 block text-sm font-medium">{acc.username}</label>
              <input id="staff-new-username" dir="ltr" required autoCapitalize="none" spellCheck={false} value={draft.username} maxLength={32} onChange={(e) => setDraft({ ...draft, username: e.target.value.toLowerCase() })} className={field} aria-invalid={!!usernameProblem} />
              <p className={`mt-1 text-[11px] ${usernameProblem ? "text-destructive" : "text-muted-foreground"}`}>
                {usernameProblem === "reserved" ? acc.errors.usernameReserved : usernameProblem ? acc.errors.usernameFormat : acc.usernameHelp}
              </p>
            </div>
          )}
          {!draft.userId && draft.method === "email" && (
            <div>
              <label htmlFor="staff-email" className="mb-1 block text-sm font-medium">{c.email}</label>
              <input id="staff-email" type="email" dir="ltr" required value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className={field} />
              <p className="mt-1 text-[11px] text-muted-foreground">{c.emailHelp}</p>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-code" className="mb-1 block text-sm font-medium">{c.staffCode}</label>
              <input id="staff-code" dir="ltr" required value={draft.staffCode} maxLength={32} onChange={(e) => setDraft({ ...draft, staffCode: e.target.value.toLowerCase() })} className={field} aria-invalid={!codeOk} />
              {!codeOk && <p className="mt-1 text-[11px] text-destructive">{c.staffProblems.code}</p>}
            </div>
            <div>
              <label htmlFor="staff-name" className="mb-1 block text-sm font-medium">{c.displayName}</label>
              <input id="staff-name" required value={draft.displayName} maxLength={60} onChange={(e) => setDraft({ ...draft, displayName: e.target.value })} className={field} />
            </div>
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">{c.role}</legend>
            <div className="space-y-1.5">
              {roles.map((r) => (
                <label key={r} className="flex cursor-pointer items-start gap-2 rounded-xl border border-border p-2 text-sm has-[:checked]:border-primary/60 has-[:checked]:bg-primary/5">
                  <input type="radio" name="staff-role" value={r} checked={draft.role === r} onChange={() => setDraft({ ...draft, role: r })} className="mt-0.5 accent-primary" />
                  <span>
                    <span className="font-semibold">{c.roles[r]}</span>
                    <span className="block text-xs text-muted-foreground">{c.roleHelp[r]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button type="submit" disabled={save.isPending} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {c.save}
            </button>
            <button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-border px-4 py-2 text-sm font-medium transition hover:bg-secondary">✕</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setDraft(emptyDraft)} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
          <UserPlus className="h-4 w-4" /> {c.addStaff}
        </button>
      )}

      <ListState c={c} q={list} empty={(list.data?.length ?? 0) === 0} />
      <ul className="space-y-2">
        {list.data?.map((m) => (
          <li key={m.userId} className={`glass flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center ${m.active ? "" : "opacity-70"}`}>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {m.displayName}
                <span dir="ltr" className="font-mono text-xs font-normal text-muted-foreground">@{m.staffCode}</span>
                <RoleBadge label={c.roles[m.role]} />
                <span className={`rounded-full px-2 py-0.5 text-[11px] ${m.active ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{m.active ? c.active : c.disabled}</span>
              </p>
              {m.email && <p dir="ltr" className="truncate text-start text-xs text-muted-foreground">{m.email}</p>}
              {!m.email && m.username && (
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <KeyRound className="h-3 w-3" /> <span dir="ltr" className="font-mono">{m.username}</span>
                  {m.mustChangePassword && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">{acc.needsNewPassword}</span>}
                </p>
              )}
            </div>
            {manageable(m) && (
              <div className="flex shrink-0 flex-wrap gap-1.5">
                <button type="button" onClick={() => setDraft({ userId: m.userId, method: "email", email: m.email ?? "", username: m.username ?? "", staffCode: m.staffCode, displayName: m.displayName, role: m.role })} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-secondary">
                  {c.edit}
                </button>
                {!m.email && m.username && m.mustChangePassword && keptIds.includes(m.userId) && (
                  <button
                    type="button"
                    onClick={() => {
                      const k = keptTempPassword(localStorage, m.userId);
                      if (k) setShown({ ...k, userId: m.userId });
                      else setKeptIds((ids) => ids.filter((id) => id !== m.userId));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-400/10 px-2.5 py-1.5 text-xs font-semibold transition hover:bg-amber-400/20"
                  >
                    <KeyRound className="h-3.5 w-3.5" /> {TEMP_AGAIN_COPY[lang].show}
                  </button>
                )}
                {!m.email && m.username && m.active && (
                  <button
                    type="button"
                    disabled={reset.isPending}
                    onClick={async () => {
                      if (await cravioConfirm(fill(acc.confirmNewTemp, { name: m.displayName }))) reset.mutate(m);
                    }}
                    className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-secondary disabled:opacity-50"
                  >
                    {acc.newTemp}
                  </button>
                )}
                {m.active ? (
                  <button
                    type="button"
                    disabled={kill.isPending}
                    onClick={async () => {
                      if (await cravioConfirm(fill(o.confirmDisable, { name: m.displayName }))) kill.mutate(m);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-destructive px-2.5 py-1.5 text-xs font-bold text-destructive-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Power className="h-3.5 w-3.5" /> {o.disableNow}
                  </button>
                ) : (
                  <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate(m)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-secondary disabled:opacity-50">
                    {c.enable}
                  </button>
                )}
                <button
                  type="button"
                  disabled={revoke.isPending}
                  onClick={async () => {
                    if (await cravioConfirm(fill(c.confirmRevoke, { name: m.displayName }))) revoke.mutate(m);
                  }}
                  className="rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50"
                >
                  {c.revoke}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Audit log ----------

export function AuditTab({ c }: { c: StaffCopy }) {
  const when = useWhen();
  const listFn = useServerFn(listAuditLogs);
  const [action, setAction] = useState<AuditAction | null>(null);
  const list = useQuery({ queryKey: ["staff-audit", action], queryFn: () => listFn({ data: { action } }), retry: false });
  return (
    <div className="space-y-3">
      <MenuSelect
        label={c.action}
        value={action ?? ""}
        onChange={(v) => setAction((v || null) as AuditAction | null)}
        options={[{ value: "", label: c.all }, ...(Object.keys(c.actions) as AuditAction[]).map((a) => ({ value: a, label: c.actions[a] }))]}
        className={`${field} flex h-auto w-auto`}
      />
      <ListState c={c} q={list} empty={(list.data?.length ?? 0) === 0} />
      <ul className="space-y-1.5">
        {list.data?.map((r) => (
          <li key={r.id} className="rounded-xl border border-border px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold">{c.actions[r.action as AuditAction] ?? r.action}</span>
              <span dir="ltr" className="font-mono text-muted-foreground">@{r.who}</span>
              <span className="text-muted-foreground">→ {r.targetType}{r.targetId ? <span dir="ltr"> {r.targetId}</span> : null}</span>
              <span className="ms-auto text-muted-foreground">{when(r.at)}</span>
            </div>
            {r.details !== "{}" && <p dir="ltr" className="mt-1 break-all text-start font-mono text-[11px] text-muted-foreground">{r.details}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
