import { Sparkles } from "lucide-react";
import { fallbackHue } from "@/lib/project-card";

/** A card picture for a creation without a usable one: a dark purple gradient, an icon and its name. */
export function CardFallbackArt({ id, name, compact = false }: { id: string; name: string; compact?: boolean }) {
  const hue = fallbackHue(id);
  return (
    <div
      className="relative mb-3 flex aspect-video flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-foreground/10 px-3 text-center"
      style={{ background: `radial-gradient(120% 90% at 50% 0%, hsl(${hue} 70% 32% / .55), transparent 60%), linear-gradient(160deg, hsl(${hue} 45% 14%), hsl(${hue - 20} 50% 7%))` }}
      aria-hidden
    >
      <span className="grid h-10 w-10 place-items-center rounded-2xl border border-foreground/15 bg-foreground/10 backdrop-blur">
        <Sparkles className="h-5 w-5 text-purple-200" />
      </span>
      {!compact && <span className="line-clamp-2 max-w-full text-sm font-bold text-foreground/90" dir="auto">{name}</span>}
    </div>
  );
}
