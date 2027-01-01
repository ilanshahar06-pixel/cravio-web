// Cravio's bolt as a clean line drawing (outline + circuit traces), the same shape as the colored
// logo. One SVG, coloured by `currentColor`, so it works on dark and light backgrounds, in the
// user's accent colour, and as a faint background mark. The animated versions draw the outline
// and then light it up: a gradient fill on light backgrounds, a neon trace on dark ones.
import { useId } from "react";

/** The outline of the bolt (viewBox 0 0 700 1000). */
export const BOLT_OUTLINE =
  "M288 128 Q296 118 318 113 L522 72 Q560 64 547 100 L440 360 L586 329 Q616 323 601 350 L190 920 Q166 954 171 918 L290 500 L110 548 Q80 556 93 528 Z";
/** Circuit traces inside the bolt, each ending in a node. */
export const BOLT_TRACES = [
  "M461 160 L408 226 L396 318 L268 428 L270 478",
  "M313 289 L202 430 L202 492 L378 452 L378 472 L292 590 L294 660 L240 722 L240 780",
  "M444 272 L374 406",
  "M444 505 L346 622 L346 690 L272 778",
];
export const BOLT_NODES: ReadonlyArray<readonly [number, number]> = [
  [472, 148],
  [326, 275],
  [452, 256],
  [456, 490],
  [240, 798],
];

export type BoltVariant =
  /** A still line drawing in the current text colour. */
  | "line"
  /** Draws itself, then fills with Cravio's purple→blue (made for light backgrounds). */
  | "fill"
  /** A neon pink→cyan line runs along the outline and traces (made for dark backgrounds). */
  | "neon"
  /** "fill" in light mode and "neon" in dark mode. */
  | "auto";

export function CravioBolt({
  variant = "line",
  size = 48,
  className = "",
  label,
  loop = true,
  strokeWidth,
}: {
  variant?: BoltVariant;
  /** Height in px; the width follows the bolt's shape. */
  size?: number | string;
  className?: string;
  /** Read out by screen readers; without it the bolt is decoration. */
  label?: string;
  /** Animated variants repeat; false plays once and stays lit. */
  loop?: boolean;
  strokeWidth?: number;
}) {
  const raw = useId();
  const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  const animated = variant !== "line";
  const sw = strokeWidth ?? (animated ? 10 : 12);
  const a11y = label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true as const };
  const variantClass = animated ? `cravio-bolt-${variant}${loop ? "" : " cravio-bolt-once"}` : "";
  return (
    <svg
      viewBox="60 40 580 940"
      height={size}
      width={typeof size === "number" ? Math.round(size * (580 / 940)) : undefined}
      className={`cravio-bolt ${variantClass} ${className}`.trim()}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...a11y}
    >
      {animated && (
        <defs>
          <linearGradient id={`${id}-fill`} x1="560" y1="70" x2="170" y2="930" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#5b6cff" />
            <stop offset="0.55" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#c026d3" />
          </linearGradient>
          <linearGradient id={`${id}-neon`} x1="560" y1="70" x2="170" y2="930" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ff4fd8" />
            <stop offset="0.5" stopColor="#a855f7" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      )}
      {/* The faint guide line the animation draws over. */}
      <g className="cb-guide" stroke="currentColor" strokeWidth={sw * 0.6}>
        <path d={BOLT_OUTLINE} />
        {BOLT_TRACES.map((d) => (
          <path key={d} d={d} />
        ))}
        {BOLT_NODES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={16} />
        ))}
      </g>
      {animated && (
        <>
          {variant !== "neon" && (
            <>
              <path className="cb-fill" d={BOLT_OUTLINE} fill={`url(#${id}-fill)`} stroke="none" />
              <g className="cb-draw cb-draw-fill" stroke={`url(#${id}-fill)`} strokeWidth={sw}>
                <path d={BOLT_OUTLINE} pathLength={1} />
                {BOLT_TRACES.map((d) => (
                  <path key={d} d={d} pathLength={1} className="cb-trace" />
                ))}
              </g>
            </>
          )}
          {variant !== "fill" && (
            <g className="cb-draw cb-draw-neon" stroke={`url(#${id}-neon)`} strokeWidth={sw}>
              <path d={BOLT_OUTLINE} pathLength={1} />
              {BOLT_TRACES.map((d) => (
                <path key={d} d={d} pathLength={1} className="cb-trace" />
              ))}
            </g>
          )}
          <g className="cb-nodes" stroke="#fff" strokeWidth={sw * 0.8}>
            {variant !== "neon" && BOLT_TRACES.map((d) => <path key={d} d={d} className="cb-fill-trace" strokeWidth={sw * 0.55} opacity={0.85} />)}
            {BOLT_NODES.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={16} />
            ))}
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * A loading state with the drawing bolt: the whole-screen or in-card "Cravio is loading" look.
 * Without motion (reduced motion on) it shows the still bolt.
 */
export function BoltLoader({ label, size = 72, className = "" }: { label: string; size?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 text-muted-foreground ${className}`}>
      <CravioBolt variant="auto" size={size} className="text-foreground/20" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

/**
 * The faint Cravio bolt in a corner of a creation from the free plan (Pro creators with
 * white-label never get it). It lets every touch through, so it never blocks a game.
 */
export function BoltWatermark({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span
      aria-hidden
      data-cravio-watermark=""
      className={`pointer-events-none absolute z-10 select-none opacity-[0.22] ${tone === "light" ? "text-white drop-shadow-[0_0_6px_rgba(0,0,0,.6)]" : "text-[#0b0716]"} ${className || "bottom-2 end-2"}`}
    >
      <CravioBolt size={24} strokeWidth={22} />
    </span>
  );
}
