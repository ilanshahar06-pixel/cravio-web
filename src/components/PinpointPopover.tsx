import { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { PINPOINT_PRESETS, pinpointCopy, type PickedElement } from "@/lib/pinpoint";

/**
 * A small frosted-glass editor next to the element picked in the preview: its tag, a request
 * field and quick presets. It sits inside the preview's frame, below the element when there is
 * room and above it otherwise, and never leaves the frame.
 */
export function PinpointPopover({
  lang,
  dir,
  pick,
  onClose,
  onSubmit,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  pick: PickedElement;
  onClose: () => void;
  onSubmit: (request: string) => void;
}) {
  const c = pinpointCopy(lang);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setValue("");
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
    return () => clearTimeout(t);
  }, [pick]);

  const [x, y, w, h] = pick.rect;
  const below = y + h < 0.62;
  const center = Math.min(1, Math.max(0, x + w / 2));
  const style: React.CSSProperties = {
    // Centered on the element, kept inside the frame.
    left: `clamp(8px, calc(${(center * 100).toFixed(2)}% - min(170px, 50% - 8px)), calc(100% - min(340px, 100% - 16px) - 8px))`,
    width: "min(340px, calc(100% - 16px))",
    ...(below
      ? { top: `min(calc(${(Math.max(0, y + h) * 100).toFixed(2)}% + 10px), calc(100% - 210px))` }
      : {
          bottom: `min(calc(${((1 - Math.min(1, y)) * 100).toFixed(2)}% + 10px), calc(100% - 210px))`,
        }),
  };
  const submit = () => {
    const v = value.trim();
    if (v) onSubmit(v);
  };

  return (
    <div
      role="dialog"
      aria-label={c.title}
      dir={dir}
      style={style}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
      className="absolute z-30 flex flex-col gap-2.5 rounded-2xl border border-white/12 bg-[#120d1f]/88 p-3 text-white shadow-[0_18px_50px_rgba(0,0,0,0.6),0_0_30px_rgba(168,85,247,0.3)] backdrop-blur-2xl animate-in fade-in-0 zoom-in-95"
    >
      <div className="flex items-center gap-2">
        <code
          dir="ltr"
          className="rounded-lg border border-purple-400/40 bg-purple-500/20 px-2 py-0.5 font-mono text-xs font-bold text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.45)]"
        >
          {`<${pick.tag}>`}
        </code>
        <span dir="auto" className="min-w-0 flex-1 truncate text-xs text-white/55">
          {pick.id ? `#${pick.id} ` : ""}
          {pick.text}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={c.close}
          title={c.close}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <form
        className="flex items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          ref={inputRef}
          dir="auto"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={c.placeholder}
          maxLength={600}
          className="min-w-0 flex-1 rounded-xl border border-white/12 bg-black/30 px-3 py-2 text-base text-white outline-none transition placeholder:text-muted-foreground/80 focus:border-purple-400/70 focus:shadow-[0_0_14px_rgba(168,85,247,0.4)] sm:text-sm"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label={c.send}
          title={c.send}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-[0_0_14px_rgba(168,85,247,0.7)] transition hover:brightness-110 disabled:opacity-40"
        >
          <Send className="h-4 w-4 rtl:-scale-x-100" />
        </button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {PINPOINT_PRESETS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setValue(c.fills[k]);
              requestAnimationFrame(() => {
                const el = inputRef.current;
                if (el) {
                  el.focus();
                  el.setSelectionRange(el.value.length, el.value.length);
                }
              });
            }}
            className="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs font-semibold text-white/80 transition hover:border-purple-400/60 hover:bg-purple-500/20 hover:text-white hover:shadow-[0_0_12px_rgba(168,85,247,0.4)]"
          >
            {c.chips[k]}
          </button>
        ))}
      </div>
    </div>
  );
}
