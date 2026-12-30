// Tabs inside the owner/staff drawer for roles 3–5: the owner's weekly summary, Weekly
// Challenges, verified Marketplace creators, and billing (lookup, capped grants, owner caps).
// Each tab is shown only when the server says the caller may use it, and every action is checked
// again on the server.
import { MenuSelect } from "@/components/ui/menu-select";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CalendarDays, Coins, Loader2, Lock, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { fill } from "@/lib/teaser";
import { cravioConfirm } from "@/components/ConfirmHost";
import { CHALLENGE_COPY, CHALLENGE_THEMES, weekKey, type ChallengeTheme } from "@/lib/challenges/rules";
import { BRIEF_MAX, CREATOR_FILTERS, CREATOR_PAGE, CREATOR_QUERY_MAX, TITLE_MAX, type CreatorFilter } from "@/lib/staff/community-rules";
import { MAX_DAILY_CAP, MAX_GRANT, REASON_MIN } from "@/lib/staff/billing-rules";
import { OPS_COPY, opsErrorText, type OpsCopy } from "@/lib/staff/ops-copy";
import { STAFF_COPY } from "@/lib/staff/permissions";
import { ownerWeeklySummary } from "@/lib/staff/staff.functions";
import {
  staffListChallengeEntries,
  staffListChallenges,
  staffListCreators,
  staffSaveChallenge,
  staffSetCreatorVerified,
  staffSetEntryHidden,
  type StaffChallengeWeek,
} from "@/lib/staff/community.functions";
import { billingLookup, grantCompensationCredits, listCompensationCaps, setCompensationCap } from "@/lib/staff/billing.functions";

const field = "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";
const card = "rounded-2xl border border-border bg-card/60 p-3";
const btn = "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50";

function useOps(): OpsCopy {
  const { lang } = useI18n();
  return OPS_COPY[lang] ?? OPS_COPY.en;
}

function Loading() {
  return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-xl border border-border bg-secondary/50 p-3 text-xs text-muted-foreground">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> {children}
    </p>
  );
}

// ---------- Owner: last 7 days ----------

export function OwnerSummaryCard() {
  const o = useOps();
  const fn = useServerFn(ownerWeeklySummary);
  const q = useQuery({ queryKey: ["owner-weekly-summary"], queryFn: () => fn(), staleTime: 60_000, retry: false });
  const s = q.data;
  return (
    <section aria-label={o.summaryTitle} className={card}>
      <h3 className="text-sm font-semibold">{o.summaryTitle}</h3>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <p className="mt-2 text-xs text-muted-foreground">{opsErrorText(o, q.error)}</p>
      ) : !s || !s.ready ? (
        <div className="mt-2"><Note>{o.summaryNotReady}</Note></div>
      ) : (
        <dl className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              [o.summary.opened, s.ticketsOpened, false],
              [o.summary.resolved, s.ticketsResolved, false],
              [o.summary.reportsHandled, s.reportsHandled ?? "—", false],
              [o.summary.reportsOpen, s.reportsOpen ?? "—", false],
              [o.summary.overdue, s.overdueNow, s.overdueNow > 0],
              [o.summary.investigations, s.investigations, false],
            ] as const
          ).map(([label, value, alert]) => (
            <div key={label} className={`rounded-xl border p-2 ${alert ? "border-destructive/40 bg-destructive/5" : "border-border bg-background/50"}`}>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className={`text-lg font-bold tabular-nums ${alert ? "text-destructive" : ""}`}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

// ---------- Community: Weekly Challenges ----------

export function ChallengesPanel() {
  const o = useOps();
  const { lang, locale } = useI18n();
  const cc = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const fn = useServerFn(staffListChallenges);
  const q = useQuery({ queryKey: ["staff-challenges"], queryFn: () => fn(), retry: false });
  const [editing, setEditing] = useState<string | null>(null);
  const [entriesOf, setEntriesOf] = useState<string | null>(null);
  const current = weekKey();
  const day = (k: string) => {
    try {
      return new Date(`${k}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
    } catch {
      return k;
    }
  };
  if (q.isPending) return <Loading />;
  if (q.isError) return <Note>{opsErrorText(o, q.error)}</Note>;
  if (!q.data.ready) return <Note>{o.needsUpdate}</Note>;
  return (
    <ul className="space-y-2">
      {q.data.weeks.map((w) => (
        <li key={w.weekKey} className={card}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="font-semibold">{w.weekKey === current ? o.thisWeek : `${o.week} ${day(w.weekKey)}`}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${w.scheduled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{w.scheduled ? o.scheduled : o.builtIn}</span>
          </div>
          <p className="mt-1 truncate text-sm">{w.title || cc.themes[w.theme as ChallengeTheme]?.title || w.theme}</p>
          {editing === w.weekKey ? (
            <ChallengeForm o={o} week={w} onDone={() => setEditing(null)} />
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setEditing(w.weekKey)} className={`${btn} border border-border hover:bg-secondary`}>{o.edit}</button>
              {w.id && (
                <button type="button" onClick={() => setEntriesOf(entriesOf === w.id ? null : w.id)} className={`${btn} border border-border hover:bg-secondary`}>{o.entries}</button>
              )}
            </div>
          )}
          {w.id && entriesOf === w.id && <EntriesList o={o} challengeId={w.id} />}
        </li>
      ))}
    </ul>
  );
}

function ChallengeForm({ o, week, onDone }: { o: OpsCopy; week: StaffChallengeWeek; onDone: () => void }) {
  const { lang } = useI18n();
  const cc = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const qc = useQueryClient();
  const saveFn = useServerFn(staffSaveChallenge);
  const [theme, setTheme] = useState<ChallengeTheme>((CHALLENGE_THEMES as readonly string[]).includes(week.theme) ? (week.theme as ChallengeTheme) : CHALLENGE_THEMES[0]);
  const [title, setTitle] = useState(week.title ?? "");
  const [brief, setBrief] = useState(week.brief ?? "");
  const [voting, setVoting] = useState(week.votingOpen);
  const save = useMutation({
    mutationFn: () => saveFn({ data: { weekKey: week.weekKey, theme, title: title || null, brief: brief || null, votingOpen: voting } }),
    onSuccess: () => {
      toast.success(o.saved);
      void qc.invalidateQueries({ queryKey: ["staff-challenges"] });
      onDone();
    },
    onError: (e) => toast.error(opsErrorText(o, e)),
  });
  const id = `ch-${week.weekKey}`;
  return (
    <form
      className="mt-2 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <label className="block text-xs font-medium" htmlFor={`${id}-theme`}>{o.theme}</label>
      <MenuSelect id={`${id}-theme`} label={o.theme} value={theme} onChange={setTheme} options={CHALLENGE_THEMES.map((t) => ({ value: t, label: cc.themes[t]?.title ?? t }))} className={`${field} flex h-auto w-full`} />
      <label className="block text-xs font-medium" htmlFor={`${id}-title`}>{o.titleLabel}</label>
      <input id={`${id}-title`} value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} className={field} />
      <label className="block text-xs font-medium" htmlFor={`${id}-brief`}>{o.briefLabel}</label>
      <textarea id={`${id}-brief`} value={brief} maxLength={BRIEF_MAX} rows={2} onChange={(e) => setBrief(e.target.value)} className={`${field} resize-y`} />
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={voting} onChange={(e) => setVoting(e.target.checked)} className="accent-primary" /> {o.votingOpen}
      </label>
      <div className="flex gap-1.5">
        <button type="submit" disabled={save.isPending} className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}>
          {save.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {o.save}
        </button>
        <button type="button" onClick={onDone} className={`${btn} border border-border hover:bg-secondary`}>{o.cancel}</button>
      </div>
    </form>
  );
}

function EntriesList({ o, challengeId }: { o: OpsCopy; challengeId: string }) {
  const qc = useQueryClient();
  const fn = useServerFn(staffListChallengeEntries);
  const hideFn = useServerFn(staffSetEntryHidden);
  const key = ["staff-challenge-entries", challengeId];
  const q = useQuery({ queryKey: key, queryFn: () => fn({ data: { challengeId } }), retry: false });
  const toggle = useMutation({
    mutationFn: (v: { entryId: string; hidden: boolean }) => hideFn({ data: v }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(opsErrorText(o, e)),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <div className="mt-2"><Note>{opsErrorText(o, q.error)}</Note></div>;
  return (
    <div className="mt-2 space-y-1.5">
      {!q.data.hiddenReady && <Note>{o.needsUpdate}</Note>}
      {q.data.entries.length === 0 && <p className="text-xs text-muted-foreground">{o.noEntries}</p>}
      {q.data.entries.map((e) => (
        <div key={e.id} className={`flex items-center gap-2 rounded-xl border border-border px-2 py-1.5 text-xs ${e.hidden ? "opacity-60" : ""}`}>
          <a href={e.slug ? `/p/${e.slug}` : undefined} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium hover:underline">{e.name}</a>
          <span className="max-w-[35%] truncate text-muted-foreground">{e.creatorName}</span>
          {e.hidden && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px]">{o.hidden}</span>}
          <button type="button" disabled={!q.data.hiddenReady || toggle.isPending} onClick={() => toggle.mutate({ entryId: e.id, hidden: !e.hidden })} className={`${btn} border border-border px-2 py-1 hover:bg-secondary`}>
            {e.hidden ? o.show : o.hide}
          </button>
        </div>
      ))}
    </div>
  );
}

// ---------- Community: verified Marketplace creators ----------

export function CreatorsPanel() {
  const o = useOps();
  const qc = useQueryClient();
  const fn = useServerFn(staffListCreators);
  const setFn = useServerFn(staffSetCreatorVerified);
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<CreatorFilter>("all");
  const [offset, setOffset] = useState(0);
  // Search after a short pause in typing; any new search or filter starts at page 1.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQ(input.trim());
      setOffset(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [input]);
  const key = ["staff-creators", q, filter, offset];
  const list = useQuery({
    queryKey: key,
    queryFn: () => fn({ data: { q: q || undefined, filter, offset, limit: CREATOR_PAGE } }),
    retry: false,
    placeholderData: (prev) => prev,
  });
  const set = useMutation({
    mutationFn: (v: { userId: string; verified: boolean }) => setFn({ data: v }),
    onSuccess: () => {
      toast.success(o.saved);
      void qc.invalidateQueries({ queryKey: ["staff-creators"] });
    },
    onError: (e) => toast.error(opsErrorText(o, e)),
  });
  const data = list.data;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <label className="sr-only" htmlFor="creator-search">{o.creatorSearch}</label>
        <input
          id="creator-search"
          type="search"
          dir="auto"
          value={input}
          maxLength={CREATOR_QUERY_MAX}
          placeholder={o.creatorSearch}
          onChange={(e) => setInput(e.target.value)}
          className={`${field} ps-9`}
        />
      </div>
      <div role="radiogroup" aria-label={o.creatorFilters.all} className="flex gap-1.5 overflow-x-auto pb-0.5">
        {CREATOR_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={filter === f}
            onClick={() => {
              setFilter(f);
              setOffset(0);
            }}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${filter === f ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}
          >
            {o.creatorFilters[f]}
          </button>
        ))}
      </div>

      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <Note>{opsErrorText(o, list.error)}</Note>
      ) : !data?.ready ? (
        <Note>{o.needsUpdate}</Note>
      ) : !data.creators.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{q || filter !== "all" ? o.noMatches : o.noCreators}</p>
      ) : (
        <>
          <ul className={`space-y-2 transition-opacity ${list.isFetching ? "opacity-70" : ""}`}>
            {data.creators.map((cr) => (
              <li key={cr.userId} className={`${card} flex items-center gap-2`}>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold" dir="auto">
                    {cr.name}
                    {cr.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label={o.verified} />}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {fill(o.arcadeCount, { n: cr.publishedArcadeCount })} · {fill(o.listings, { n: cr.listings })} · {fill(o.paid, { n: cr.paidListings })}
                  </p>
                  <p dir="ltr" className="truncate text-start font-mono text-[10px] text-muted-foreground/70">{cr.userId}</p>
                </div>
                {cr.verified ? (
                  <button
                    type="button"
                    disabled={set.isPending}
                    onClick={async () => {
                      if (await cravioConfirm(fill(o.confirmUnverify, { name: cr.name }))) set.mutate({ userId: cr.userId, verified: false });
                    }}
                    className={`${btn} shrink-0 border border-destructive/40 text-destructive hover:bg-destructive/10`}
                  >
                    {o.unverify}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={set.isPending}
                    onClick={async () => {
                      if (await cravioConfirm(fill(o.confirmVerify, { name: cr.name }))) set.mutate({ userId: cr.userId, verified: true });
                    }}
                    className={`${btn} shrink-0 bg-primary text-primary-foreground hover:opacity-90`}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" /> {o.verify}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">{fill(o.pageOf, { from: offset + 1, to: offset + data.creators.length, total: data.total })}</span>
            <div className="flex gap-1.5">
              <button type="button" disabled={offset === 0 || list.isFetching} onClick={() => setOffset((v) => Math.max(0, v - CREATOR_PAGE))} className={`${btn} border border-border hover:bg-secondary`}>
                {o.prev}
              </button>
              <button type="button" disabled={offset + CREATOR_PAGE >= data.total || list.isFetching} onClick={() => setOffset((v) => v + CREATOR_PAGE)} className={`${btn} border border-border hover:bg-secondary`}>
                {o.next}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Billing ----------

export function BillingPanel({ canGrant, canSetCaps }: { canGrant: boolean; canSetCaps: boolean }) {
  const o = useOps();
  const { locale } = useI18n();
  const lookupFn = useServerFn(billingLookup);
  const grantFn = useServerFn(grantCompensationCredits);
  const [query, setQuery] = useState("");
  const [amount, setAmount] = useState(10);
  const [reason, setReason] = useState("");
  const [ticket, setTicket] = useState("");
  const lookup = useMutation({ mutationFn: (q: string) => lookupFn({ data: { query: q } }), onError: (e) => toast.error(opsErrorText(o, e)) });
  const r = lookup.data;
  const grant = useMutation({
    mutationFn: () => grantFn({ data: { userId: r && r.found ? r.userId : "", amount, reason, ticketCode: ticket.trim() || undefined } }),
    onSuccess: () => {
      toast.success(o.granted);
      setReason("");
      if (query.trim()) lookup.mutate(query.trim());
    },
    onError: (e) => toast.error(opsErrorText(o, e)),
  });
  const date = (iso: string | null) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString(locale, { dateStyle: "medium" });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim().length >= 3) lookup.mutate(query.trim());
        }}
      >
        <label className="sr-only" htmlFor="billing-q">{o.lookupPlaceholder}</label>
        <input id="billing-q" dir="ltr" value={query} maxLength={254} placeholder={o.lookupPlaceholder} onChange={(e) => setQuery(e.target.value)} className={field} />
        <button type="submit" disabled={lookup.isPending} className={`${btn} shrink-0 bg-primary text-primary-foreground hover:opacity-90`}>
          {lookup.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />} {o.lookup}
        </button>
      </form>

      {r && !r.found && <p className="text-sm text-muted-foreground">{o.notFoundUser}</p>}
      {r && r.found && (
        <section className={card} aria-label={o.plan}>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground"><Lock className="h-3 w-3" /> {o.readOnly}</p>
          {r.email && <p dir="ltr" className="mt-1 truncate text-start text-sm font-semibold">{r.email}</p>}
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">{o.plan}</dt>
            <dd className="font-semibold">{r.plan === "free" ? o.free : r.plan}{r.interval ? ` · ${r.interval === "year" ? o.yearly : o.monthly}` : ""}</dd>
            <dt className="text-muted-foreground">{o.subscription}</dt>
            <dd>{r.subscription ? `${r.subscription.status}${r.subscription.cancelAtPeriodEnd ? ` · ${o.cancelsAtEnd}` : ""}` : r.hasSubscription ? "—" : o.noSubscription}</dd>
            {r.subscription?.renewsAt && (
              <>
                <dt className="text-muted-foreground">{r.subscription.cancelAtPeriodEnd ? o.proUntil : o.renews}</dt>
                <dd>{date(r.subscription.renewsAt)}</dd>
              </>
            )}
            {r.proUntil && (
              <>
                <dt className="text-muted-foreground">{o.proUntil}</dt>
                <dd>{date(r.proUntil)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{o.bonus}</dt>
            <dd className="font-semibold tabular-nums">{r.credits.bonus}</dd>
            <dt className="text-muted-foreground">{o.usedToday} / {o.usedWeek} / {o.usedMonth}</dt>
            <dd className="tabular-nums">{r.credits.usedToday} / {r.credits.usedWeek} / {r.credits.usedMonth}</dd>
          </dl>
          <h4 className="mt-3 text-xs font-semibold">{o.grantHistory}</h4>
          {r.grants.length === 0 ? (
            <p className="text-xs text-muted-foreground">{o.noGrants}</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {r.grants.map((g, i) => (
                <li key={i} className="rounded-lg bg-secondary/50 px-2 py-1 text-[11px]">
                  <span className="font-semibold tabular-nums">+{g.amount}</span> · {date(g.at)}{g.ticketCode ? <span dir="ltr"> · {g.ticketCode}</span> : null}
                  <span className="block break-words text-muted-foreground">{g.reason}</span>
                </li>
              ))}
            </ul>
          )}

          {canGrant && (
            <form
              className="mt-3 space-y-2 border-t border-border pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                grant.mutate();
              }}
            >
              <h4 className="flex items-center gap-1.5 text-xs font-semibold"><Coins className="h-3.5 w-3.5 text-primary" /> {o.grantTitle}</h4>
              <p className="text-[11px] text-muted-foreground">{r.cap ? (r.cap.ready ? fill(o.capLeft, { n: r.cap.remaining, cap: r.cap.cap }) : o.needsUpdate) : o.uncapped}</p>
              <div className="grid grid-cols-[6rem_1fr] gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium" htmlFor="grant-amount">{o.amount}</label>
                  <input id="grant-amount" type="number" inputMode="numeric" min={1} max={r.cap ? Math.min(MAX_GRANT, r.cap.remaining) : MAX_GRANT} value={amount} onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))} className={field} />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium" htmlFor="grant-ticket">{o.ticketCode}</label>
                  <input id="grant-ticket" dir="ltr" value={ticket} maxLength={20} placeholder="CRV-1042" onChange={(e) => setTicket(e.target.value)} className={field} />
                </div>
              </div>
              <label className="block text-[11px] font-medium" htmlFor="grant-reason">{o.reason}</label>
              <textarea id="grant-reason" rows={2} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className={`${field} resize-y`} />
              <p className="text-[11px] text-muted-foreground">{o.reasonHint}</p>
              <button type="submit" disabled={grant.isPending || reason.trim().length < REASON_MIN || amount < 1 || (!!r.cap && amount > r.cap.remaining)} className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}>
                {grant.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {o.grant}
              </button>
            </form>
          )}
        </section>
      )}

      {canSetCaps && <CapsPanel o={o} />}
    </div>
  );
}

/** Owner only: each billing staff member's (and admin's) daily compensation cap. */
function CapsPanel({ o }: { o: OpsCopy }) {
  const { lang } = useI18n();
  const sc = STAFF_COPY[lang] ?? STAFF_COPY.en;
  const qc = useQueryClient();
  const fn = useServerFn(listCompensationCaps);
  const setFn = useServerFn(setCompensationCap);
  const q = useQuery({ queryKey: ["billing-caps"], queryFn: () => fn(), retry: false });
  const [draft, setDraft] = useState<Record<string, number>>({});
  const save = useMutation({
    mutationFn: (v: { staffUserId: string; cap: number }) => setFn({ data: v }),
    onSuccess: () => {
      toast.success(o.capSaved);
      void qc.invalidateQueries({ queryKey: ["billing-caps"] });
    },
    onError: (e) => toast.error(opsErrorText(o, e)),
  });
  return (
    <section className={card} aria-label={o.capsTitle}>
      <h4 className="text-xs font-semibold">{o.capsTitle}</h4>
      <p className="text-[11px] text-muted-foreground">{o.capsHint}</p>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <p className="mt-2 text-xs text-muted-foreground">{opsErrorText(o, q.error)}</p>
      ) : !q.data.ready ? (
        <div className="mt-2"><Note>{o.needsUpdate}</Note></div>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {q.data.rows.map((row) => {
            const value = draft[row.userId] ?? row.cap;
            return (
              <li key={row.userId} className="flex flex-wrap items-center gap-2 text-xs">
                <span className="min-w-0 flex-1 truncate font-medium">{row.displayName} <span dir="ltr" className="text-muted-foreground">@{row.staffCode}</span></span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">{sc.roles[row.role]}</span>
                <span className="text-muted-foreground">{fill(o.usedOfCap, { used: row.usedToday })}</span>
                <label className="sr-only" htmlFor={`cap-${row.userId}`}>{o.capsTitle}</label>
                <input id={`cap-${row.userId}`} type="number" min={0} max={MAX_DAILY_CAP} value={value} onChange={(e) => setDraft((d) => ({ ...d, [row.userId]: Math.max(0, Math.min(MAX_DAILY_CAP, Math.floor(Number(e.target.value) || 0))) }))} className={`${field} w-20 py-1`} />
                <button type="button" disabled={save.isPending || value === row.cap} onClick={() => save.mutate({ staffUserId: row.userId, cap: value })} className={`${btn} border border-border hover:bg-secondary`}>{o.save}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
