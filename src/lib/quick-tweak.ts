// Quick Tweak: small, safe changes to a creation without the AI and without credits — the title,
// the accent color and a size scale. Pure: the builder previews with it and the server applies the
// very same settings to the saved code (it never accepts code from the browser).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const TWEAK_SCALES = ["compact", "normal", "comfortable"] as const;
export type TweakScale = (typeof TWEAK_SCALES)[number];

/** What a person chose. Empty fields leave that part of the creation as it is. */
export type QuickTweaks = { title?: string; accent?: string; scale?: TweakScale };

/** Accent presets in Cravio's style. */
export const ACCENT_PRESETS = ["#a855f7", "#22d3ee", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#ef4444"] as const;

export const TITLE_MAX = 120;
const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(v: string): boolean {
  return HEX.test(v);
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One clean line, at most 120 characters. */
export function cleanTitle(t: string): string {
  return t.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, TITLE_MAX);
}

/** The text of <title>, or "" when there is none. */
export function readTitle(code: string): string {
  const m = code.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1]!.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').trim() : "";
}

/**
 * Sets <title> (adding one to <head> when missing) and the main <h1>'s text — only when that h1
 * holds plain text, so markup and scripts inside it are never touched.
 */
export function setTitle(code: string, title: string): string {
  const t = cleanTitle(title);
  if (!t) return code;
  const safe = escapeHtml(t);
  let out = /<title[^>]*>[\s\S]*?<\/title>/i.test(code)
    ? code.replace(/(<title[^>]*>)[\s\S]*?(<\/title>)/i, (_m, a: string, b: string) => `${a}${safe}${b}`)
    : /<head[^>]*>/i.test(code)
      ? code.replace(/<head[^>]*>/i, (h) => `${h}<title>${safe}</title>`)
      : `<title>${safe}</title>${code}`;
  out = out.replace(/(<h1\b[^>]*>)([^<]*)(<\/h1>)/i, (m, a: string, inner: string, b: string) => (inner.trim() ? `${a}${safe}${b}` : m));
  return out;
}

function hexToRgb(h: string): [number, number, number] {
  const v = h.length === 4 ? h.slice(1).split("").map((c) => c + c).join("") : h.slice(1);
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

/** Saturation and lightness (0–1) of a hex color. */
function satLight(h: string): [number, number] {
  const [r, g, b] = hexToRgb(h).map((x) => x / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return [s, l];
}

const HEX_TOKEN = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi;

/** The six-digit, lower-case form of a hex color. */
export function normalizeHex(h: string): string {
  const v = h.toLowerCase();
  return v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v;
}

/**
 * The creation's leading color: a --primary/--accent/--brand style variable when there is one,
 * else the most used colorful hex (not greys, near-black or near-white). null when none.
 */
export function detectAccent(code: string): string | null {
  const v = code.match(/--(?:primary|accent|brand|main|theme|color-primary|primary-color|accent-color)\s*:\s*(#[0-9a-f]{3,6})\b/i);
  if (v && (v[1]!.length === 4 || v[1]!.length === 7)) return normalizeHex(v[1]!);
  const counts = new Map<string, number>();
  for (const m of code.matchAll(HEX_TOKEN)) {
    const h = normalizeHex(m[0]);
    const [s, l] = satLight(h);
    if (s < 0.35 || l < 0.18 || l > 0.85) continue;
    counts.set(h, (counts.get(h) ?? 0) + 1);
  }
  let best: string | null = null;
  let n = 0;
  for (const [h, c] of counts) if (c > n) [best, n] = [h, c];
  return best;
}

/**
 * Swaps the leading color for another everywhere it appears as a hex token (CSS, inline styles,
 * canvas fill strings). A color token is only ever replaced by another color token, so scripts keep
 * working. When the creation has no colorful accent, nothing changes.
 */
export function setAccent(code: string, color: string): string {
  if (!isHexColor(color)) return code;
  const from = detectAccent(code);
  const to = color.toLowerCase();
  if (!from || from === to) return code;
  return code.replace(HEX_TOKEN, (m) => (normalizeHex(m) === from ? to : m));
}

const SCALE_ID = "cravio-quick-scale";
const SCALE_ZOOM: Record<TweakScale, number> = { compact: 0.9, normal: 1, comfortable: 1.12 };

/**
 * Sets the overall size with one small style block (replacing the previous one). Pages scale as a
 * whole; games with a <canvas> keep their playfield and scale only buttons and fields, so taps and
 * the game's own coordinates stay right.
 */
export function setScale(code: string, scale: TweakScale): string {
  const clean = code.replace(new RegExp(`<style id="${SCALE_ID}">[\\s\\S]*?</style>`, "g"), "");
  if (scale === "normal") return clean;
  const z = SCALE_ZOOM[scale];
  const canvas = /<canvas[\s>]/i.test(clean) || /createElement\(\s*["']canvas["']\s*\)/i.test(clean);
  const rules = canvas
    ? `button,[role=button],input,select,textarea{zoom:${z}}`
    : `body{zoom:${z}}${scale === "comfortable" ? "button,[role=button],input,select{min-height:44px}" : ""}`;
  const tag = `<style id="${SCALE_ID}">${rules}</style>`;
  return /<\/head>/i.test(clean) ? clean.replace(/<\/head>/i, `${tag}</head>`) : `${tag}${clean}`;
}

/** The size a creation has now ("normal" when it was never scaled). */
export function readScale(code: string): TweakScale {
  const m = code.match(new RegExp(`<style id="${SCALE_ID}">[^<]*zoom:([0-9.]+)`));
  if (!m) return "normal";
  return Number(m[1]) < 1 ? "compact" : "comfortable";
}

/** Applies every chosen tweak, in a fixed order. The same code in gives the same code out. */
export function applyQuickTweaks(code: string, t: QuickTweaks): string {
  let out = code;
  if (t.title !== undefined && cleanTitle(t.title)) out = setTitle(out, t.title);
  if (t.accent && isHexColor(t.accent)) out = setAccent(out, t.accent);
  if (t.scale) out = setScale(out, t.scale);
  return out;
}

/** True when nothing was chosen that would change the code. */
export function isNoTweak(code: string, t: QuickTweaks): boolean {
  return applyQuickTweaks(code, t) === code;
}

// ---- Undo before saving ----
export type TweakHistory = { past: QuickTweaks[]; now: QuickTweaks };
export const TWEAK_HISTORY_MAX = 30;

export function startTweaks(): TweakHistory {
  return { past: [], now: {} };
}
export function pushTweak(h: TweakHistory, patch: QuickTweaks): TweakHistory {
  const now = { ...h.now, ...patch };
  if (JSON.stringify(now) === JSON.stringify(h.now)) return h;
  return { past: [...h.past, h.now].slice(-TWEAK_HISTORY_MAX), now };
}
export function undoTweak(h: TweakHistory): TweakHistory {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), now: h.past[h.past.length - 1]! };
}

export type QuickTweakCopy = {
  button: string;
  title: string;
  intro: string;
  name: string;
  accent: string;
  noAccent: string;
  custom: string;
  size: string;
  scales: Record<TweakScale, string>;
  undo: string;
  cancel: string;
  save: string;
  saved: string;
  nothing: string;
  error: string;
  free: string;
};

export const QUICK_TWEAK_COPY: Record<Lang, QuickTweakCopy> = localized({
  he: {
    button: "כוונון מהיר",
    title: "כוונון מהיר",
    intro: "שינויים קטנים מיד בתצוגה, בלי AI.",
    name: "כותרת היצירה",
    accent: "צבע מוביל",
    noAccent: "לא מצאנו צבע מוביל לשנות ביצירה הזו.",
    custom: "צבע אחר",
    size: "גודל",
    scales: { compact: "קומפקטי", normal: "רגיל", comfortable: "נוח" },
    undo: "חזור צעד",
    cancel: "סגור בלי לשמור",
    save: "שמירה",
    saved: "השינויים נשמרו",
    nothing: "אין שינויים לשמור",
    error: "לא הצלחנו לשמור. נסו שוב.",
    free: "חינם · בלי קרדיטים",
  },
  en: {
    button: "Quick Tweak",
    title: "Quick Tweak",
    intro: "Small changes, live in the preview, no AI.",
    name: "Creation title",
    accent: "Accent color",
    noAccent: "We couldn't find an accent color to change in this creation.",
    custom: "Other color",
    size: "Size",
    scales: { compact: "Compact", normal: "Normal", comfortable: "Comfortable" },
    undo: "Step back",
    cancel: "Close without saving",
    save: "Save",
    saved: "Changes saved",
    nothing: "Nothing to save",
    error: "Couldn't save. Try again.",
    free: "Free · no credits",
  },
  ar: {
    button: "تعديل سريع",
    title: "تعديل سريع",
    intro: "تغييرات صغيرة تظهر فورًا في المعاينة، بلا ذكاء اصطناعي.",
    name: "عنوان الإبداع",
    accent: "اللون الرئيسي",
    noAccent: "لم نجد لونًا رئيسيًا لتغييره في هذا الإبداع.",
    custom: "لون آخر",
    size: "الحجم",
    scales: { compact: "مضغوط", normal: "عادي", comfortable: "مريح" },
    undo: "خطوة للخلف",
    cancel: "إغلاق دون حفظ",
    save: "حفظ",
    saved: "تم حفظ التغييرات",
    nothing: "لا تغييرات للحفظ",
    error: "تعذّر الحفظ. حاول مجددًا.",
    free: "مجاني · بلا رصيد",
  },
  ru: {
    button: "Быстрая настройка",
    title: "Быстрая настройка",
    intro: "Небольшие правки сразу в превью, без ИИ.",
    name: "Название творения",
    accent: "Основной цвет",
    noAccent: "В этом творении не нашлось основного цвета для замены.",
    custom: "Другой цвет",
    size: "Размер",
    scales: { compact: "Компактно", normal: "Обычно", comfortable: "Крупно" },
    undo: "Шаг назад",
    cancel: "Закрыть без сохранения",
    save: "Сохранить",
    saved: "Изменения сохранены",
    nothing: "Нечего сохранять",
    error: "Не удалось сохранить. Попробуйте ещё раз.",
    free: "Бесплатно · без кредитов",
  },
  es: {
    button: "Ajuste rápido",
    title: "Ajuste rápido",
    intro: "Pequeños cambios, al instante en la vista previa, sin IA.",
    name: "Título de la creación",
    accent: "Color principal",
    noAccent: "No encontramos un color principal que cambiar en esta creación.",
    custom: "Otro color",
    size: "Tamaño",
    scales: { compact: "Compacto", normal: "Normal", comfortable: "Cómodo" },
    undo: "Paso atrás",
    cancel: "Cerrar sin guardar",
    save: "Guardar",
    saved: "Cambios guardados",
    nothing: "No hay cambios que guardar",
    error: "No se pudo guardar. Inténtalo de nuevo.",
    free: "Gratis · sin créditos",
  },
});
