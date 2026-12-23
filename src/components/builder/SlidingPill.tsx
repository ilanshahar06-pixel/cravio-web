// A segmented switch whose neon-glass pill slides under the active option, with the same spring
// motion as the bottom navigation: the leading edge springs ahead, the trailing edge follows.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { haptic } from "@/lib/device-prefs";

export const PILL_SPRING = "cubic-bezier(0.34, 1.36, 0.64, 1)";
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

type Box = { left: number; right: number; move: -1 | 0 | 1 };

/** The pill's transition: when moving, the edge in the direction of travel leads. */
export function pillTransition(move: -1 | 0 | 1): string {
  if (move === 0) return "opacity 200ms ease";
  const lead = `520ms ${PILL_SPRING}`;
  const trail = `440ms ${EASE_OUT} 90ms`;
  return move > 0
    ? `right ${lead}, left ${trail}, opacity 200ms ease`
    : `left ${lead}, right ${trail}, opacity 200ms ease`;
}

export function SlidingPill<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className = "",
}: {
  options: { id: T; label: string; icon?: ReactNode; badge?: number; badgeLabel?: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  /** "lg": the builder's main view switcher (taller, like the bottom navigation). */
  size?: "md" | "lg";
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const [box, setBox] = useState<Box | null>(null);

  const measure = useCallback(
    (animate: boolean) => {
      const track = trackRef.current;
      const item = itemRefs.current[index];
      if (!track || !item) return;
      const left = item.offsetLeft;
      const right = track.clientWidth - (item.offsetLeft + item.offsetWidth);
      setBox((prev) => {
        if (prev && prev.left === left && prev.right === right) return prev;
        const move = !animate || !prev ? 0 : left > prev.left ? 1 : left < prev.left ? -1 : 0;
        return { left, right, move };
      });
    },
    [index],
  );

  const optionKey = options.map((o) => `${o.id}:${o.label}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => measure(true), [measure, optionKey]);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(track);
    void document.fonts?.ready.then(() => measure(false));
    return () => ro.disconnect();
  }, [measure]);

  const style: CSSProperties | undefined = box
    ? { left: box.left, right: box.right, transition: pillTransition(box.move) }
    : undefined;

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={label}
      className={`relative flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-2xl ${size === "lg" ? "bg-[#100b1b]/85 p-1.5 shadow-[0_14px_40px_-12px_rgba(124,58,237,0.6),inset_0_1px_0_rgba(255,255,255,0.07)]" : "bg-white/5 p-1"} ${className}`}
    >
      {box && (
        <span
          aria-hidden
          className={`pointer-events-none absolute motion-reduce:!transition-none ${size === "lg" ? "inset-y-1.5" : "inset-y-1"}`}
          style={style}
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-400 shadow-[0_0_22px_-2px_rgba(168,85,247,0.85),0_0_34px_-8px_rgba(34,211,238,0.7)]" />
          <span className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
        </span>
      )}
      {options.map((o, i) => {
        const active = i === index;
        return (
          <button
            key={o.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (!active) haptic([10]);
              onChange(o.id);
            }}
            className={`group relative z-10 flex select-none items-center gap-1.5 whitespace-nowrap rounded-full font-semibold outline-none transition-colors duration-300 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-purple-300/70 ${size === "lg" ? "h-10 px-4 text-[13px]" : "h-8 px-3 text-xs"} ${active ? "on-accent text-white drop-shadow-[0_1px_2px_rgba(30,10,60,0.45)]" : "text-muted-foreground hover:text-foreground"}`}
          >
            {o.icon && (
              <span
                aria-hidden
                className={`grid place-items-center transition-transform duration-300 group-active:scale-[0.82] ${active ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.6)]" : ""}`}
              >
                {o.icon}
              </span>
            )}
            {o.label}
            {!!o.badge && o.badge > 0 && (
              <span
                aria-label={o.badgeLabel}
                className="flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 px-1 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(217,70,239,.8)]"
              >
                {o.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
