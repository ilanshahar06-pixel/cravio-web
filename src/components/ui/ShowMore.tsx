import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { thinkingCopy } from "@/lib/thinking/copy";

/**
 * Long text clamped to `lines` lines (4 by default) with a neon "Show more ▾ / Show less ▴"
 * toggle. The toggle appears only when the text really overflows.
 */
export function ShowMore({
  children,
  lines = 4,
  className = "",
  watch,
}: {
  children: ReactNode;
  lines?: number;
  className?: string;
  /** Re-measure when this changes (text that grows while it streams). */
  watch?: unknown;
}) {
  const { lang } = useI18n();
  const c = thinkingCopy(lang);
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      if (open) return;
      setOverflows(el.scrollHeight - el.clientHeight > 2);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, watch]);

  return (
    <div className={className}>
      <div
        ref={ref}
        className="overflow-hidden"
        style={
          open
            ? undefined
            : { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines }
        }
      >
        {children}
      </div>
      {(overflows || open) && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-purple-400/30 bg-purple-500/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-purple-200 shadow-[0_0_12px_-4px_rgba(168,85,247,.7)] transition hover:border-purple-300/50 hover:bg-purple-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/60"
        >
          {open ? `${c.showLess} ▴` : `${c.showMore} ▾`}
        </button>
      )}
    </div>
  );
}
