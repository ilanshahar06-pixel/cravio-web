// A dark-glass capsule that opens a small menu. The builder header scrolls sideways, so the menu
// is placed with fixed coordinates under its capsule instead of inside the scrolling row. It is
// portaled to <body>: the header's backdrop blur would otherwise trap it, and the preview below
// would paint over the menu and cut it off.
import { useScrollFades } from "@/hooks/useScrollFades";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

export type LuxMenuItem = {
  id: string;
  icon: ReactNode;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Shows a glowing dot, e.g. rules that are on or a creation that is live. */
  active?: boolean;
  /** Draws a thin line above the item, to group the menu. */
  divider?: boolean;
  /** A small mark after the label, e.g. "PRO" for people who aren't Pro. */
  badge?: string;
  /** A small group title above the item (the first of a group). */
  heading?: string;
};

export function LuxMenu({
  label,
  icon,
  tip,
  items,
  accent = false,
  dir,
  compact = false,
  title = false,
}: {
  label: string;
  icon: ReactNode;
  tip: string;
  items: LuxMenuItem[];
  /** The main action of the header (publishing) glows a little more. */
  accent?: boolean;
  dir: "rtl" | "ltr";
  /** Narrower screens show only the icon (the label stays for screen readers). */
  compact?: boolean;
  /** The project title: plain text with a chevron instead of a capsule. */
  title?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useScrollFades(menuRef, "y", [open]);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const anyActive = items.some((i) => i.active);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const w = Math.min(256, window.innerWidth - 16);
      const start = dir === "rtl" ? r.right - w : r.left;
      setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(start, window.innerWidth - w - 8)) });
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    return () => {
      removeEventListener("resize", place);
      removeEventListener("scroll", place, true);
    };
  }, [open, dir]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(
      () => menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus(),
      0,
    );
    return () => clearTimeout(t);
  }, [open]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const list = [
      ...(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []),
    ];
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      list[(at + 1) % list.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      list[(at - 1 + list.length) % list.length]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      btnRef.current?.focus();
    }
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        title={tip}
        aria-label={compact || title ? tip : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          title
            ? "flex min-w-0 max-w-full shrink items-center gap-1 rounded-xl px-1.5 py-1 font-display text-base text-foreground transition hover:bg-foreground/[0.06] sm:min-w-[5.5rem] sm:text-lg"
            : `lux-btn relative shrink-0 ${accent ? "lux-accent" : ""} ${open ? "lux-open" : ""}`
        }
      >
        {icon}
        <span className={title ? "min-w-0 truncate" : compact ? "max-lg:sr-only" : ""}>
          {label}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
        {anyActive && !accent && (
          <span
            aria-hidden
            className="absolute -top-0.5 end-1 h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,.9)]"
          />
        )}
      </button>
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[70]" onClick={() => setOpen(false)} />
            <div
              ref={menuRef}
              role="menu"
              aria-label={label}
              dir={dir}
              onKeyDown={onKey}
              className="lux-menu fixed z-[71] max-h-[70vh] w-64 overflow-y-auto max-w-[calc(100vw-1rem)] rounded-2xl border border-foreground/10 bg-[#0d0a1a]/95 p-1.5 shadow-[0_18px_44px_-14px_rgba(91,33,182,.45),0_0_30px_-10px_rgba(168,85,247,.55)] backdrop-blur-2xl"
              style={{ top: pos.top, left: pos.left }}
            >
              {items.map((it) => (
                <div key={it.id}>
                  {it.divider && <div aria-hidden className="mx-2 my-1 h-px bg-foreground/10" />}
                  {it.heading && (
                    <div role="presentation" className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/45">
                      {it.heading}
                    </div>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={it.disabled}
                    onClick={() => {
                      setOpen(false);
                      it.onSelect();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm text-foreground/85 outline-none transition hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-foreground/10 bg-foreground/5 text-purple-600 dark:text-purple-200">
                      {it.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{it.label}</span>
                    {it.badge && <span className="shrink-0 rounded-full border border-amber-300/50 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">{it.badge}</span>}
                    {it.active && (
                      <span
                        aria-hidden
                        className="h-2 w-2 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,.9)]"
                      />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
