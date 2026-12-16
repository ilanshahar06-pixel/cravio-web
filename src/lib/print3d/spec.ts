// Cravio 3D Print: a printable model as data. The AI picks a shape and its measurements; Cravio
// builds the mesh itself (see mesh.ts), so the STL is always watertight and ready to slice.

export const PRINT_SHAPES = ["keychain", "stand", "vase", "figurine", "gear"] as const;
export type PrintShape = (typeof PRINT_SHAPES)[number];
export const PRINT_MATERIALS = ["purple", "black", "glow", "gold"] as const;
export type PrintMaterial = (typeof PRINT_MATERIALS)[number];
export const FIGURINE_KINDS = ["cat", "bear", "bunny"] as const;

export type PrintParams = {
  width?: number;
  height?: number;
  thickness?: number;
  angle?: number;
  radius?: number;
  sides?: number;
  twist?: number;
  teeth?: number;
  hole?: number;
  kind?: (typeof FIGURINE_KINDS)[number];
};

export type PrintSpec = {
  title: string;
  shape: PrintShape;
  /** Raised text on the model ("" for none); vases have no text. */
  text: string;
  material: PrintMaterial;
  params: PrintParams;
  summary: string;
};

export const PRINT_DATA_ID = "cravio-print-data";
export const MAX_PRINT_TEXT = 16;

/** The measurements each shape uses, with their range in millimetres (or degrees, or a count). */
export const PARAM_RANGES: Record<
  PrintShape,
  Partial<Record<keyof PrintParams, [number, number]>>
> = {
  keychain: { width: [30, 90], height: [14, 40], thickness: [2, 6] },
  stand: { width: [50, 100], height: [50, 110], angle: [55, 80] },
  vase: { height: [60, 200], radius: [20, 60], sides: [5, 16], twist: [0, 180] },
  figurine: { height: [40, 120] },
  gear: { teeth: [8, 40], radius: [15, 60], thickness: [3, 15], hole: [0, 20] },
};

/** Shapes that can carry raised text. */
export const TEXT_SHAPES: PrintShape[] = ["keychain", "stand", "figurine", "gear"];

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** The model's JSON made safe: a known shape and material, measurements inside their ranges. */
export function sanitizePrintSpec(input: unknown): PrintSpec {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const shape = (PRINT_SHAPES as readonly string[]).includes(o.shape as string)
    ? (o.shape as PrintShape)
    : "keychain";
  const material = (PRINT_MATERIALS as readonly string[]).includes(o.material as string)
    ? (o.material as PrintMaterial)
    : "purple";
  const raw = (o.params && typeof o.params === "object" ? o.params : {}) as Record<string, unknown>;
  const params: PrintParams = {};
  for (const [key, [lo, hi]] of Object.entries(PARAM_RANGES[shape]) as [
    keyof PrintParams,
    [number, number],
  ][]) {
    const n = Number(raw[key]);
    if (raw[key] !== undefined && raw[key] !== null && Number.isFinite(n))
      (params as Record<string, number>)[key] = Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10;
  }
  if (shape === "figurine")
    params.kind = (FIGURINE_KINDS as readonly string[]).includes(raw.kind as string)
      ? (raw.kind as PrintParams["kind"])
      : "cat";
  return {
    title: str(o.title, 60) || "Cravio 3D",
    shape,
    text: TEXT_SHAPES.includes(shape) ? str(o.text, MAX_PRINT_TEXT) : "",
    material,
    params,
    summary: str(o.summary, 400),
  };
}

/** The model inside a page made by Cravio 3D Print, or null. */
export function readPrintSpec(html: string | null | undefined): PrintSpec | null {
  if (!html || !html.includes(PRINT_DATA_ID)) return null;
  const m = html.match(new RegExp(`<script[^>]+id="${PRINT_DATA_ID}"[^>]*>([\\s\\S]*?)</script>`));
  if (!m?.[1]) return null;
  try {
    return sanitizePrintSpec((JSON.parse(m[1]) as { model?: unknown }).model);
  } catch {
    return null;
  }
}

// Phrases that mean a physical, printable object. Hebrew ones may carry a one-letter prefix (ל, ב, ה…).
const PRINT_PHRASES = [
  "3d print",
  "3d printing",
  "3d printed",
  "3d printer",
  "3d printable",
  "stl",
  "3mf",
  "keychain",
  "key chain",
  "keyring",
  "key ring",
  "figurine",
  "phone stand",
  "phone holder",
  "gear wheel",
  "spur gear",
  "vase for printing",
  "הדפסת תלת",
  "הדפסה בתלת",
  "מדפסת תלת",
  "מודל תלת",
  "מחזיק מפתחות",
  "מחזיק לטלפון",
  "מעמד לטלפון",
  "מעמד טלפון",
  "פסלון",
  "גלגל שיניים",
  "אגרטל",
  "طباعة ثلاثية",
  "طابعة ثلاثية",
  "ميدالية مفاتيح",
  "حامل هاتف",
  "تمثال صغير",
  "3d печать",
  "3d печати",
  "3d принтер",
  "брелок",
  "фигурка",
  "подставка для телефона",
  "шестерня",
  "шестерёнка",
  "impresión 3d",
  "imprimir en 3d",
  "impresora 3d",
  "llavero",
  "figurita",
  "soporte para teléfono",
  "soporte de móvil",
  "engranaje",
];

const normalize = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[-‐–]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

const PHRASE_RES = PRINT_PHRASES.map((p) => {
  const words = normalize(p)
    .trim()
    .split(" ")
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(?:^|\\s)(?:[והלבשמכ]{1,2})?${words.join("\\s+")}(?=\\s|$)`, "u");
});

/** True when the request is for an object to 3D print (an STL, a keychain, a phone stand…). */
export function isPrintRequest(prompt: string): boolean {
  const text = normalize(prompt);
  return PHRASE_RES.some((re) => re.test(text));
}
