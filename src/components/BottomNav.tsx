import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Compass, MessageSquare, Gamepad2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface BottomNavProps {
  onOpenAdvisory?: () => void;
}

export function BottomNav({ onOpenAdvisory }: BottomNavProps) {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const { lang, t } = useI18n();
  const isRTL = lang === "he" || lang === "ar";

  const labels: Record<string, { home: string; projects: string; advisory: string; arcade: string }> = {
    he: { home: "בית", projects: "יצירות", advisory: "ייעוץ", arcade: "ארקייד" },
    en: { home: "Home", projects: "Creations", advisory: "Advisory", arcade: "Arcade" },
    ar: { home: "الرئيسية", projects: "إبداعاتي", advisory: "استشارة", arcade: "أركيد" },
    ru: { home: "Главная", projects: "Проекты", advisory: "Советник", arcade: "Аркада" },
    es: { home: "Inicio", projects: "Creaciones", advisory: "Asesor", arcade: "Arcade" },
  };

  const navLabels = labels[lang] || labels.he;

  const NAV_ITEMS = [
    { id: "home", path: "/", icon: Home, label: navLabels.home },
    { id: "projects", path: "/projects", icon: Compass, label: navLabels.projects },
    { id: "advisory", path: "/advisory", icon: MessageSquare, label: navLabels.advisory, isAction: true },
    { id: "arcade", path: "/arcade", icon: Gamepad2, label: navLabels.arcade },
  ];

  let activeIndex = -1;
  if (pathname === "/") activeIndex = 0;
  else if (pathname.startsWith("/projects")) activeIndex = 1;
  else if (pathname.startsWith("/arcade")) activeIndex = 3;

  const shift = (isRTL ? -1 : 1) * Math.max(activeIndex, 0) * 100;

  const triggerHaptic = () => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(12); } catch { /* ignore */ }
    }
  };

  return (
    <nav
      aria-label="Navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto relative rounded-[1.75rem] border border-white/10 bg-[#120d1f]/75 p-1.5 shadow-[0_12px_40px_-10px_rgba(124,58,237,0.55),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
        <div className="relative grid grid-cols-4">
          {/* Sliding neon pill */}
          <span
            aria-hidden
            className={`absolute inset-y-0 start-0 w-1/4 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
              activeIndex < 0 ? "opacity-0" : "opacity-100"
            }`}
            style={{ transform: `translateX(${shift}%)` }}
          >
            <span className="absolute inset-0 rounded-[1.35rem] bg-gradient-to-br from-purple-500/90 via-fuchsia-500/80 to-indigo-600/90 shadow-[0_0_28px_-2px_rgba(168,85,247,0.85)]" />
            <span className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
          </span>

          {NAV_ITEMS.map(({ id, path, icon: Icon, label, isAction }, index) => {
            const isActive = index === activeIndex;

            if (isAction) {
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    if (onOpenAdvisory) onOpenAdvisory();
                  }}
                  className="group relative z-10 flex w-[5.25rem] select-none flex-col items-center gap-1 rounded-[1.35rem] px-1 py-2 outline-none transition-colors duration-300 sm:w-24 text-white/55 hover:text-white/90"
                >
                  <span className="relative transition-transform duration-200 group-active:scale-[0.82]">
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
                  </span>
                  <span className="max-w-full truncate text-[11px] font-medium leading-none">{label}</span>
                </button>
              );
            }

            return (
              <Link
                key={id}
                to={path}
                onClick={triggerHaptic}
                className={`group relative z-10 flex w-[5.25rem] select-none flex-col items-center gap-1 rounded-[1.35rem] px-1 py-2 outline-none transition-colors duration-300 sm:w-24 ${
                  isActive ? "text-white" : "text-white/55 hover:text-white/90"
                }`}
              >
                <span className="relative transition-transform duration-200 group-active:scale-[0.82]">
                  <Icon
                    className={`h-[22px] w-[22px] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                      isActive ? "-translate-y-px scale-110 drop-shadow-[0_0_8px_rgba(255,255,255,0.55)]" : ""
                    }`}
                    strokeWidth={isActive ? 2.4 : 2}
                  />
                </span>
                <span className="max-w-full truncate text-[11px] font-medium leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default BottomNav;
