import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
  X,
  Sparkles,
  Gamepad2,
  LayoutGrid,
  MessageCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, LANGS } from "@/lib/i18n";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { SettingsDialog } from "@/components/SettingsModal";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface AppHeaderProps {
  onStartCreating?: () => void;
  className?: string;
}

const HEADER_COPY = {
  he: {
    whatsNew: "מה חדש בקרביו ⚡",
    startCreating: "התחילו ליצור עם AI",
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
    whatsNew: "What's new in Cravio ⚡",
    startCreating: "Start creating with AI",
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
    whatsNew: "ما الجديد في Cravio ⚡",
    startCreating: "ابدأ الإنشاء بالذكاء الاصطناعي",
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
    whatsNew: "Что нового в Cravio ⚡",
    startCreating: "Создать с помощью ИИ",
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
    whatsNew: "Novedades de Cravio ⚡",
    startCreating: "Empezar a crear con IA",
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

export function AppHeader({ onStartCreating, className = "" }: AppHeaderProps) {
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
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const authUser = data.user;
      if (!authUser) return null;

      const { data: profile } = await supabase
        .from("creator_profiles")
        .select("display_name, avatar_url")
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
        avatarUrl:
          profile?.avatar_url ||
          (typeof metadata.avatar_url === "string" ? metadata.avatar_url : undefined),
      };
    },
    staleTime: 30_000,
  });

  async function handleSignOut() {
    setOpenDropdown(null);
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  function handleStartClick() {
    setDrawerOpen(false);
    if (onStartCreating) {
      onStartCreating();
    } else {
      navigate({ to: "/" });
    }
  }

  return (
    <>
      <header
        ref={headerRef}
        dir={dir}
        className={`relative z-30 w-full px-4 pt-4 sm:px-6 ${className}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          {/* Logo & Lightning Bolt */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              title={copy.menu}
              aria-label={copy.menu}
              className="group relative flex h-10 w-10 items-center justify-center rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/30 to-accent/20 shadow-[0_0_24px_-4px_var(--primary)] backdrop-blur-xl transition hover:scale-105 hover:border-primary active:scale-95"
            >
              <Zap className="h-5 w-5 fill-primary text-primary transition duration-300 group-hover:rotate-12 group-hover:drop-shadow-[0_0_8px_rgba(168,85,247,0.9)]" />
              <span className="absolute -inset-0.5 rounded-2xl bg-primary/20 blur opacity-0 transition group-hover:opacity-100" />
            </button>

            <Link to="/" className="group flex items-center gap-1.5 focus:outline-none">
              <span className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent transition group-hover:opacity-90">
                Cravio
              </span>
            </Link>
          </div>

          {/* Profile Pill, Globe, Notifications, Settings */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === "user" ? null : "user"))}
                  aria-expanded={openDropdown === "user"}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-[#120d1f]/85 py-1 pe-3 ps-1 shadow-[0_4px_20px_rgba(0,0,0,0.3)] backdrop-blur-xl transition hover:border-primary/50 hover:bg-primary/10 active:scale-95"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-7 w-7 rounded-full object-cover ring-2 ring-primary/40"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-purple-500 to-fuchsia-500 text-xs font-bold text-white shadow-sm ring-2 ring-primary/40">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[90px] truncate text-xs font-semibold text-white sm:max-w-[130px]">
                    {user.name}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-white/50 transition-transform duration-200 ${
                      openDropdown === "user" ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>

                {openDropdown === "user" && (
                  <div className="absolute start-0 top-full mt-2 w-60 rounded-2xl border border-white/15 bg-[#120d22]/95 p-2 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_20px_rgba(168,85,247,0.15)] backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                      {user.email && (
                        <p className="truncate text-xs text-muted-foreground mt-0.5">{user.email}</p>
                      )}
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-medium text-purple-300 border border-primary/30">
                        <Crown className="h-3 w-3 text-yellow-400" />
                        <span>{copy.free}</span>
                      </div>
                    </div>

                    <div className="my-1.5 h-px bg-white/10" />

                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setProfileOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
                    >
                      <UserRound className="h-4 w-4 text-purple-400" />
                      <span>{copy.profile}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setSettingsOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
                    >
                      <Settings className="h-4 w-4 text-purple-400" />
                      <span>{copy.settings}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        setChangelogOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
                    >
                      <Zap className="h-4 w-4 text-yellow-400" />
                      <span>{copy.whatsNew}</span>
                    </button>

                    <div className="my-1.5 h-px bg-white/10" />

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{copy.logout}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ to: "/auth" })}
                className="flex items-center gap-2 rounded-full border border-primary/40 bg-gradient-to-r from-primary/20 to-purple-600/30 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-xl transition hover:border-primary hover:bg-primary/30 active:scale-95"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{copy.signIn}</span>
              </button>
            )}

            {/* Language Selector (Globe Dropdown) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === "lang" ? null : "lang"))}
                aria-expanded={openDropdown === "lang"}
                aria-label={copy.language}
                className="flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-[#120d1f]/80 px-2.5 text-xs text-white/70 shadow-sm backdrop-blur-xl transition hover:border-primary/50 hover:bg-white/10 hover:text-white active:scale-95"
              >
                <Globe className="h-4 w-4 text-purple-300" />
                <span className="hidden font-medium sm:inline">{lang.toUpperCase()}</span>
              </button>

              {openDropdown === "lang" && (
                <div className="absolute end-0 top-full mt-2 w-44 rounded-2xl border border-white/15 bg-[#120d22]/95 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_20px_rgba(168,85,247,0.15)] backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                  {LANGS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLang(item.code);
                        setOpenDropdown(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                        lang === item.code
                          ? "bg-primary/20 text-white font-semibold"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{item.flag}</span>
                        <span>{item.label}</span>
                      </span>
                      {lang === item.code && <Check className="h-3.5 w-3.5 text-primary" />}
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
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#120d1f]/80 text-white/70 shadow-sm backdrop-blur-xl transition hover:border-primary/50 hover:bg-white/10 hover:text-white active:scale-95"
            >
              <Settings className="h-4 w-4 transition duration-500 hover:rotate-90" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar Drawer */}
      {drawerOpen && (
        <div dir={dir} className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
            onClick={() => setDrawerOpen(false)}
          />

          <div className="relative flex w-full max-w-xs flex-col border-s border-white/15 bg-[#0e091a]/95 p-5 shadow-2xl backdrop-blur-2xl animate-in slide-in-from-start duration-300">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/25 border border-primary/40 text-primary">
                  <Zap className="h-5 w-5 fill-primary text-primary" />
                </div>
                <span className="font-display text-lg font-bold text-white">Cravio</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-1.5 flex-1 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setChangelogOpen(true);
                }}
                className="group flex items-center justify-between rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-yellow-500/10 via-purple-500/10 to-transparent p-3 text-start transition hover:border-yellow-400/60 hover:bg-yellow-500/15"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-400/20 text-yellow-300">
                    <Zap className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-yellow-200">{copy.whatsNew}</p>
                    <p className="text-[11px] text-white/60">עדכוני גרסה וחידושים</p>
                  </div>
                </div>
                <Sparkles className="h-4 w-4 text-yellow-400 transition group-hover:scale-110" />
              </button>

              <button
                type="button"
                onClick={handleStartClick}
                className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
                  <Sparkles className="h-5 w-5" />
                </div>
                <span>{copy.startCreating}</span>
              </button>

              <Link
                to="/projects"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <span>{copy.myCreations}</span>
              </Link>

              <Link
                to="/arcade"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/20 text-pink-300">
                  <Gamepad2 className="h-5 w-5" />
                </div>
                <span>{copy.arcade}</span>
              </Link>

              <Link
                to="/advisory"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <span>{copy.advisory}</span>
              </Link>

              <div className="my-2 h-px bg-white/10" />

              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setProfileOpen(true);
                  }}
                  className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <span>{copy.profile}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setSettingsOpen(true);
                }}
                className="flex items-center gap-3 rounded-2xl p-3 text-start text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/80">
                  <Settings className="h-5 w-5" />
                </div>
                <span>{copy.settings}</span>
              </button>
            </div>

            <div className="pt-4 border-t border-white/10 text-center text-xs text-white/40">
              Cravio · 2026
            </div>
          </div>
        </div>
      )}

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
