import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Zap,
  Globe,
  Settings,
  UserRound,
  LogOut,
  LogIn,
  Crown,
  ChevronDown,
  Check,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMyCredits } from "@/lib/credits.functions";
import cravioLogo from "@/assets/cravio-logo.png";
import { useI18n, LANGS } from "@/lib/i18n";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { SettingsDialog } from "@/components/SettingsModal";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { SideMenu } from "@/components/SideMenu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface AppHeaderProps {
  className?: string;
}

const HEADER_COPY = {
  he: {
    newCreation: "יצירה חדשה",
    home: "בית",
    recents: "אחרונים",
    noRecents: "עוד אין יצירות. הן יופיעו כאן.",
    accountMenu: "פתיחת תפריט החשבון",
    guest: "מחובר כאורח",
    whatsNew: "מה חדש בקרביו ⚡",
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
    changelogTitle: "מה חדש בקרביו",
    changelogSub: "העדכונים, התכונות והשיפורים האחרונים בפלטפורמה",
    updates: [
      {
        tag: "חדש",
        title: "סרגל ניווט תחתון גולש",
        desc: "אינדיקטור סגול-ציאן חלק בסגנון אפליקציות מובילות, מעבר מהיר בין בית, יצירות, ייעוץ וארקייד.",
        date: "דצמבר 2026",
      },
      {
        tag: "עיצוב",
        title: "סרגל עליון אחוד ותפריט צד",
        desc: "תפריט משתמש אלגנטי, בחירת שפות מיידית, ותפריט צד מהיר בלחיצה על סמל הברק.",
        date: "דצמבר 2026",
      },
      {
        tag: "משחקים",
        title: "Cravio Arcade ופרופילי יוצרים",
        desc: "45 משחקים, לוחות תוצאות שבועיים, מעקב אחרי יוצרים מובילים והתראות בזמן אמת.",
        date: "דצמבר 2026",
      },
      {
        tag: "מנוע AI",
        title: "ייעוץ והמרת סקיצות",
        desc: "ייעוץ אישי חכם ללא ניצול קרדיטים, תמיכה בקבצים, קול, ותכנון פרויקטים מתקדם.",
        date: "דצמבר 2026",
      },
    ],
  },
  en: {
    newCreation: "New creation",
    home: "Home",
    recents: "Recents",
    noRecents: "No creations yet. They will show up here.",
    accountMenu: "Open account menu",
    guest: "Browsing as a guest",
    whatsNew: "What's new in Cravio ⚡",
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
    changelogTitle: "What's New in Cravio",
    changelogSub: "Latest updates, features and improvements across the platform",
    updates: [
      {
        tag: "New",
        title: "Fluid Gliding Bottom Nav",
        desc: "Smooth purple-cyan spring indicator, rapid switching between Home, Creations, Advisory and Arcade.",
        date: "Dec 2026",
      },
      {
        tag: "UI",
        title: "Unified Top Bar & Sidebar Drawer",
        desc: "Polished user profile dropdown, instant 5-language selector, and lightning bolt sidebar menu.",
        date: "Dec 2026",
      },
      {
        tag: "Arcade",
        title: "Cravio Arcade & Creator Profiles",
        desc: "45 games, weekly Top 5 leaderboard, follow creators, and real-time release alerts.",
        date: "Dec 2026",
      },
      {
        tag: "AI Engine",
        title: "Advisory & Sketch to App",
        desc: "Free consultative AI advisor, file attachments, voice input, and step-by-step roadmap builder.",
        date: "Dec 2026",
      },
    ],
  },
  ar: {
    newCreation: "إبداع جديد",
    home: "الرئيسية",
    recents: "الأخيرة",
    noRecents: "لا توجد إبداعات بعد. ستظهر هنا.",
    accountMenu: "فتح قائمة الحساب",
    guest: "تتصفح كضيف",
    whatsNew: "ما الجديد في Cravio ⚡",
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
    changelogTitle: "ما الجديد في Cravio",
    changelogSub: "أحدث التحديثات والميزات والتحسينات في المنصة",
    updates: [
      {
        tag: "جديد",
        title: "شريط تنقل سفلي انسيابي",
        desc: "مؤشر نيون أرجواني سلس للتنقل السريع بين الرئيسية، الإبداعات، الاستشارة، والأركيد.",
        date: "ديسمبر 2026",
      },
      {
        tag: "واجهة",
        title: "شريط علوي موحد وقائمة جانبية",
        desc: "قائمة مستخدم أنيقة، اختيار فوري للغات، وقائمة جانبية عند الضغط على رمز البرق.",
        date: "ديسمبر 2026",
      },
      {
        tag: "ألعاب",
        title: "أركيد Cravio وملفات المبدعين",
        desc: "45 لعبة، تصنيفات أسبوعية، متابعة المبدعين وإشعارات فورية.",
        date: "ديسمبر 2026",
      },
      {
        tag: "ذكاء اصطناعي",
        title: "مستشار ذكي بدون رصيد",
        desc: "استشارة مجانية بالملفات والصوت وتخطيط متقدم للمشاريع.",
        date: "ديسمبر 2026",
      },
    ],
  },
  ru: {
    newCreation: "Новое творение",
    home: "Главная",
    recents: "Недавние",
    noRecents: "Пока нет творений. Они появятся здесь.",
    accountMenu: "Открыть меню аккаунта",
    guest: "Вы гость",
    whatsNew: "Что нового в Cravio ⚡",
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
    changelogTitle: "Что нового в Cravio",
    changelogSub: "Последние обновления, функции и улучшения платформы",
    updates: [
      {
        tag: "Новое",
        title: "Плавная нижняя навигация",
        desc: "Неоновый скользящий индикатор для быстрого переключения между экранами.",
        date: "Декабрь 2026",
      },
      {
        tag: "Интерфейс",
        title: "Единая верхняя панель и меню",
        desc: "Выпадающее меню пользователя, выбор 5 языков и боковая панель по кнопке молнии.",
        date: "Декабрь 2026",
      },
      {
        tag: "Аркада",
        title: "Cravio Arcade и авторы",
        desc: "45 игр, топ недели, подписки на авторов и уведомления о релизах.",
        date: "Декабрь 2026",
      },
      {
        tag: "ИИ",
        title: "Бесплатный советник",
        desc: "Консультации без списания кредитов, поддержка файлов и голоса.",
        date: "Декабрь 2026",
      },
    ],
  },
  es: {
    newCreation: "Nueva creación",
    home: "Inicio",
    recents: "Recientes",
    noRecents: "Aún no hay creaciones. Aparecerán aquí.",
    accountMenu: "Abrir menú de cuenta",
    guest: "Navegando como invitado",
    whatsNew: "Novedades de Cravio ⚡",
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
    changelogTitle: "Novedades de Cravio",
    changelogSub: "Últimas actualizaciones, funciones y mejoras de la plataforma",
    updates: [
      {
        tag: "Nuevo",
        title: "Navegación inferior fluida",
        desc: "Indicador de resorte neón para alternar rápido entre Inicio, Creaciones, Asesor y Arcade.",
        date: "Diciembre 2026",
      },
      {
        tag: "Diseño",
        title: "Barra superior unificada y cajón lateral",
        desc: "Menú desplegable de usuario, selector de idiomas y panel lateral al pulsar el rayo.",
        date: "Diciembre 2026",
      },
      {
        tag: "Arcade",
        title: "Cravio Arcade y creadores",
        desc: "45 juegos, tabla semanal, seguimiento de creadores y alertas en tiempo real.",
        date: "Diciembre 2026",
      },
      {
        tag: "IA",
        title: "Asesor gratuito",
        desc: "Asesoría sin coste de créditos, soporte para archivos, voz y planificación.",
        date: "Diciembre 2026",
      },
    ],
  },
};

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
    email: authUser.email,
    name: profile?.display_name || fullName || authUser.email?.split("@")[0] || "יוצר",
    avatarUrl: typeof metadata.avatar_url === "string" ? metadata.avatar_url : undefined,
  };
}

export function AppHeader({ className = "" }: AppHeaderProps) {
  const { lang, setLang, dir } = useI18n();
  const navigate = useNavigate();
  const copy = HEADER_COPY[lang] || HEADER_COPY.he;

  const [openDropdown, setOpenDropdown] = useState<"user" | "lang" | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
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

  const { data: user } = useQuery({
    queryKey: ["app-header-user"],
    queryFn: fetchAppHeaderUser,
    staleTime: 30_000,
  });

  const creditsFn = useServerFn(getMyCredits);
  const credits = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn(), enabled: !!user, staleTime: 10_000 });
  const isPro = credits.data?.isPro === true;

  async function handleSignOut() {
    setOpenDropdown(null);
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <>
      <header
        ref={headerRef}
        dir={dir}
        className={`relative z-40 w-full px-4 pt-5 sm:px-6 ${className}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          {/* Same markup and classes as the home page TopBar (CravioHome.tsx), so every page looks identical */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              title={copy.menu}
              aria-label={copy.menu}
              className="group flex shrink-0 items-center gap-2"
            >
              <img src={cravioLogo} alt="Cravio" className="home-logo-glow h-10 w-10 rounded-xl transition group-hover:rotate-6 group-hover:scale-105" />
              <span className="hidden font-display text-lg font-bold sm:inline" dir="ltr">Cravio<sup className="ms-0.5 text-[10px] font-medium text-primary">™</sup></span>
            </button>
            <span className="hidden h-6 w-px bg-border sm:block" />

            {user ? (
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === "user" ? null : "user"))}
                  aria-expanded={openDropdown === "user"}
                  className="home-glass flex min-w-0 items-center gap-2 rounded-full py-1 pe-3 ps-1 text-sm transition hover:border-primary/50"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/60" />
                  ) : (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground ring-2 ring-primary/40">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-24 truncate font-medium sm:max-w-40">{user.name}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition ${openDropdown === "user" ? "rotate-180" : ""}`} />
                </button>
                {openDropdown === "user" && (
                  <div className="home-dropdown absolute start-0 top-full z-50 mt-3 w-56 p-2">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">
                        <Crown className="h-3 w-3" />
                        {isPro ? copy.pro : copy.free}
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
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setChangelogOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Zap className="h-4 w-4" />
                      {copy.whatsNew}
                    </button>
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

          <div className="flex shrink-0 items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === "lang" ? null : "lang"))}
                aria-expanded={openDropdown === "lang"}
                aria-label={copy.language}
                className="home-glass flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
              >
                <Globe className="h-4 w-4" />
                <span className="hidden font-medium sm:inline">{lang.toUpperCase()}</span>
              </button>
              {openDropdown === "lang" && (
                <div className="home-dropdown absolute end-0 top-full z-50 mt-3 w-44 p-2">
                  {LANGS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLang(item.code);
                        setOpenDropdown(null);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <span dir={item.dir}>{item.label}</span>
                      {lang === item.code && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <CreatorNotifications />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={copy.settings}
              title={copy.settings}
              className="home-glass grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:border-primary/50 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Settings className="h-[18px] w-[18px] transition duration-500 hover:rotate-90" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar Drawer */}
      <SideMenu
        open={drawerOpen}
        dir={dir}
        copy={copy}
        user={user}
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
        onWhatsNew={() => {
          setDrawerOpen(false);
          setChangelogOpen(true);
        }}
        onSignOut={() => {
          setDrawerOpen(false);
          void handleSignOut();
        }}
      />

      {/* "What's New in Cravio" Modal */}
      <Dialog open={changelogOpen} onOpenChange={setChangelogOpen}>
        <DialogContent
          dir={dir}
          className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#100a20]/95 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.25)] backdrop-blur-2xl text-white"
        >
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-400/30 to-purple-600/30 border border-yellow-400/40 text-yellow-300">
                <Zap className="h-6 w-6 fill-yellow-400 text-yellow-400" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold tracking-tight text-white">
                  {copy.changelogTitle}
                </DialogTitle>
                <DialogDescription className="text-xs text-white/70">
                  {copy.changelogSub}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 flex flex-col gap-3">
            {copy.updates.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-primary/40 hover:bg-white/[0.08]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary/25 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300 border border-primary/30">
                    {item.tag}
                  </span>
                  <span className="text-[11px] text-white/50">{item.date}</span>
                </div>
                <h4 className="mt-2 text-sm font-bold text-white">{item.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-white/75">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setChangelogOpen(false)}
              className="rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
            >
              {copy.close}
            </button>
          </div>
        </DialogContent>
      </Dialog>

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
