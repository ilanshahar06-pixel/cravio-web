import { useState } from "react";
import { Heart } from "lucide-react";

/** A neon heart that pulses when tapped, with its count. */
export function HeartButton({ on, count, onToggle, label, className = "" }: { on: boolean; count?: number; onToggle: () => void; label: string; className?: string }) {
  const [pulse, setPulse] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        setPulse((n) => n + 1);
        onToggle();
      }}
      className={`group inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition ${on ? "border-pink-400/60 bg-pink-500/15 text-pink-300 shadow-[0_0_14px_rgba(244,114,182,.45)]" : "border-border text-muted-foreground hover:border-pink-400/50 hover:text-pink-300"} ${className}`}
    >
      <Heart key={pulse} className={`h-3.5 w-3.5 ${on ? "fill-pink-400 text-pink-400 drop-shadow-[0_0_6px_rgba(244,114,182,.9)]" : ""} ${pulse ? "heart-pop" : ""}`} />
      {count !== undefined && <span>{count.toLocaleString()}</span>}
    </button>
  );
}
