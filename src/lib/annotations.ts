// Visual feedback on the builder preview: notes, drawings and circled areas, turned into a
// clear request for Cravio. Positions are fractions (0-1) of the preview's width and height.
import type { Lang } from "./i18n";
import { localized } from "@/lib/langs";

export type AnnotationTool = "text" | "draw" | "shape";
export type Point = [number, number];

/** The pen colors: neon purple, electric cyan, hot pink and warning amber. */
export const ANNOTATION_COLORS = {
  purple: "#c084fc",
  cyan: "#22d3ee",
  pink: "#f472b6",
  amber: "#fbbf24",
} as const;
export type AnnotationColor = keyof typeof ANNOTATION_COLORS;
export const COLOR_IDS = Object.keys(ANNOTATION_COLORS) as AnnotationColor[];

export function isAnnotationColor(v: unknown): v is AnnotationColor {
  return typeof v === "string" && v in ANNOTATION_COLORS;
}

export type Annotation = (
  | { kind: "note"; x: number; y: number; text: string }
  | { kind: "stroke"; points: Point[] }
  | { kind: "shape"; x: number; y: number; w: number; h: number }
) & { color?: AnnotationColor };

/** The hex color an annotation is drawn in. */
export const colorOf = (a: { color?: AnnotationColor }) => ANNOTATION_COLORS[a.color ?? "purple"];

/**
 * A smooth SVG path through points given as fractions, in a 0-100 box: straight segments are
 * replaced by curves through their midpoints, so a quick freehand line looks drawn, not jagged.
 */
export function smoothPath(points: Point[]): string {
  const p = points.map(([x, y]) => [Math.round(x * 10000) / 100, Math.round(y * 10000) / 100]);
  if (p.length === 0) return "";
  if (p.length === 1) return `M${p[0][0]} ${p[0][1]}l0.01 0`;
  if (p.length === 2) return `M${p[0][0]} ${p[0][1]}L${p[1][0]} ${p[1][1]}`;
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mx = Math.round(((p[i][0] + p[i + 1][0]) / 2) * 100) / 100;
    const my = Math.round(((p[i][1] + p[i + 1][1]) / 2) * 100) / 100;
    d += `Q${p[i][0]} ${p[i][1]} ${mx} ${my}`;
  }
  const last = p[p.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** A rectangle from a drag in any direction, inside the preview. */
export function rectFromDrag(a: Point, b: Point): { x: number; y: number; w: number; h: number } {
  const x = clamp01(Math.min(a[0], b[0]));
  const y = clamp01(Math.min(a[1], b[1]));
  return { x, y, w: clamp01(Math.max(a[0], b[0])) - x, h: clamp01(Math.max(a[1], b[1])) - y };
}

/** Drops points closer than `min` to the last kept one, so a drawing stays small. Keeps the last point. */
export function simplifyStroke(points: Point[], min = 0.004): Point[] {
  if (points.length <= 2) return points.map(([x, y]) => [clamp01(x), clamp01(y)]);
  const out: Point[] = [[clamp01(points[0][0]), clamp01(points[0][1])]];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [lx, ly] = out[out.length - 1];
    if (Math.hypot(x - lx, y - ly) >= min || i === points.length - 1)
      out.push([clamp01(x), clamp01(y)]);
  }
  return out.slice(0, 400);
}

/** The point an annotation is about: a note's pin, a shape's center, or the middle of a drawing's bounds. */
export function anchorOf(a: Annotation): Point {
  if (a.kind === "note") return [a.x, a.y];
  if (a.kind === "shape") return [a.x + a.w / 2, a.y + a.h / 2];
  const xs = a.points.map((p) => p[0]);
  const ys = a.points.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

/** Is this annotation worth keeping (a note with words, a real shape, a drawing longer than a dot)? */
export function isMeaningful(a: Annotation): boolean {
  if (a.kind === "note") return a.text.trim().length > 0;
  if (a.kind === "shape") return a.w > 0.01 && a.h > 0.01;
  return a.points.length >= 2;
}

const COPY: Record<
  Lang,
  { head: string; image: string; note: string; shape: string; stroke: string; on: string; ask: string }
> = localized({
  he: {
    head: "בבקשה החל את השינויים החזותיים האלה (מיקום באחוזים מרוחב וגובה המסך):",
    image: "בתמונה המצורפת רואים את התצוגה המקדימה עם הסימונים שלי.",
    note: 'הערה ב-{pos}{el}: "{text}"',
    shape: "סימנתי אזור ב-{pos}{el}",
    stroke: "ציירתי ב-{pos}{el}",
    on: " על {el}",
    ask: "תקן ושפר את המקומות שסימנתי: ",
  },
  en: {
    head: "Please apply these visual changes (positions in % of the screen width and height):",
    image: "The attached image shows the preview with my marks.",
    note: 'Note at {pos}{el}: "{text}"',
    shape: "Circled an area at {pos}{el}",
    stroke: "Drew at {pos}{el}",
    on: " on {el}",
    ask: "Fix and improve the places I marked: ",
  },
  ar: {
    head: "يرجى تطبيق هذه التغييرات المرئية (المواضع بالنسبة المئوية من عرض الشاشة وارتفاعها):",
    image: "تُظهر الصورة المرفقة المعاينة مع علاماتي.",
    note: 'ملاحظة عند {pos}{el}: "{text}"',
    shape: "حدّدت منطقة عند {pos}{el}",
    stroke: "رسمت عند {pos}{el}",
    on: " على {el}",
    ask: "أصلح وحسّن الأماكن التي حدّدتها: ",
  },
  ru: {
    head: "Пожалуйста, внеси эти визуальные изменения (положение в % от ширины и высоты экрана):",
    image: "На приложенном изображении превью с моими пометками.",
    note: "Заметка в {pos}{el}: «{text}»",
    shape: "Обвёл область в {pos}{el}",
    stroke: "Нарисовал в {pos}{el}",
    on: " на {el}",
    ask: "Исправь и улучши отмеченные места: ",
  },
  es: {
    head: "Por favor, aplica estos cambios visuales (posiciones en % del ancho y alto de la pantalla):",
    image: "La imagen adjunta muestra la vista previa con mis marcas.",
    note: 'Nota en {pos}{el}: "{text}"',
    shape: "Marqué una zona en {pos}{el}",
    stroke: "Dibujé en {pos}{el}",
    on: " sobre {el}",
    ask: "Corrige y mejora los lugares que marqué: ",
  },
});

const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/**
 * The request for Cravio, in the person's language: one numbered line per annotation with its
 * position and, when the preview told us, the element under it.
 */
export function describeAnnotations(
  list: Annotation[],
  elements: (string | null | undefined)[],
  lang: Lang,
  opts: { image?: boolean } = {},
): string {
  const c = COPY[lang] ?? COPY.en;
  const lines = list.map((a, i) => {
    const [x, y] = anchorOf(a);
    const pos = `(x ${Math.round(x * 100)}%, y ${Math.round(y * 100)}%)`;
    const el = elements[i] ? fill(c.on, { el: String(elements[i]).slice(0, 80) }) : "";
    const template = a.kind === "note" ? c.note : a.kind === "shape" ? c.shape : c.stroke;
    const text = a.kind === "note" ? a.text.trim().replace(/\s+/g, " ").slice(0, 300) : "";
    return `${i + 1}. ${fill(template, { pos, el, text })}`;
  });
  return `${c.head}\n${lines.join("\n")}\n${opts.image ? `${c.image}\n` : ""}${c.ask}`;
}
