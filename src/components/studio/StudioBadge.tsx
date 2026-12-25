import { Check, ChevronDown, Repeat } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  STUDIO_IDS,
  STUDIO_LABELS,
  type Canvas,
  type Lang,
  type StudioId,
} from "@/lib/studios";
import type { StudioCopy } from "./studio-copy";
import { CanvasSize } from "./CanvasSize";
import { tx } from "@/lib/langs";

/** The creation's studio in the builder header, with a "convert to another type" menu. */
export function StudioBadge({
  studio,
  canvas,
  lang,
  dir,
  copy,
  onConvert,
}: {
  studio: StudioId;
  canvas: Canvas | null;
  lang: Lang;
  dir: "rtl" | "ltr";
  copy: StudioCopy;
  onConvert: (to: StudioId) => void;
}) {
  const label = STUDIO_LABELS[studio];
  return (
    <DropdownMenu dir={dir} modal={false}>
      <DropdownMenuTrigger
        aria-label={`${copy.studio}: ${tx(label, lang)}. ${copy.convert}`}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/15 px-2.5 py-1 text-xs font-semibold text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.3)] transition hover:bg-purple-500/25"
      >
        <span aria-hidden>{label.emoji}</span>
        <span className="hidden sm:inline">{tx(label, lang)}</span>
        <ChevronDown className="h-3 w-3 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" collisionPadding={12} className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span>{copy.convertTitle}</span>
          {canvas && (
            <span className="text-[11px] font-normal text-muted-foreground">
              {copy.canvas}: <CanvasSize canvas={canvas} lang={lang} />
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {STUDIO_IDS.map((id) => (
          <DropdownMenuItem
            key={id}
            disabled={id === studio}
            onSelect={() => onConvert(id)}
            className="gap-2"
          >
            <span aria-hidden>{STUDIO_LABELS[id].emoji}</span>
            <span className="flex-1">{tx(STUDIO_LABELS[id], lang)}</span>
            {id === studio ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Check className="h-3 w-3" /> {copy.current}
              </span>
            ) : (
              <Repeat className="h-3.5 w-3.5 opacity-50" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
