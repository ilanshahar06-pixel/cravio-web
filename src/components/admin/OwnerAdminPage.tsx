// /admin: everything the owner manages, in one tabbed page. Nothing renders until the server
// confirms the caller is the owner (getStaffStatus → isOwner), and every action behind these
// tabs is checked again on the server. The panels are the same ones staff see, reused here.
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, CalendarDays, Coins, Crown, Inbox, LayoutDashboard, Loader2, Lock, Sparkles, Users, type LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { OPS_COPY } from "@/lib/staff/ops-copy";
import { STAFF_COPY } from "@/lib/staff/permissions";
import { getStaffStatus } from "@/lib/staff/staff.functions";
import { AuditTab, ReportsTab, StaffTab, TicketsTab } from "@/components/staff/StaffConsole";
import { RoleBadge } from "@/components/staff/RoleBadge";
import { ShowcasePanel } from "./SuperAdminDrawer";
import { BillingPanel, ChallengesPanel, CreatorsPanel, OwnerSummaryCard } from "./StaffDrawerTabs";

type AdminTab = "overview" | "showcase" | "challenges" | "creators" | "billing" | "support" | "staff";
const TAB_ICONS: Record<AdminTab, LucideIcon> = {
  overview: LayoutDashboard,
  showcase: Sparkles,
  challenges: CalendarDays,
  creators: BadgeCheck,
  billing: Coins,
  support: Inbox,
  staff: Users,
};
const TABS = Object.keys(TAB_ICONS) as AdminTab[];

const subChip = (on: boolean) =>
  `rounded-full px-3 py-1 text-xs font-semibold transition ${on ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`;

export function OwnerAdminPage() {
  const { lang, dir } = useI18n();
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  const sc = STAFF_COPY[lang] ?? STAFF_COPY.en;
  const { data: viewer, isPending: accountPending } = useCreatorAccount();
  // The account is only known in the browser: the server and the first client render both show
  // "checking", so no admin UI ever flashes before the owner check comes back.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const viewerId = mounted ? viewer : null;
  const statusFn = useServerFn(getStaffStatus);
  const status = useQuery({ queryKey: ["staff-status", viewerId], queryFn: () => statusFn(), enabled: !!viewerId, staleTime: 30_000, retry: false });
  const [tab, setTab] = useState<AdminTab>("overview");
  const [supportView, setSupportView] = useState<"tickets" | "reports">("tickets");
  const [staffView, setStaffView] = useState<"staff" | "audit">("staff");

  const checking = !mounted || accountPending || (!!viewerId && status.isPending);
  const isOwner = !checking && status.data?.isOwner === true;

  const shell = (body: React.ReactNode) => (
    <main dir={dir} className="mx-auto w-full max-w-5xl px-4 pb-32 pt-6 sm:px-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> Cravio
      </Link>
      <h1 className="mt-3 flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
        <Crown className="h-7 w-7 text-amber-500 drop-shadow-[0_0_10px_rgba(250,204,21,.7)]" />
        <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 bg-clip-text text-transparent">{o.adminPage}</span>
      </h1>
      {body}
    </main>
  );

  if (checking) {
    return shell(
      <p role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> {o.adminLoading}
      </p>,
    );
  }
  if (!isOwner) {
    return shell(
      <div className="glass mt-6 flex items-start gap-3 rounded-2xl p-5">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="font-semibold">{viewerId ? o.adminNotOwner : o.adminSignIn}</p>
          <Link to={viewerId ? "/" : "/auth"} className="mt-3 inline-flex rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            {viewerId ? "Cravio" : o.adminSignInCta}
          </Link>
        </div>
      </div>,
    );
  }

  const label = (t: AdminTab) => (t === "support" ? o.adminTabs.support : t === "staff" ? o.adminTabs.staff : o.tabs[t]);

  return shell(
    <>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground">{o.adminIntro}</p>
        <RoleBadge label={sc.owner} owner />
      </div>

      <div className="relative mt-5">
        <span aria-hidden className="pointer-events-none absolute -inset-x-2 -inset-y-1 rounded-full bg-gradient-to-r from-fuchsia-600/15 via-purple-600/20 to-cyan-500/15 blur-xl" />
        <div role="tablist" aria-label={o.adminPage} className="glass relative flex gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
          {TABS.map((t) => {
            const Icon = TAB_ICONS[t];
            const on = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                id={`admin-tab-${t}`}
                aria-selected={on}
                aria-controls="admin-panel"
                onClick={() => setTab(t)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  on ? "bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-500 text-white shadow-[0_0_18px_-4px_rgba(129,140,248,0.8)]" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" /> {label(t)}
              </button>
            );
          })}
        </div>
      </div>

      <section id="admin-panel" role="tabpanel" aria-labelledby={`admin-tab-${tab}`} className="mt-5">
        {tab === "overview" && <OwnerSummaryCard />}
        {tab === "showcase" && <ShowcasePanel canUnpublish />}
        {tab === "challenges" && <ChallengesPanel />}
        {tab === "creators" && <CreatorsPanel />}
        {tab === "billing" && <BillingPanel canGrant canSetCaps />}
        {tab === "support" && (
          <div className="space-y-3">
            <div className="inline-flex rounded-full border border-border p-0.5">
              <button type="button" aria-pressed={supportView === "tickets"} className={subChip(supportView === "tickets")} onClick={() => setSupportView("tickets")}>{sc.tabs.tickets}</button>
              <button type="button" aria-pressed={supportView === "reports"} className={subChip(supportView === "reports")} onClick={() => setSupportView("reports")}>{sc.tabs.reports}</button>
            </div>
            {supportView === "tickets" ? <TicketsTab c={sc} canInvestigate /> : <ReportsTab c={sc} />}
          </div>
        )}
        {tab === "staff" && viewerId && (
          <div className="space-y-3">
            <div className="inline-flex rounded-full border border-border p-0.5">
              <button type="button" aria-pressed={staffView === "staff"} className={subChip(staffView === "staff")} onClick={() => setStaffView("staff")}>{sc.tabs.staff}</button>
              <button type="button" aria-pressed={staffView === "audit"} className={subChip(staffView === "audit")} onClick={() => setStaffView("audit")}>{sc.tabs.audit}</button>
            </div>
            {staffView === "staff" ? <StaffTab c={sc} isOwner viewerId={viewerId} /> : <AuditTab c={sc} />}
          </div>
        )}
      </section>
    </>,
  );
}
