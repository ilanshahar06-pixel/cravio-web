// Draws the Cravio line bolt on a canvas (share posters). Pure apart from the context it is given,
// so the placement maths is testable with a fake context.
import { BOLT_NODES, BOLT_OUTLINE, BOLT_TRACES } from "@/components/brand/CravioBolt";

/** The bolt's drawing box in its own units (matches the SVG viewBox). */
export const BOLT_BOX = { x: 60, y: 40, w: 580, h: 940 } as const;

type Ctx = Pick<
  CanvasRenderingContext2D,
  "save" | "restore" | "translate" | "scale" | "stroke" | "beginPath" | "arc" | "globalAlpha" | "strokeStyle" | "lineWidth" | "lineCap" | "lineJoin"
>;

/** Width of a bolt drawn `height` tall. */
export const boltWidth = (height: number) => (height * BOLT_BOX.w) / BOLT_BOX.h;

/**
 * Draws the line bolt with its top-left at (x, y), `height` tall. `makePath` turns SVG path data
 * into a Path2D (injected so tests run without a browser).
 */
export function drawBolt(
  ctx: Ctx,
  x: number,
  y: number,
  height: number,
  opts: { color: string; alpha: number; makePath?: (d: string) => Path2D },
): void {
  const k = height / BOLT_BOX.h;
  const makePath = opts.makePath ?? ((d: string) => new Path2D(d));
  ctx.save();
  ctx.globalAlpha = opts.alpha;
  ctx.translate(x - BOLT_BOX.x * k, y - BOLT_BOX.y * k);
  ctx.scale(k, k);
  ctx.strokeStyle = opts.color;
  ctx.lineWidth = Math.max(10, 2.2 / k);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of [BOLT_OUTLINE, ...BOLT_TRACES]) ctx.stroke(makePath(d));
  for (const [cx, cy] of BOLT_NODES) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
