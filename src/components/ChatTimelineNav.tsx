import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useI18n, type Lang } from "@/lib/i18n";
import { extractMilestones, type MilestoneKind } from "@/lib/chat-milestones";
import { localized } from "@/lib/langs";

const TIMELINE_COPY: Record<
  Lang,
  { title: string; open: string; kinds: Record<Exclude<MilestoneKind, "prompt">, string> }
> = localized({
  he: {
    title: "ציר השיחה",
    open: "פתיחת ציר השיחה",
    kinds: { start: "תחילת שיחה", build: "יצירת קוד", fix: "תיקון שגיאות" },
  },
  en: {
    title: "Conversation",
    open: "Open conversation timeline",
    kinds: { start: "Session start", build: "Code build", fix: "Error fix" },
  },
  ar: {
    title: "مسار المحادثة",
    open: "فتح مسار المحادثة",
    kinds: { start: "بداية المحادثة", build: "إنشاء الكود", fix: "إصلاح الأخطاء" },
  },
  ru: {
    title: "Ход беседы",
    open: "Открыть ход беседы",
    kinds: { start: "Начало беседы", build: "Создание кода", fix: "Исправление ошибок" },
  },
  es: {
    title: "Conversación",
    open: "Abrir la línea de la conversación",
    kinds: {
      start: "Inicio de la sesión",
      build: "Creación de código",
      fix: "Corrección de errores",
    },
  },
});

/** The attribute each rendered message carries, so the timeline can find it. */
export const MESSAGE_INDEX_ATTR = "data-msg-index";

const MAX_DASHES = 6;
const FLASH_CLASS = "chat-flash";

/**
 * A floating milestones navigator for a chat: a slim glass pill of dashes that opens into a list
 * of the conversation's key moments. Clicking one scrolls to that message and flashes it.
 *
 * - `variant="page"`: fixed to the viewport, for a page that scrolls the window.
 * - `variant="panel"`: absolute inside a positioned parent, for a panel with its own scroll area.
 * On small screens it tucks into a thin handle at the edge, so it never covers the bubbles.
 */
export function ChatTimelineNav({
  messages,
  containerRef,
  scrollRef,
  variant = "page",
  className = "",
}: {
  messages: { role: "user" | "assistant"; content: string; files?: { name: string }[] }[];
  /** The element that holds the messages (each with `data-msg-index`). */
  containerRef: RefObject<HTMLElement | null>;
  /** The scrolling element; leave it out when the window scrolls. */
  scrollRef?: RefObject<HTMLElement | null>;
  variant?: "page" | "panel";
  className?: string;
}) {
  const { lang } = useI18n();
  const copy = TIMELINE_COPY[lang] ?? TIMELINE_COPY.en;
  const milestones = useMemo(() => extractMilestones(messages), [messages]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const elementFor = useCallback(
    (index: number) =>
      containerRef.current?.querySelector<HTMLElement>(`[${MESSAGE_INDEX_ATTR}="${index}"]`) ??
      null,
    [containerRef],
  );

  // The active milestone is the last one whose message has passed a line a third of the way down the view.
  useEffect(() => {
    if (milestones.length < 2) return;
    const scroller: HTMLElement | Window = scrollRef?.current ?? window;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = scrollRef?.current?.getBoundingClientRect();
      const top = box?.top ?? 0;
      const height = box?.height ?? window.innerHeight;
      const line = top + height * 0.35;
      let current = 0;
      milestones.forEach((m, i) => {
        const el = elementFor(m.index);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      // At the very bottom, the last milestone is the one in view.
      const atEnd = scrollRef?.current
        ? scrollRef.current.scrollTop + scrollRef.current.clientHeight >=
          scrollRef.current.scrollHeight - 4
        : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      setActive(atEnd ? milestones.length - 1 : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [milestones, scrollRef, elementFor]);

  // A click outside or Escape closes the open list.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  if (milestones.length < 2) return null;

  function jump(i: number) {
    const m = milestones[i];
    const el = m ? elementFor(m.index) : null;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.remove(FLASH_CLASS);
    void el.offsetWidth; // restart the flash if it is already running
    el.classList.add(FLASH_CLASS);
    window.setTimeout(() => el.classList.remove(FLASH_CLASS), 1400);
    setActive(i);
    setOpen(false);
    setPinned(false);
  }

  const hoverable = () =>
    typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
  const onEnter = () => {
    if (!hoverable()) return;
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const onLeave = () => {
    if (!hoverable() || pinned) return;
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };
  const toggle = () => {
    setPinned((p) => !(p && open));
    setOpen((o) => !(o && pinned));
  };

  const dashes = Math.min(MAX_DASHES, milestones.length);
  const activeDash = Math.round((active / Math.max(1, milestones.length - 1)) * (dashes - 1));
  const place =
    variant === "page"
      ? "fixed top-1/2 z-20 -translate-y-1/2"
      : "absolute top-1/2 z-20 -translate-y-1/2";
  const full = variant === "page" ? "max-lg:hidden" : "max-md:hidden";
  const handle = variant === "page" ? "lg:hidden" : "md:hidden";

  return (
    <div
      ref={rootRef}
      className={`${place} ${className}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {/* Wide screens: the glass pill of dashes. */}
      <button
        type="button"
        onClick={toggle}
        aria-label={copy.open}
        aria-expanded={open}
        className={`group flex flex-col items-center gap-1.5 rounded-full border border-white/10 bg-[#120d1f]/60 px-1.5 py-3 shadow-[0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 hover:border-purple-500/40 hover:bg-[#120d1f]/80 ${full}`}
      >
        {Array.from({ length: dashes }, (_, i) => (
          <span
            key={i}
            className={`h-0.5 rounded-full transition-all duration-300 ${i === activeDash ? "w-4 bg-gradient-to-r from-purple-400 to-cyan-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" : "w-3 bg-white/20 group-hover:bg-purple-400/60"}`}
          />
        ))}
      </button>

      {/* Small screens: a thin glowing handle at the edge. */}
      <button
        type="button"
        onClick={toggle}
        aria-label={copy.open}
        aria-expanded={open}
        className={`grid h-14 w-4 place-items-center ${handle}`}
      >
        <span className="h-12 w-1 rounded-full bg-gradient-to-b from-purple-400/70 to-cyan-400/70 shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
      </button>

      {open && (
        <nav
          aria-label={copy.title}
          className="absolute start-full top-1/2 ms-2 max-w-[70vw] min-w-[200px] -translate-y-1/2 space-y-1.5 rounded-2xl border border-white/15 bg-[#0e0919]/85 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">
            {copy.title}
          </div>
          {milestones.map((m, i) => {
            const label = m.kind === "prompt" ? m.text : copy.kinds[m.kind];
            const isActive = i === active;
            return (
              <button
                key={m.index}
                type="button"
                onClick={() => jump(i)}
                aria-current={isActive ? "step" : undefined}
                className={`group/item flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-start text-sm transition ${isActive ? "text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
              >
                <span
                  className={`h-0.5 shrink-0 rounded-full transition-all duration-300 ${isActive ? "w-4 bg-gradient-to-r from-purple-400 to-cyan-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" : "w-3 bg-white/25 group-hover/item:w-4 group-hover/item:bg-purple-400/80"}`}
                />
                <span className="min-w-0 flex-1 truncate" dir="auto">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
