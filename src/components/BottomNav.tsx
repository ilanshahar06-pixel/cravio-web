import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { coreText } from "@/lib/i18n-core";
import { CHROME_COPY } from "@/lib/chrome-copy";
import { useSuperAdmin } from "@/lib/staff/use-staff-status";

import { activeNavIndex, navHidden, navItemsFor, type NavId } from "@/lib/nav-items";

export type { NavId };

export interface BottomNavProps {
  /** Force a tab (0–3, or 4 for the owner's Admin tab). By default the active tab follows the current route. */
  activeIndex?: number;
  onOpenAdvisory?: () => void;
}

interface PillBox {
  left: number;
  right: number;
  move: -1 | 0 | 1;
}

const SPRING = "cubic-bezier(0.34, 1.36, 0.64, 1)";
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

function hapticTap(ms = 10) {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* ignore */
    }
  }
}

export function BottomNav({ activeIndex, onOpenAdvisory }: BottomNavProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang } = useI18n();

  // useSuperAdmin is false on the server, for guests, and until the server confirms the owner,
  // so SSR and the first client render always have the same four tabs.
  const isOwner = useSuperAdmin();
  const items = useMemo(() => navItemsFor(isOwner), [isOwner]);

  // Shown only where one of its tabs is active, so it is never an empty bar (/admin counts only
  // for the owner). The early return happens after every hook below: returning before them
  // changes the hook count between renders and crashes React (minified error #300).
  const isHidden = activeIndex === undefined ? navHidden(pathname, items) : activeIndex < 0 || activeIndex >= items.length;
  const compact = items.length > 4;
  const index = activeIndex ?? activeNavIndex(pathname, items);

  const labels: Record<string, Record<NavId, string>> = {
    he: { home: "בית", projects: "יצירות", advisory: "ייעוץ", arcade: "ארקייד", admin: "ניהול" },
    en: { home: "Home", projects: "Creations", advisory: "Advisory", arcade: "Arcade", admin: "Admin" },
    ar: { home: "الرئيسية", projects: "إبداعاتي", advisory: "استشارة", arcade: "أركيد", admin: "الإدارة" },
    ru: { home: "Главная", projects: "Проекты", advisory: "Советник", arcade: "Аркада", admin: "Админка" },
    es: { home: "Inicio", projects: "Creaciones", advisory: "Asesor", arcade: "Arcade", admin: "Admin" },
  };

  const currentLabels = labels[lang] ?? {
    home: coreText("בית", lang),
    projects: coreText("יצירות", lang),
    advisory: coreText("ייעוץ", lang),
    arcade: coreText("ארקייד", lang),
    admin: coreText("ניהול", lang),
  };

  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<PillBox | null>(null);

  const measure = useCallback(
    (animate: boolean) => {
      const track = trackRef.current;
      const item = index >= 0 ? itemRefs.current[index] : null;
      if (!track || !item) return;
      const left = item.offsetLeft;
      const right = track.clientWidth - (item.offsetLeft + item.offsetWidth);
      setPill((prev) => {
        if (prev && prev.left === left && prev.right === right) return prev;
        const move = !animate || !prev ? 0 : left > prev.left ? 1 : left < prev.left ? -1 : 0;
        return { left, right, move };
      });
    },
    [index],
  );

  // Re-measure when the Admin tab appears or goes (4 ↔ 5 items); no slide animation for that.
  useLayoutEffect(() => measure(true), [measure, lang, isHidden]);
  useLayoutEffect(() => {
    itemRefs.current.length = items.length;
    measure(false);
  }, [items.length, measure]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(() => measure(false));
    observer.observe(track);
    void document.fonts?.ready.then(() => measure(false));
    return () => observer.disconnect();
  }, [measure, isHidden]);

  if (isHidden) return null;

  return (
    <nav
      aria-label={CHROME_COPY[lang].nav}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(1.1rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto relative">
        <span aria-hidden className="absolute -inset-x-4 -bottom-5 top-1/2 rounded-full bg-gradient-to-r from-fuchsia-600/30 via-purple-600/35 to-indigo-600/30 blur-2xl" />

        <div
          ref={trackRef}
          className="relative flex items-center gap-0.5 rounded-full border border-white/10 bg-[#100b1b]/85 p-1.5 shadow-[0_14px_40px_-12px_rgba(124,58,237,0.6),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-2xl sm:gap-1"
        >
          {pill && <Pill box={pill} hidden={index < 0} />}

          {items.map(({ id, to, icon: Icon }, i) => {
            const active = i === index;
            const label = currentLabels[id];

            if (id === "advisory" && onOpenAdvisory) {
              return (
                <button
                  key={id}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onOpenAdvisory();
                  }}
                  aria-label={label}
                  aria-current={active ? "page" : undefined}
                  className={`group relative z-10 flex h-11 select-none items-center gap-2 whitespace-nowrap rounded-full ${compact ? "px-3" : "px-3.5"} text-[13.5px] font-medium outline-none transition-colors duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-purple-300/70 sm:px-4 sm:text-sm ${
                    active ? "on-accent text-white" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon
                    aria-hidden
                    className={`h-[19px] w-[19px] shrink-0 transition-transform duration-300 group-active:scale-[0.82] ${
                      active ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.6)]" : ""
                    }`}
                    strokeWidth={active ? 2.3 : 1.9}
                  />
                  <span className={active ? "drop-shadow-[0_1px_2px_rgba(30,10,60,0.45)]" : compact ? "hidden sm:inline" : "hidden min-[420px]:inline"}>{label}</span>
                </button>
              );
            }

            return (
              <Link
                key={id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                to={to}
                preload="intent"
                onClick={() => hapticTap()}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`group relative z-10 flex h-11 select-none items-center gap-2 whitespace-nowrap rounded-full ${compact ? "px-3" : "px-3.5"} text-[13.5px] font-medium outline-none transition-colors duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-purple-300/70 sm:px-4 sm:text-sm ${
                  active ? "on-accent text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon
                  aria-hidden
                  className={`h-[19px] w-[19px] shrink-0 transition-transform duration-300 group-active:scale-[0.82] ${
                    active ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.6)]" : ""
                  }`}
                  strokeWidth={active ? 2.3 : 1.9}
                />
                <span className={active ? "drop-shadow-[0_1px_2px_rgba(30,10,60,0.45)]" : compact ? "hidden sm:inline" : "hidden min-[420px]:inline"}>{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function Pill({ box, hidden }: { box: PillBox; hidden: boolean }) {
  const { left, right, move } = box;

  let transition = "opacity 200ms ease";
  if (move !== 0) {
    const lead = `520ms ${SPRING}`;
    const trail = `440ms ${EASE_OUT} 90ms`;
    transition =
      move > 0
        ? `right ${lead}, left ${trail}, opacity 200ms ease`
        : `left ${lead}, right ${trail}, opacity 200ms ease`;
  }

  const style: CSSProperties = { left, right, transition, opacity: hidden ? 0 : 1 };

  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-1.5 motion-reduce:!transition-none" style={style}>
      <span className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 shadow-[0_0_22px_-2px_rgba(129,140,248,0.85),0_0_34px_-8px_rgba(34,211,238,0.7)]" />
      <span className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
    </span>
  );
}

export default BottomNav;
