import { InviteButton } from "@/components/referral/InviteHost";
import { UpgradeBadge } from "@/components/UpgradeBadge";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronsUpDown,
  Gamepad2,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Settings,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import cravioLogo from "@/assets/cravio-logo.png";
import { useI18n } from "@/lib/i18n";
import { LEGAL_COPY, LEGAL_PATHS } from "@/lib/legal";
import { listMyProjects } from "@/lib/projects.functions";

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
  isPro: boolean;
  onClose: () => void;
  onProfile: () => void;
  onSettings: () => void;
  onSignOut: () => void;
}

const NAV: {
  to: "/" | "/projects" | "/arcade" | "/advisory";
  icon: LucideIcon;
  label: keyof SideMenuCopy;
}[] = [
  { to: "/", icon: Home, label: "home" },
  { to: "/projects", icon: LayoutGrid, label: "myCreations" },
  { to: "/arcade", icon: Gamepad2, label: "arcade" },
  { to: "/advisory", icon: MessageCircle, label: "advisory" },
];

const ROW =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm text-white/75 transition hover:bg-white/[0.06] hover:text-white";

/** The ⚡ side menu: a calm list in the spirit of Claude's sidebar, in Cravio's dark glass. */
export function SideMenu({
  open,
  dir,
  copy,
  user,
  isPro,
  onClose,
  onProfile,
  onSettings,
  onSignOut,
}: SideMenuProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
          <Link to="/" onClick={onClose} className={`${ROW} font-medium text-white`}>
            <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_14px_-2px_var(--primary)]">
              <Plus className="h-4 w-4" />
            </span>
            {copy.newCreation}
          </Link>
          {NAV.map(({ to, icon: Icon, label }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`${ROW} ${active ? "bg-white/[0.08] text-white" : ""}`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${active ? "text-primary" : "text-white/55"}`}
                />
                {copy[label]}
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

        {/* Help and legal: small links, always reachable. */}
        <LegalLinks onClose={onClose} />

        {/* Account */}
        <div className="relative border-t border-white/[0.06] p-2">
          {user && !isPro && (
            <div className="px-1 pb-2">
              <UpgradeBadge isPro={isPro} className="w-full justify-center !py-2.5 !text-sm" onOpen={onClose} />
            </div>
          )}
          {user && (
            <div className="px-1 pb-2">
              <InviteButton className="w-full" onOpen={onClose} />
            </div>
          )}
          {user ? (
            <>
              {accountOpen && (
                <div className="absolute inset-x-2 bottom-full mb-2 rounded-2xl border border-white/10 bg-[#140d24]/95 p-1.5 shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-1 duration-150">
                  <MenuItem icon={UserRound} label={copy.profile} onClick={onProfile} />
                  <MenuItem icon={Settings} label={copy.settings} onClick={onSettings} />
                  <div className="my-1 h-px bg-white/[0.06]" />
                  <MenuItem icon={LogOut} label={copy.logout} onClick={onSignOut} danger />
                </div>
              )}
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-label={copy.accountMenu}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition hover:bg-white/[0.06]"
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
                  <span className={`block text-xs ${isPro ? "text-amber-300" : "text-white/45"}`}>
                    {isPro ? copy.pro : copy.free}
                  </span>
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-white/40" />
              </button>
            </>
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
    [LEGAL_PATHS.support, c.support],
    [LEGAL_PATHS.terms, c.terms],
    [LEGAL_PATHS.privacy, c.privacy],
  ] as const;
  return (
    <nav aria-label={c.support} className="flex flex-wrap gap-x-3 gap-y-1 px-4 pb-2 text-[11px] text-white/45">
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
