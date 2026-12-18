// Visual markup on an attached image: neon pens, shapes, arrows and text notes, drawn in image
// pixels so they can be baked into the picture the builder sends to the AI.

export type MarkTool = "pen" | "circle" | "rect" | "arrow" | "text";
export type Pt = { x: number; y: number };
export type Mark =
  | { kind: "pen"; color: string; width: number; points: Pt[] }
  | { kind: "circle" | "rect" | "arrow"; color: string; width: number; from: Pt; to: Pt }
  | { kind: "text"; color: string; size: number; at: Pt; text: string };

export const MARK_COLORS = [
  { id: "red", value: "#ff3b5c" },
  { id: "yellow", value: "#facc15" },
  { id: "cyan", value: "#22d3ee" },
  { id: "purple", value: "#c084fc" },
] as const;

/** The largest side of a baked image; bigger photos are scaled down to keep uploads light. */
export const MAX_SIDE = 1600;
export const MAX_TEXT = 80;

export function fitSize(w: number, h: number, max = MAX_SIDE): { w: number; h: number } {
  if (!(w > 0) || !(h > 0)) return { w: 1, h: 1 };
  const s = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

/** Stroke width that looks the same on small and large images. */
export function strokeFor(w: number, h: number): number {
  return Math.max(3, Math.round(Math.max(w, h) / 220));
}

export function normRect(a: Pt, b: Pt): { x: number; y: number; w: number; h: number } {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

/** The two points of an arrow head at `to`, pointing away from `from`. */
export function arrowHead(from: Pt, to: Pt, size: number): [Pt, Pt] {
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  const spread = Math.PI / 7;
  return [
    { x: to.x - size * Math.cos(ang - spread), y: to.y - size * Math.sin(ang - spread) },
    { x: to.x - size * Math.cos(ang + spread), y: to.y - size * Math.sin(ang + spread) },
  ];
}

/** Drops points closer than `min` to the last kept one, so strokes stay light. */
export function thin(points: Pt[], min = 2): Pt[] {
  const out: Pt[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= min) out.push(p);
  }
  const end = points[points.length - 1];
  if (end && out[out.length - 1] !== end && out.length > 0) out.push(end);
  return out;
}

/** A shape that was barely dragged is a slip, not a mark. */
export function isMeaningful(m: Mark): boolean {
  if (m.kind === "pen") return m.points.length > 1;
  if (m.kind === "text") return m.text.trim().length > 0;
  return Math.hypot(m.to.x - m.from.x, m.to.y - m.from.y) >= 6;
}

/** The minimal drawing surface the marks need (a 2D canvas context satisfies it). */
export type Ctx = {
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fillStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  shadowColor: string;
  shadowBlur: number;
  font: string;
  textBaseline: CanvasTextBaseline;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void;
  rect(x: number, y: number, w: number, h: number): void;
  closePath(): void;
  stroke(): void;
  fill(): void;
  fillText(t: string, x: number, y: number): void;
  strokeText(t: string, x: number, y: number): void;
  save(): void;
  restore(): void;
};

/** Draws one mark with a neon glow. */
export function drawMark(ctx: Ctx, m: Mark): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = m.color;
  ctx.strokeStyle = m.color;
  ctx.fillStyle = m.color;
  if (m.kind === "text") {
    ctx.shadowBlur = m.size * 0.5;
    ctx.font = `700 ${m.size}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = "top";
    ctx.lineWidth = Math.max(3, m.size / 6);
    ctx.strokeStyle = "rgba(0,0,0,.75)";
    ctx.strokeText(m.text, m.at.x, m.at.y);
    ctx.fillText(m.text, m.at.x, m.at.y);
    ctx.restore();
    return;
  }
  ctx.lineWidth = m.width;
  ctx.shadowBlur = m.width * 2.5;
  ctx.beginPath();
  if (m.kind === "pen") {
    const p = m.points;
    ctx.moveTo(p[0].x, p[0].y);
    // Smooth the stroke through the midpoints.
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2;
      const my = (p[i].y + p[i + 1].y) / 2;
      ctx.quadraticCurveTo(p[i].x, p[i].y, mx, my);
    }
    const last = p[p.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else if (m.kind === "rect") {
    const r = normRect(m.from, m.to);
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.stroke();
  } else if (m.kind === "circle") {
    const r = normRect(m.from, m.to);
    ctx.ellipse(
      r.x + r.w / 2,
      r.y + r.h / 2,
      Math.max(1, r.w / 2),
      Math.max(1, r.h / 2),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  } else {
    ctx.moveTo(m.from.x, m.from.y);
    ctx.lineTo(m.to.x, m.to.y);
    ctx.stroke();
    const [a, b] = arrowHead(m.from, m.to, m.width * 4.5);
    ctx.beginPath();
    ctx.moveTo(m.to.x, m.to.y);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The name of the marked copy of an attachment. */
export function markedName(name: string): string {
  const base = name.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/^marked-/, "");
  return `marked-${base || "image"}.jpg`;
}

/** A line for the prompt, so the AI knows the marks are instructions. */
export function markupNote(lang: string): string {
  const notes: Record<string, string> = {
    he: "(בתמונה המצורפת סימנתי בצבע את מה שצריך לשנות — התייחס לסימונים ולהערות)",
    en: "(In the attached image I marked in color what to change — follow the marks and notes)",
    ar: "(في الصورة المرفقة علّمت بالألوان ما يجب تغييره — اتبع العلامات والملاحظات)",
    ru: "(На приложенном изображении я цветом отметил, что изменить — следуй пометкам и заметкам)",
    es: "(En la imagen adjunta marqué en color lo que hay que cambiar — sigue las marcas y notas)",
  };
  return notes[lang] ?? notes.en;
}
