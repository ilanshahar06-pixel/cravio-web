// The prompt bar's chips: quiet dark-glass pills, finger-sized on phones too; the row scrolls sideways.
const BASE =
  "flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full border backdrop-blur-xl transition focus-visible:outline-none focus-visible:ring-1 disabled:opacity-60";
const GLASS =
  "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white focus-visible:ring-white/25";

/** A pill with text. */
export const GLASS_CHIP = `${BASE} ${GLASS} gap-1.5 px-3 text-sm`;

/** A round icon-only chip (wand, queue). */
export const GLASS_ICON_CHIP = `${BASE} ${GLASS} w-10`;

/** Icon and label (sketch). */
export const GLASS_ICON_LABEL_CHIP = `${BASE} ${GLASS} gap-1.5 px-3 text-sm`;

/** A small pill for secondary actions (wand undo). */
export const GLASS_SMALL_CHIP =
  "flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-2.5 text-xs text-muted-foreground backdrop-blur-xl transition hover:bg-white/10 hover:text-white";

/** The Plan chip: the same pill in a soft cyan tint; brighter while it is on. */
export const PLAN_CHIP = `${BASE} gap-1 border-cyan-400/30 bg-cyan-400/10 px-3 text-sm font-medium text-cyan-200 hover:bg-cyan-400/15 focus-visible:ring-cyan-300/40`;
export const PLAN_CHIP_ON = "!border-cyan-300/60 !bg-cyan-400/20 !text-cyan-100";
