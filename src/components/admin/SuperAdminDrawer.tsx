// The owner's and staff's control drawer: the owner's weekly summary, the Arcade showcase (pin
// the #1 spot, feature, unpublish), Weekly Challenges, verified creators and billing. Each tab
// appears only when the server says this person's role allows it, and every action is checked
// again on the server (role row AND active staff profile).
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgeCheck, CalendarDays, Coins, Crown, EyeOff, LayoutDashboard, Loader2, Pin, PinOff, ShieldAlert, ShieldCheck, Sparkles, Star, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { communityCopy } from "@/lib/community/copy";
import { adminListShowcase, adminSetFeatured, adminSetPin, adminUnpublish } from "@/lib/community/community.functions";
import { cravioConfirm } from "@/components/ConfirmHost";
import { STAFF_COPY, type Permission } from "@/lib/staff/permissions";
import { getStaffStatus, type StaffStatus } from "@/lib/staff/staff.functions";
import { OPS_COPY } from "@/lib/staff/ops-copy";
import { RoleBadge } from "@/components/staff/RoleBadge";
import { BillingPanel, ChallengesPanel, CreatorsPanel, OwnerSummaryCard } from "./StaffDrawerTabs";

type DrawerTab = "overview" | "showcase" | "challenges" | "creators" | "billing";
const TAB_PERMISSION: Record<DrawerTab, Permission> = {
  overview: "summary.view",
  showcase: "community.showcase",
  challenges: "community.challenges",
  creators: "community.verify",
  billing: "billing.lookup",
};
const TAB_ICON = { overview: LayoutDashboard, showcase: Sparkles, challenges: CalendarDays, creators: BadgeCheck, billing: Coins } as const;
const CONSOLE_PERMISSIONS: Permission[] = ["tickets.view", "tickets.billing", "reports.view", "staff.manage", "audit.view"];

/** The signed-in person's staff status, as the server says. Null while unknown or signed out. */
export function useStaffStatus(): StaffStatus | null {
  const { data: viewerId } = useCreatorAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const statusFn = useServerFn(getStaffStatus);
  const { data } = useQuery({
    queryKey: ["staff-status", viewerId],
    queryFn: () => statusFn(),
    enabled: mounted && !!viewerId,
    staleTime: 60_000,
    retry: false,
  });
  return mounted && viewerId ? (data ?? null) : null;
}

/** Whether the signed-in person is the owner (super-admin), as the server says. False while unknown. */
export function useSuperAdmin(): boolean {
  return !!useStaffStatus()?.isOwner;
}

const drawerTabsFor = (s: StaffStatus | null): DrawerTab[] => {
  if (!s || s.disabled) return [];
  const p = new Set(s.permissions);
  return (Object.keys(TAB_PERMISSION) as DrawerTab[]).filter((t) => p.has(TAB_PERMISSION[t]));
};

export function SuperAdminButton() {
  const status = useStaffStatus();
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const tabs = drawerTabsFor(status);
  if (!status || !tabs.length) return null;
  const label = status.isOwner ? communityCopy(lang).adminOpen : (STAFF_COPY[lang] ?? STAFF_COPY.en).title;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-700 shadow-[0_0_14px_rgba(250,204,21,.35)] dark:text-amber-200"
      >
        {status.isOwner ? <Crown className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />} {label}
      </button>
      {open && <SuperAdminDrawer status={status} onClose={() => setOpen(false)} />}
    </>
  );
}

export function SuperAdminDrawer({ status, onClose }: { status: StaffStatus; onClose: () => void }) {
  const { lang, dir } = useI18n();
  const c = communityCopy(lang);
  const sc = STAFF_COPY[lang] ?? STAFF_COPY.en;
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  const tabs = drawerTabsFor(status);
  const [tab, setTab] = useState<DrawerTab | null>(null);
  const current = tabs.find((t) => t === tab) ?? tabs[0] ?? null;
  const perms = new Set(status.permissions);
  const hasConsole = CONSOLE_PERMISSIONS.some((p) => perms.has(p));
  const badges = [...(status.isOwner ? [{ label: sc.owner, owner: true }] : []), ...status.roles.map((r) => ({ label: sc.roles[r], owner: false }))];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-background/70 backdrop-blur-sm" onClick={onClose}>
      <aside
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-label={status.isOwner ? c.adminTitle : sc.title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-s border-amber-400/40 bg-background/95 text-foreground shadow-[0_0_50px_rgba(250,204,21,.18)]"
      >
        <header className="flex items-start gap-3 border-b border-border p-4">
          {status.isOwner ? <Crown className="mt-0.5 h-6 w-6 shrink-0 text-amber-500 drop-shadow-[0_0_8px_rgba(250,204,21,.8)]" /> : <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-primary" />}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg">{status.isOwner ? c.adminTitle : sc.title}</h2>
            <p className="flex flex-wrap gap-1 pt-1">{badges.map((b) => <RoleBadge key={b.label} label={b.label} owner={b.owner} />)}</p>
          </div>
          <button onClick={onClose} aria-label="close" className="rounded-full p-1.5 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </header>

        {hasConsole && (
          <Link
            to="/staff"
            onClick={onClose}
            className="mx-4 mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20"
          >
            <ShieldCheck className="h-4 w-4" /> {o.openConsole}
          </Link>
        )}

        {tabs.length > 1 && (
          <div role="tablist" className="mx-4 mt-3 flex gap-1 overflow-x-auto rounded-full border border-border p-1">
            {tabs.map((t) => {
              const Icon = TAB_ICON[t];
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={current === t}
                  onClick={() => setTab(t)}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${current === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {o.tabs[t]}
                </button>
              );
            })}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {current === "overview" && <OwnerSummaryCard />}
          {current === "showcase" && <ShowcasePanel canUnpublish={perms.has("content.unpublish")} />}
          {current === "challenges" && <ChallengesPanel />}
          {current === "creators" && <CreatorsPanel />}
          {current === "billing" && <BillingPanel canGrant={perms.has("billing.grant")} canSetCaps={perms.has("billing.caps")} />}
        </div>
      </aside>
    </div>
  );
}

/** Pin the #1 spot, feature, and (admins and the owner only) unpublish. */
function ShowcasePanel({ canUnpublish }: { canUnpublish: boolean }) {
  const { lang } = useI18n();
  const c = communityCopy(lang);
  const o = OPS_COPY[lang] ?? OPS_COPY.en;
  const qc = useQueryClient();
  const listFn = useServerFn(adminListShowcase);
  const pinFn = useServerFn(adminSetPin);
  const featFn = useServerFn(adminSetFeatured);
  const unpubFn = useServerFn(adminUnpublish);
  const list = useQuery({ queryKey: ["admin-showcase"], queryFn: () => listFn(), retry: false });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-showcase"] });
    void qc.invalidateQueries({ queryKey: ["published-games"] });
    void qc.invalidateQueries({ queryKey: ["showcase-pin"] });
    void qc.invalidateQueries({ queryKey: ["featured-ids"] });
  };
  const onError = (e: Error) => toast.error(e.message === "migration" ? c.needsMigration : e.message in o.errors ? o.errors[e.message as keyof typeof o.errors] : c.failed);
  const done = { onSuccess: () => { toast.success(c.done); refresh(); }, onError };
  const pin = useMutation({ mutationFn: (projectId: string | null) => pinFn({ data: { projectId } }), ...done });
  const feature = useMutation({ mutationFn: (v: { id: string; featured: boolean }) => featFn({ data: v }), ...done });
  const unpublish = useMutation({ mutationFn: (id: string) => unpubFn({ data: { id } }), ...done });
  const busy = pin.isPending || feature.isPending || unpublish.isPending;

  if (list.isPending) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  if (list.isError) return <p className="py-10 text-center text-sm text-muted-foreground">{c.failed}</p>;
  return (
    <>
      {!list.data.migrated && (
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-700 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0" /> {c.needsMigration}
        </p>
      )}
      {!list.data.items.length ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{c.empty}</p>
      ) : (
        <ul className="space-y-2">
          {list.data.items.map((it) => {
            const pinned = list.data.pin === it.id;
            return (
              <li key={it.id} className={`rounded-2xl border p-3 ${pinned ? "border-amber-400/70 bg-amber-400/10 shadow-[0_0_18px_rgba(250,204,21,.25)]" : "border-border bg-card/60"}`}>
                <div className="flex items-center gap-2">
                  {pinned && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-amber-950">#1</span>}
                  {it.featured && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                  <a href={it.publish_slug ? `/p/${it.publish_slug}` : undefined} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-semibold hover:underline">
                    {it.name}
                  </a>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{it.creator_name}</p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <button
                    disabled={busy}
                    onClick={() => pin.mutate(pinned ? null : it.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${pinned ? "border border-amber-400/60 text-amber-700 dark:text-amber-200" : "bg-amber-400 text-amber-950"}`}
                  >
                    {pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    {pinned ? c.unpin : c.pin}
                  </button>
                  <button
                    disabled={busy || !list.data.migrated}
                    onClick={() => feature.mutate({ id: it.id, featured: !it.featured })}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/50 px-3 py-1 text-primary disabled:opacity-40"
                  >
                    {it.featured ? c.unfeature : c.feature}
                  </button>
                  {canUnpublish && (
                    <button
                      disabled={busy}
                      onClick={async () => {
                        if (await cravioConfirm(c.confirmUnpublish(it.name))) unpublish.mutate(it.id);
                      }}
                      className="ms-auto inline-flex items-center gap-1 rounded-full border border-destructive/50 px-3 py-1 text-destructive"
                    >
                      <EyeOff className="h-3.5 w-3.5" /> {c.unpublish}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
