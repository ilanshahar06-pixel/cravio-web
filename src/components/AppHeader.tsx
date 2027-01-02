import { useSeason } from "@/hooks/useSeason";
import { WinterHat } from "@/components/seasonal/Decor";
import { UpgradeBadge } from "@/components/UpgradeBadge";
import { CommandPaletteButton } from "@/components/CommandPalette";
import { MysteryBoxModal } from "@/components/MysteryBoxModal";
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authCopy } from "@/lib/auth/copy";
import { loadSaved, otherAccounts, type SavedAccount } from "@/lib/auth/saved-accounts";
import { signOutNow, switchAccount } from "@/lib/auth/session";
import { useServerFn } from "@tanstack/react-start";
import {
  UserPlus,
  Settings,
  UserRound,
  LogOut,
  LogIn,
  Crown,
  ChevronDown,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { displayableEmail } from "@/lib/staff/staff-accounts";
import { avatarFromMetadata } from "@/lib/prefs-core";
import { getMyCredits } from "@/lib/credits.functions";
import cravioLogo from "@/assets/cravio-logo.png";
import { useI18n } from "@/lib/i18n";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { SettingsDialog } from "@/components/SettingsModal";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { SideMenu } from "@/components/SideMenu";
import { localized } from "@/lib/langs";
import { withCore } from "@/lib/i18n-core";
import { accountPending } from "@/components/AuthSkeleton";

interface AppHeaderProps {
  className?: string;
}

export const HEADER_COPY = withCore(localized({
  he: {
    newCreation: "יצירה חדשה",
    home: "בית",
    recents: "אחרונים",
    noRecents: "עוד אין יצירות. הן יופיעו כאן.",
    accountMenu: "פתיחת תפריט החשבון",
    guest: "מחובר כאורח",
    myCreations: "היצירות שלי",
    arcade: "Cravio Arcade",
    advisory: "ייעוץ ושיחה",
    profile: "פרופיל יוצר",
    settings: "הגדרות",
    logout: "התנתקות",
    signIn: "התחברות",
    free: "חבילה חינמית",
    pro: "Cravio Pro 👑",
    language: "שפה",
    menu: "תפריט",
    close: "סגור",
  },
  en: {
    newCreation: "New creation",
    home: "Home",
    recents: "Recents",
    noRecents: "No creations yet. They will show up here.",
    accountMenu: "Open account menu",
    guest: "Browsing as a guest",
    myCreations: "My Creations",
    arcade: "Cravio Arcade",
    advisory: "AI Advisory",
    profile: "Creator Profile",
    settings: "Settings",
    logout: "Sign Out",
    signIn: "Sign In",
    free: "Free Plan",
    pro: "Cravio Pro 👑",
    language: "Language",
    menu: "Menu",
    close: "Close",
  },
  ar: {
    newCreation: "إبداع جديد",
    home: "الرئيسية",
    recents: "الأخيرة",
    noRecents: "لا توجد إبداعات بعد. ستظهر هنا.",
    accountMenu: "فتح قائمة الحساب",
    guest: "تتصفح كضيف",
    myCreations: "إبداعاتي",
    arcade: "Cravio Arcade",
    advisory: "استشارة ودردشة",
    profile: "الملف الشخصي للمنشئ",
    settings: "الإعدادات",
    logout: "تسجيل الخروج",
    signIn: "تسجيل الدخول",
    free: "الخطة المجانية",
    pro: "Cravio Pro 👑",
    language: "اللغة",
    menu: "القائمة",
    close: "إغلاق",
  },
  ru: {
    newCreation: "Новое творение",
    home: "Главная",
    recents: "Недавние",
    noRecents: "Пока нет творений. Они появятся здесь.",
    accountMenu: "Открыть меню аккаунта",
    guest: "Вы гость",
    myCreations: "Мои творения",
    arcade: "Cravio Arcade",
    advisory: "ИИ Советник",
    profile: "Профиль создателя",
    settings: "Настройки",
    logout: "Выйти",
    signIn: "Войти",
    free: "Бесплатный план",
    pro: "Cravio Pro 👑",
    language: "Язык",
    menu: "Меню",
    close: "Закрыть",
  },
  es: {
    newCreation: "Nueva creación",
    home: "Inicio",
    recents: "Recientes",
    noRecents: "Aún no hay creaciones. Aparecerán aquí.",
    accountMenu: "Abrir menú de cuenta",
    guest: "Navegando como invitado",
    myCreations: "Mis creaciones",
    arcade: "Cravio Arcade",
    advisory: "Asesor IA",
    profile: "Perfil de creador",
    settings: "Ajustes",
    logout: "Cerrar sesión",
    signIn: "Iniciar sesión",
    free: "Plan gratuito",
    pro: "Cravio Pro 👑",
    language: "Idioma",
    menu: "Menú",
    close: "Cerrar",
  },
}), {
  newCreation: "יצירה חדשה", home: "בית", myCreations: "היצירות שלי 🎨", advisory: "ייעוץ",
  settings: "הגדרות", logout: "התנתקות", signIn: "התחברות", free: "מסלול חינמי", language: "שפה",
});

/** The signed-in creator shown in the header (shared query key: "app-header-user"). */
export async function fetchAppHeaderUser() {
  const { data } = await supabase.auth.getUser();
  const authUser = data.user;
  if (!authUser) return null;

  const { data: profile } = await supabase
    .from("creator_profiles")
    .select("display_name")
    .eq("user_id", authUser.id)
    .maybeSingle();

  const metadata = authUser.user_metadata as {
    full_name?: unknown;
    name?: unknown;
    avatar_url?: unknown;
  };
  const fullName =
    typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string"
        ? metadata.name
        : "";

  return {
    id: authUser.id,
    // Staff username accounts sign in with an internal address that is never shown.
    email: displayableEmail(authUser.email),
    name: profile?.display_name || fullName || displayableEmail(authUser.email).split("@")[0] || "יוצר",
    avatarUrl: avatarFromMetadata(metadata),
  };
}

export function AppHeader({ className = "" }: AppHeaderProps) {
  const { lang, dir } = useI18n();
  const navigate = useNavigate();
  const copy = HEADER_COPY[lang] || HEADER_COPY.en;
  const holiday = useSeason();

  const [openDropdown, setOpenDropdown] = useState<"user" | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setDrawerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const account = useQuery({
    queryKey: ["app-header-user"],
    queryFn: fetchAppHeaderUser,
    staleTime: 30_000,
  });
  const user = account.data;
  const pending = accountPending(account);

  const creditsFn = useServerFn(getMyCredits);
  const credits = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => creditsFn(),
    enabled: !!user,
    staleTime: 10_000,
  });
  const isPro = credits.data?.isPro === true;
  // The badge names the plan: "Cravio Creator 👑".
  const planCopy = {
    ...copy,
    pro:
      credits.data && credits.data.plan !== "free"
        ? `Cravio ${credits.data.plan.charAt(0).toUpperCase()}${credits.data.plan.slice(1)} 👑`
        : copy.pro,
  };

  const qc = useQueryClient();
  const ac = authCopy(lang);
  // Other accounts used on this device, for 1-tap switching.
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  useEffect(() => {
    if (openDropdown === "user")
      setSavedAccounts(otherAccounts(loadSaved(window.localStorage), user?.id ?? null));
  }, [openDropdown, user?.id]);

  async function handleSignOut() {
    setOpenDropdown(null);
    // Instant: caches are cleared first, so no name or credits linger on screen.
    await signOutNow(qc);
    navigate({ to: "/" });
  }

  async function handleSwitch(a: SavedAccount) {
    setOpenDropdown(null);
    if (await switchAccount(qc, a.id)) {
      toast.success(ac.switched(a.name || a.email));
      window.location.assign("/projects");
    } else {
      toast(ac.expired);
      window.location.assign("/auth?add=1");
    }
  }

  return (
    <>
      <header
        ref={headerRef}
        dir={dir}
        className={`relative z-40 w-full px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 ${className}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          {/* Same top bar on every page, home included. The lightning-bolt logo opens the
              side menu; settings open from there or from the account menu. */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title={copy.menu}
            aria-label={copy.menu}
            className="group flex shrink-0 items-center gap-2"
          >
            <span className="relative shrink-0">
              <img
                src={cravioLogo}
                alt="Cravio"
                className="home-logo-glow h-10 w-10 rounded-xl transition group-hover:rotate-6 group-hover:scale-105"
              />
              {holiday.winter && <WinterHat />}
            </span>
            <span className="hidden font-display text-lg font-bold sm:inline" dir="ltr">
              Cravio<sup className="ms-0.5 text-[10px] font-medium text-primary">™</sup>
            </span>
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <CommandPaletteButton />
            {/* Guests: one Settings button (language, theme and the other browser settings) in place
                of separate language and theme buttons, so the bar never gets crowded. */}
            {!user && !pending && (
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true);
                }}
                aria-label={copy.settings}
                title={copy.settings}
                className="home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>
            )}
            {user && credits.data && <UpgradeBadge compact isPro={isPro} />}
            <CreatorNotifications />
            {pending ? (
              <span aria-hidden className="home-glass flex h-10 w-28 shrink-0 animate-pulse items-center gap-2 rounded-full ps-1 pe-3">
                <span className="h-8 w-8 shrink-0 rounded-full bg-foreground/10" />
                <span className="h-2.5 flex-1 rounded-full bg-foreground/10" />
              </span>
            ) : user ? (
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === "user" ? null : "user"))}
                  aria-expanded={openDropdown === "user"}
                  className="home-glass flex min-w-0 items-center gap-2 rounded-full py-1 pe-3 ps-1 text-sm transition hover:border-primary/50"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/60"
                    />
                  ) : (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground ring-2 ring-primary/40">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-24 truncate font-medium sm:max-w-40">{user.name}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition ${openDropdown === "user" ? "rotate-180" : ""}`}
                  />
                </button>
                {openDropdown === "user" && (
                  <div className="home-dropdown absolute end-0 top-full z-50 mt-3 w-56 p-2">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">
                        <Crown className="h-3 w-3" />
                        {isPro ? planCopy.pro : copy.free}
                      </p>
                    </div>
                    <div className="my-1 h-px bg-border" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setProfileOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <UserRound className="h-4 w-4" />
                      {copy.profile}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setSettingsOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Settings className="h-4 w-4" />
                      {copy.settings}
                    </button>
                    <div className="my-1 h-px bg-border" />
                    <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-purple-700/70 dark:text-purple-300/70">
                      {ac.accounts}
                    </p>
                    {savedAccounts.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => void handleSwitch(a)}
                        title={ac.switchTo(a.name || a.email)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        {a.avatarUrl ? (
                          <img
                            src={a.avatarUrl}
                            alt=""
                            className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-purple-400/50"
                          />
                        ) : (
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-[11px] font-bold text-white">
                            {(a.name || a.email).charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{a.name || a.email.split("@")[0]}</span>
                          <span dir="ltr" className="block truncate text-[11px] opacity-60">
                            {a.email}
                          </span>
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        window.location.assign("/auth?add=1");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <UserPlus className="h-4 w-4" />
                      {ac.addAccount}
                    </button>
                    <div className="my-1 h-px bg-border" />
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <LogOut className="h-4 w-4" />
                      {copy.logout}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ to: "/auth" })}
                className="home-glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition hover:border-primary/50"
              >
                <LogIn className="h-4 w-4" />
                {copy.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {user && <MysteryBoxModal />}

      {/* Sidebar Drawer */}
      <SideMenu
        open={drawerOpen}
        dir={dir}
        copy={planCopy}
        user={user}
        pending={pending}
        isPro={isPro}
        onClose={() => setDrawerOpen(false)}
        onProfile={() => {
          setDrawerOpen(false);
          setProfileOpen(true);
        }}
        onSettings={() => {
          setDrawerOpen(false);
          setSettingsOpen(true);
        }}
        onSignOut={() => {
          setDrawerOpen(false);
          void handleSignOut();
        }}
      />

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      {profileOpen && user && (
        <CreatorProfileCard
          creatorId={user.id}
          onClose={() => setProfileOpen(false)}
          onPlay={() => {
            setProfileOpen(false);
            navigate({ to: "/arcade" });
          }}
        />
      )}
    </>
  );
}

export default AppHeader;
