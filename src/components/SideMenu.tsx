import { openInvite } from "@/components/referral/InviteHost";
import { openCreateWindow } from "@/components/CommandPalette";
import { useEscape } from "@/hooks/useEscape";
import { UpgradeBadge } from "@/components/UpgradeBadge";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BarChart3,
  ChevronsUpDown,
  Gamepad2,
  Gift,
  LayoutGrid,
  LifeBuoy,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Settings,
  Store,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import cravioLogo from "@/assets/cravio-logo.png";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY, LEGAL_PATHS } from "@/lib/legal";
import { listMyProjects } from "@/lib/projects.functions";
import { SIDE_MENU_COPY, sideMenuLayout, type SideExtra, type SideTab } from "@/lib/side-menu";

export interface SideMenuCopy {
  newCreation: string;
  home: string;
  myCreations: string;
  arcade: string;
  advisory: string;
  recents: string;
  noRecents: string;
  profile: string;
  settings: string;
  logout: string;
  signIn: string;
  free: string;
  pro: string;
  close: string;
  accountMenu: string;
  guest: string;
}

interface SideMenuProps {
  open: boolean;
  dir: "rtl" | "ltr";
  copy: SideMenuCopy;
  user: { name: string; avatarUrl?: string | undefined } | null | undefined;
  /** Still finding out who is signed in: a neutral row instead of "guest". */
  pending?: boolean;
  isPro: boolean;
  onClose: () => void;
  onProfile: () => void;
  onSettings: () => void;
  onSignOut: () => void;
}

// The bottom bar's tabs, minus Home: "New creation" already opens "/".
const TABS: Record<SideTab, { to: "/projects" | "/arcade" | "/advisory"; icon: LucideIcon; label: keyof SideMenuCopy }> = {
  projects: { to: "/projects", icon: LayoutGrid, label: "myCreations" },
  advisory: { to: "/advisory", icon: MessageCircle, label: "advisory" },
  arcade: { to: "/arcade", icon: Gamepad2, label: "arcade" },
};
const EXTRA_ICON: Record<SideExtra, LucideIcon> = { marketplace: Store, stats: BarChart3, settings: Settings, support: LifeBuoy };

const ROW =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm text-white/75 transition hover:bg-white/[0.06] hover:text-white";

/** The ⚡ side menu: a calm list in the spirit of Claude's sidebar, in Cravio's dark glass. */
export function SideMenu({
  open,
  dir,
  copy,
  user,
  pending = false,
  isPro,
  onClose,
  onProfile,
  onSettings,
  onSignOut,
}: SideMenuProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang } = useI18n();
  const more = SIDE_MENU_COPY[lang] ?? SIDE_MENU_COPY.en;
  const layout = sideMenuLayout(pathname, !!user);
  const [accountOpen, setAccountOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const listFn = useServerFn(listMyProjects);
  // Shares the creations list cache; only fetched while the menu is open.
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: () => listFn(),
    enabled: open && !!user,
  });
  const recents = (projects.data ?? []).slice(0, 8);

  useEffect(() => {
    if (!open) setAccountOpen(false);
    else panelRef.current?.focus();
  }, [open]);

  useEscape(open, onClose);
  if (!open) return null;

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
  const initial = user?.name.trim().charAt(0).toUpperCase() || "C";

  // Rendered at the top of the page, above the bottom navigation and the header's layer.
  return createPortal(
    <div dir={dir} className="fixed inset-0 z-[60] flex" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex h-full w-[86vw] max-w-[18rem] flex-col border-e border-white/[0.08] bg-[#0b0716]/95 shadow-[0_0_60px_-20px_rgba(139,92,246,0.5)] outline-none backdrop-blur-2xl animate-in slide-in-from-start duration-300"
      >
        {/* Logo + close */}
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <Link to="/" onClick={onClose} className="flex items-center gap-2">
            <img src={cravioLogo} alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
            <span className="font-display text-lg font-bold text-white">Cravio</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="grid h-8 w-8 place-items-center rounded-lg text-white/50 transition hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <nav className="space-y-0.5 px-2 pt-2">
          {user ? (
            // Opens the templates window right here (on the Games group).
            <button
              type="button"
              onClick={() => {
                onClose();
                openCreateWindow();
              }}
              className={`${ROW} w-full text-start font-medium text-white`}
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_14px_-2px_var(--primary)]">
                <Plus className="h-4 w-4" />
              </span>
              {copy.newCreation}
            </button>
          ) : (
            <Link to="/" onClick={onClose} className={`${ROW} font-medium text-white`}>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_14px_-2px_var(--primary)]">
                <Plus className="h-4 w-4" />
              </span>
              {copy.newCreation}
            </Link>
          )}
          {/* On a phone the bottom bar already shows these; the menu repeats them only from md up. */}
          <div className={layout.tabsShow === "desktop" ? "hidden space-y-0.5 md:block" : "space-y-0.5"}>
            {layout.tabs.map((id) => {
              const { to, icon: Icon, label } = TABS[id];
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`${ROW} ${active ? "bg-white/[0.08] text-white" : ""}`}
                >
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-primary" : "text-white/55"}`} />
                  {copy[label]}
                </Link>
              );
            })}
          </div>
          {/* What the bottom bar doesn't have. */}
          <div className="mx-3 my-2 h-px bg-white/[0.06]" />
          {layout.extras.map((id) => {
            const Icon = EXTRA_ICON[id];
            const label = id === "settings" ? copy.settings : more[id];
            const inner = (
              <>
                <Icon className="h-[18px] w-[18px] shrink-0 text-white/55" />
                {label}
              </>
            );
            if (id === "settings")
              return (
                <button key={id} type="button" onClick={onSettings} className={ROW}>
                  {inner}
                </button>
              );
            const to = id === "marketplace" ? "/marketplace" : id === "stats" ? "/stats" : LEGAL_PATHS.support;
            const active = isActive(to);
            return (
              <Link key={id} to={to} onClick={onClose} aria-current={active ? "page" : undefined} className={`${ROW} ${active ? "bg-white/[0.08] text-white" : ""}`}>
                {inner}
              </Link>
            );
          })}
        </nav>

        {/* Recent creations */}
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-2">
          {user && (
            <>
              <h2 className="px-3 pb-1 text-xs font-medium text-white/40">{copy.recents}</h2>
              {projects.isPending ? (
                <div className="space-y-1.5 px-3 py-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-4 animate-pulse rounded bg-white/[0.06]"
                      style={{ width: `${70 - i * 15}%` }}
                    />
                  ))}
                </div>
              ) : recents.length === 0 ? (
                <p className="px-3 py-1 text-xs text-white/35">{copy.noRecents}</p>
              ) : (
                <ul className="space-y-0.5">
                  {recents.map((p) => {
                    const active = pathname === `/build/${p.id}`;
                    return (
                      <li key={p.id}>
                        <Link
                          to="/build/$projectId"
                          params={{ projectId: p.id }}
                          onClick={onClose}
                          className={`block truncate rounded-xl px-3 py-1.5 text-sm transition ${
                            active
                              ? "bg-white/[0.08] text-white"
                              : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                          }`}
                        >
                          {p.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>

        {/* Account: one quiet row (plan + a small upgrade pill); invite, profile and sign-out in its menu. */}
        <div className="relative border-t border-white/[0.06] p-2">
          {user ? (
            <>
              {accountOpen && (
                <div className="absolute inset-x-2 bottom-full mb-2 rounded-2xl border border-white/10 bg-[#140d24]/95 p-1.5 shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-1 duration-150">
                  <MenuItem icon={UserRound} label={copy.profile} onClick={onProfile} />
                  <MenuItem
                    icon={Gift}
                    label={more.invite}
                    onClick={() => {
                      onClose();
                      openInvite();
                    }}
                  />
                  <div className="my-1 h-px bg-white/[0.06]" />
                  <MenuItem icon={LogOut} label={copy.logout} onClick={onSignOut} danger />
                </div>
              )}
              <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-label={copy.accountMenu}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-start transition hover:bg-white/[0.06]"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="home-send grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-primary-foreground">
                    {initial}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{user.name}</span>
                  <span className={`block text-xs ${isPro ? "text-amber-700 dark:text-amber-300" : "text-white/45"}`}>
                    {isPro ? copy.pro : copy.free}
                  </span>
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-white/40" />
              </button>
              {!isPro && <UpgradeBadge isPro={isPro} onOpen={onClose} className="!px-2.5 !py-1 !text-[11px]" />}
              </div>
            </>
          ) : pending ? (
            <div aria-hidden className="flex h-12 animate-pulse items-center gap-3 px-2">
              <span className="h-8 w-8 rounded-full bg-white/10" />
              <span className="h-3 w-28 rounded-full bg-white/10" />
            </div>
          ) : (
            <div className="space-y-2 p-1">
              <p className="px-2 text-xs text-white/40">{copy.guest}</p>
              <Link
                to="/auth"
                onClick={onClose}
                className="home-send flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <LogIn className="h-4 w-4" />
                {copy.signIn}
              </Link>
            </div>
          )}
          <LegalLinks onClose={onClose} />
        </div>
      </div>
    </div>,
    document.body,
  );
}

function LegalLinks({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const c = LEGAL_COPY[lang];
  const links = [
    [LEGAL_PATHS.terms, c.terms],
    [LEGAL_PATHS.privacy, c.privacy],
  ] as const;
  return (
    <nav aria-label={c.support} className="flex flex-wrap gap-x-3 gap-y-1 px-3 pt-1.5 text-[11px] text-white/40">
      {links.map(([to, label]) => (
        <Link key={to} to={to} onClick={onClose} className="hover:text-white/80 hover:underline">
          {label}
        </Link>
      ))}
    </nav>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm transition ${
        danger
          ? "text-red-300 hover:bg-red-500/10"
          : "text-white/80 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
