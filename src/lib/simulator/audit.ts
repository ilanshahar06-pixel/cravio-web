import type { Lang } from "@/lib/i18n";
import type { SimReport } from "./hook";
import { localized } from "@/lib/langs";
import { langDir, toLang } from "@/lib/langs";

export type AuditCheckId =
  | "viewport"
  | "title"
  | "lang"
  | "errors"
  | "overflow"
  | "targets"
  | "alt"
  | "size"
  | "insecure"
  | "scripts"
  | "fps"
  | "interactive"
  | "description"
  | "contrast"
  | "headings"
  | "labels"
  | "loops"
  | "fontsize"
  /** Keyboard/canvas games playable by touch (used by the pre-publish quality check). */
  | "touch";

export type AuditCheck = { id: AuditCheckId; ok: boolean; weight: number; detail?: string };
export type Audit = { score: number; checks: AuditCheck[] };

const W: Record<AuditCheckId, number> = {
  errors: 20,
  interactive: 10,
  overflow: 10,
  viewport: 10,
  fps: 8,
  targets: 8,
  size: 8,
  title: 6,
  insecure: 6,
  scripts: 5,
  lang: 3,
  alt: 3,
  description: 3,
  contrast: 6,
  headings: 3,
  labels: 4,
  loops: 8,
  fontsize: 4,
  touch: 6,
};

/** The four areas of the score. */
export const AUDIT_AREAS = ["speed", "mobile", "a11y", "stability"] as const;
export type AuditArea = (typeof AUDIT_AREAS)[number];
export const AREA_OF: Record<AuditCheckId, AuditArea> = {
  size: "speed",
  scripts: "speed",
  fps: "speed",
  viewport: "mobile",
  overflow: "mobile",
  targets: "mobile",
  fontsize: "mobile",
  touch: "mobile",
  contrast: "a11y",
  alt: "a11y",
  lang: "a11y",
  title: "a11y",
  headings: "a11y",
  labels: "a11y",
  errors: "stability",
  loops: "stability",
  insecure: "stability",
  interactive: "stability",
  description: "stability",
};

/** Score (0–100) of each area; an area with no checks yet counts as full. */
export function areaScores(audit: Audit): Record<AuditArea, number> {
  const out = {} as Record<AuditArea, number>;
  for (const a of AUDIT_AREAS) {
    const cs = audit.checks.filter((c) => AREA_OF[c.id] === a);
    const total = cs.reduce((n, c) => n + c.weight, 0);
    out[a] = total ? Math.round((cs.reduce((n, c) => n + (c.ok ? c.weight : 0), 0) / total) * 100) : 100;
  }
  return out;
}

/** Neon colour band of a score: green from 90, yellow 70–89, red below 70. */
export const scoreBand = (s: number): "green" | "yellow" | "red" => (s >= 90 ? "green" : s >= 70 ? "yellow" : "red");

// ---- Colour contrast (WCAG) ----
function hexToRgb(h: string): [number, number, number] | null {
  let x = h.replace("#", "");
  if (x.length === 3 || x.length === 4) x = [...x.slice(0, 3)].map((c) => c + c).join("");
  if (x.length !== 6 && x.length !== 8) return null;
  const n = parseInt(x.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : null;
}
function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** WCAG contrast ratio of two hex colours (1–21), or null if either can't be read. */
export function contrastRatio(a: string, b: string): number | null {
  const x = hexToRgb(a), y = hexToRgb(b);
  if (!x || !y) return null;
  const [l1, l2] = [luminance(x), luminance(y)].sort((p, q) => q - p) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}
/** CSS rules that set both a text colour and a solid background with too little contrast (< 3:1). */
export function lowContrastRules(code: string): { selector: string; ratio: number }[] {
  const out: { selector: string; ratio: number }[] = [];
  const css = (code.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) ?? []).join("\n");
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) {
    const body = m[2]!;
    const fg = /(?:^|;)\s*color\s*:\s*(#[0-9a-f]{3,8})\b/i.exec(body)?.[1];
    const bg = /background(?:-color)?\s*:\s*(#[0-9a-f]{3,8})\b/i.exec(body)?.[1];
    if (!fg || !bg) continue;
    const r = contrastRatio(fg, bg);
    if (r !== null && r < 3) out.push({ selector: m[1]!.trim().slice(0, 60), ratio: Math.round(r * 10) / 10 });
  }
  return out;
}

/** Loops that never end on their own (while(true) / for(;;) with no break or return close by). */
export function endlessLoops(code: string): number {
  const scripts = (code.match(/<script[^>]*>([\s\S]*?)<\/script>/gi) ?? []).join("\n");
  let n = 0;
  const re = /\b(?:while\s*\(\s*(?:true|1|!0)\s*\)|for\s*\(\s*;\s*;\s*\))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(scripts))) {
    const after = scripts.slice(m.index, m.index + 600);
    if (!/\b(?:break|return|throw)\b|await\b/.test(after)) n++;
  }
  return n;
}

/** Inputs without a label, aria-label, title or placeholder. */
export function unlabeledInputs(code: string): number {
  const ids = new Set([...code.matchAll(/<label[^>]+for=["']([^"']+)["']/gi)].map((m) => m[1]));
  let n = 0;
  for (const m of code.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
    const a = m[2]!;
    if (/type=["']?(hidden|submit|button|reset|image)/i.test(a)) continue;
    if (/aria-label|aria-labelledby|placeholder=|title=/i.test(a)) continue;
    const id = /\bid=["']([^"']+)["']/i.exec(a)?.[1];
    if (id && ids.has(id)) continue;
    n++;
  }
  return n;
}

/** Speed & quality score (0–100) from the code alone, plus the playtest when there is one. */
export function auditCreation(code: string, sim: SimReport | null): Audit {
  const head = code.slice(0, 20_000);
  const bytes = new TextEncoder().encode(code).length;
  const externalScripts = (code.match(/<script[^>]+src=["']https?:/gi) ?? []).length;
  const insecure = (code.match(/\b(?:src|href)=["']http:\/\//gi) ?? []).length;
  const checks: AuditCheck[] = [
    { id: "viewport", ok: /<meta[^>]+name=["']viewport["']/i.test(head), weight: W.viewport },
    { id: "title", ok: /<title>[^<]{2,}<\/title>/i.test(head), weight: W.title },
    { id: "lang", ok: /<html[^>]+lang=["'][a-z]{2}/i.test(head), weight: W.lang },
    {
      id: "description",
      ok: /<meta[^>]+name=["']description["']/i.test(head),
      weight: W.description,
    },
    { id: "size", ok: bytes < 350_000, weight: W.size, detail: `${Math.round(bytes / 1024)} KB` },
    {
      id: "insecure",
      ok: insecure === 0,
      weight: W.insecure,
      detail: insecure ? String(insecure) : undefined,
    },
    { id: "scripts", ok: externalScripts <= 3, weight: W.scripts, detail: String(externalScripts) },
  ];
  const low = lowContrastRules(code);
  const loops = endlessLoops(code);
  const unlabeled = unlabeledInputs(code);
  const tiny = [...code.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)].filter((m) => Number(m[1]) < 11).length;
  checks.push(
    { id: "contrast", ok: low.length === 0, weight: W.contrast, detail: low.length ? `${low[0]!.ratio}:1` : undefined },
    { id: "headings", ok: /<h1[\s>]/i.test(code) || !/<h[2-6][\s>]/i.test(code), weight: W.headings },
    { id: "labels", ok: unlabeled === 0, weight: W.labels, detail: unlabeled ? String(unlabeled) : undefined },
    { id: "loops", ok: loops === 0, weight: W.loops, detail: loops ? String(loops) : undefined },
    { id: "fontsize", ok: tiny === 0, weight: W.fontsize, detail: tiny ? String(tiny) : undefined },
  );
  if (sim) {
    checks.push(
      { id: "errors", ok: sim.errors.length === 0, weight: W.errors, detail: sim.errors[0] },
      { id: "overflow", ok: !sim.overflowX, weight: W.overflow },
      {
        id: "targets",
        ok: sim.smallTargets <= 1,
        weight: W.targets,
        detail: String(sim.smallTargets),
      },
      { id: "alt", ok: sim.imagesNoAlt === 0, weight: W.alt, detail: String(sim.imagesNoAlt) },
      { id: "fps", ok: sim.fps >= 45, weight: W.fps, detail: `${sim.fps} fps` },
      {
        id: "interactive",
        ok: sim.buttons + sim.inputs + sim.canvases === 0 || sim.reacted > 0 || sim.keysReacted,
        weight: W.interactive,
        detail: `${sim.reacted}/${sim.clicked}`,
      },
    );
  }
  const total = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.reduce((n, c) => n + (c.ok ? c.weight : 0), 0);
  return { score: total ? Math.round((got / total) * 100) : 0, checks };
}

/** What the free auto-fix is asked to repair (English, for the model). */
const FIX: Record<AuditCheckId, string> = {
  viewport: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
  title: "Add a short, descriptive <title>.",
  lang: "Set the lang attribute on <html> to the page's language (and dir=rtl for Hebrew/Arabic).",
  description: 'Add <meta name="description"> and Open Graph title/description tags.',
  size: "Reduce page weight: remove unused code and very large inline data.",
  insecure: "Load every resource over https:// (no http:// links).",
  scripts: "Use fewer external scripts; drop libraries that are not needed.",
  errors: "Fix the JavaScript errors so the console is clean.",
  overflow: "Nothing should overflow the screen width on a 390px phone (no horizontal scrolling).",
  targets: "Make every button and input at least 44×44 px for fingers.",
  alt: "Give every <img> a meaningful alt text.",
  fps: "Make animation smooth (60 fps): use requestAnimationFrame, avoid layout work every frame.",
  interactive: "Make sure buttons and keys actually do something visible when used.",
  contrast: "Raise colour contrast so all text is easy to read (at least 4.5:1 for body text).",
  headings: "Use one <h1> for the main title and keep heading levels in order.",
  labels: "Give every input, select and textarea a visible <label> or an aria-label.",
  loops: "Remove endless loops (while(true)/for(;;)); drive repeated work with requestAnimationFrame or timers.",
  fontsize: "No text smaller than 12px; inputs at least 16px so phones don't zoom in.",
  touch: "Make the game fully playable by touch on phones: add touchstart/pointerdown handlers or on-screen buttons for every keyboard control.",
};

export const AUDIT_FIX_HEADER = "Raise the speed & quality score to 100 without changing the design or features. Fix exactly these issues:";

/**
 * The server rebuilds an audit-fix request from the known issue lines only (so the free fix can't
 * carry any other request). Returns null if the text is not an audit fix.
 */
export function cleanAuditFixPrompt(text: string): string | null {
  const lines = text.split("\n");
  if (lines[0]?.trim() !== AUDIT_FIX_HEADER) return null;
  const known = Object.values(FIX);
  const out: string[] = [];
  for (const raw of lines.slice(1)) {
    const l = raw.trim();
    if (!l) continue;
    if (!l.startsWith("- ")) return null;
    const body = l.slice(2);
    const hit = known.find((k) => body === k || body.startsWith(`${k} (`));
    if (!hit) return null;
    const detail = hit === FIX.errors ? body.slice(hit.length).trim().replace(/^\(|\)$/g, "").slice(0, 200) : "";
    out.push(`- ${hit}${detail ? ` (${detail.replace(/[\n\r]/g, " ")})` : ""}`);
  }
  return out.length ? `${AUDIT_FIX_HEADER}\n${[...new Set(out)].join("\n")}` : null;
}

// ---- The instant, free fixer: repairs what can be fixed without AI ----
const SAFETY_CSS = `<style id="cravio-quality">html{-webkit-text-size-adjust:100%;text-size-adjust:100%}img,video,canvas,svg{max-width:100%;height:auto}body{overflow-wrap:anywhere}input,select,textarea{font-size:max(16px,1em)}@media (pointer:coarse){button,[role=button],input[type=button],input[type=submit],a.btn{min-height:44px;min-width:44px}}:focus-visible{outline:2px solid #a855f7;outline-offset:2px}</style>`;

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

/**
 * Fixes on the device, for free: viewport, title, language and direction, description, https,
 * missing alt and labels, tiny fonts, touch targets and wide media. Returns the new code and what changed.
 */
export function instantFix(code: string, lang: Lang | string = "en"): { code: string; fixed: AuditCheckId[] } {
  let c = code;
  const fixed = new Set<AuditCheckId>();
  if (!/<html[\s>]/i.test(c)) c = `<!DOCTYPE html>\n<html>\n<head></head>\n<body>\n${c}\n</body>\n</html>`;
  if (!/<head[\s>]/i.test(c)) c = c.replace(/<html([^>]*)>/i, "<html$1>\n<head></head>");
  const addHead = (html: string) => {
    c = c.replace(/<head([^>]*)>/i, (m) => `${m}\n${html}`);
  };
  if (!/<meta[^>]+name=["']viewport["']/i.test(c)) {
    addHead('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
    fixed.add("viewport");
  }
  if (!/<meta[^>]+charset/i.test(c)) addHead('<meta charset="utf-8">');
  if (!/<title>[^<]{2,}<\/title>/i.test(c)) {
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(c)?.[1]?.replace(/<[^>]+>/g, "").trim();
    const title = escapeHtml((h1 || "Made with Cravio").slice(0, 60));
    if (/<title>\s*<\/title>/i.test(c)) c = c.replace(/<title>\s*<\/title>/i, `<title>${title}</title>`);
    else addHead(`<title>${title}</title>`);
    fixed.add("title");
  }
  if (!/<meta[^>]+name=["']description["']/i.test(c)) {
    const title = /<title>([^<]*)<\/title>/i.exec(c)?.[1] ?? "Made with Cravio";
    addHead(`<meta name="description" content="${escapeHtml(`${title} – made with Cravio AI`)}">`);
    fixed.add("description");
  }
  if (!/<html[^>]+lang=["'][a-z]{2}/i.test(c)) {
    const l = toLang(lang);
    const d = langDir(l) === "rtl" ? ' dir="rtl"' : "";
    c = c.replace(/<html([^>]*)>/i, (_m, a: string) => `<html lang="${l}"${/\bdir=/i.test(a) ? "" : d}${a}>`);
    fixed.add("lang");
  }
  const before = c;
  c = c.replace(/\b(src|href)=(["'])http:\/\//gi, "$1=$2https://");
  if (c !== before) fixed.add("insecure");
  const altBefore = c;
  c = c.replace(/<img\b(?![^>]*\balt=)([^>]*)>/gi, '<img alt=""$1>');
  if (c !== altBefore) fixed.add("alt");
  const labelBefore = c;
  const ids = new Set([...c.matchAll(/<label[^>]+for=["']([^"']+)["']/gi)].map((m) => m[1]));
  c = c.replace(/<(input|select|textarea)\b([^>]*)>/gi, (m, tag: string, a: string) => {
    if (/type=["']?(hidden|submit|button|reset|image)/i.test(a) || /aria-label|aria-labelledby|placeholder=|title=/i.test(a)) return m;
    const id = /\bid=["']([^"']+)["']/i.exec(a)?.[1];
    if (id && ids.has(id)) return m;
    const name = /\bname=["']([^"']+)["']/i.exec(a)?.[1] ?? id ?? /type=["']?(\w+)/i.exec(a)?.[1] ?? tag;
    return `<${tag} aria-label="${escapeHtml(name.replace(/[-_]/g, " "))}"${a}>`;
  });
  if (c !== labelBefore) fixed.add("labels");
  const fontBefore = c;
  c = c.replace(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi, (m, v: string) => (Number(v) < 11 ? "font-size:12px" : m));
  if (c !== fontBefore) fixed.add("fontsize");
  if (!c.includes('id="cravio-quality"')) {
    c = /<\/head>/i.test(c) ? c.replace(/<\/head>/i, `${SAFETY_CSS}\n</head>`) : c;
    fixed.add("targets");
    fixed.add("overflow");
  }
  return { code: c, fixed: [...fixed] };
}

/** Checks the free fixer can't repair; these go to the AI fix. */
export const NEEDS_AI: AuditCheckId[] = ["errors", "fps", "interactive", "contrast", "headings", "loops", "size", "scripts"];

export function auditFixPrompt(audit: Audit): string {
  const bad = audit.checks.filter((c) => !c.ok);
  return `${AUDIT_FIX_HEADER}\n${bad
    .map((c) => `- ${FIX[c.id]}${c.detail && c.id === "errors" ? ` (${c.detail})` : ""}`)
    .join("\n")}`;
}

type ReviewCopy = {
  hello: string;
  good: string;
  errors: (n: number) => string;
  clicked: (r: number, c: number) => string;
  keys: string;
  overflow: string;
  small: (n: number) => string;
  fps: (f: number) => string;
  slow: (ms: number) => string;
  score: (s: number) => string;
  nothing: string;
};

const R: Record<Lang, ReviewCopy> = localized({
  he: {
    hello: "🤖 **שחקן הבדיקה של קרביו** שיחק עכשיו ביצירה בטלפון וירטואלי:",
    good: "הכל עבד חלק – כל הכבוד! 🎉",
    errors: (n) => `🐞 נמצאו ${n} שגיאות בקונסול – אפשר לתקן אותן בלחיצה.`,
    clicked: (r, c) => `👆 לחצתי על ${c} כפתורים, ${r} מהם הגיבו.`,
    keys: "⌨️ החצים והרווח עובדים.",
    overflow: "↔️ משהו בעמוד רחב מהמסך בטלפון.",
    small: (n) => `👌 ${n} כפתורים קטנים מדי לאצבע.`,
    fps: (f) => `🎞️ האנימציה רצה ב-${f} פריימים לשנייה.`,
    slow: (ms) => `⏱️ הטעינה לקחה ${(ms / 1000).toFixed(1)} שניות.`,
    score: (s) => `ציון מהירות ואיכות: **${s}/100**`,
    nothing: "לא מצאתי כפתורים או שדות ללחוץ עליהם.",
  },
  en: {
    hello: "🤖 **Cravio's test player** just played your creation on a virtual phone:",
    good: "Everything ran smoothly – nice work! 🎉",
    errors: (n) => `🐞 Found ${n} console error(s) – you can fix them in one tap.`,
    clicked: (r, c) => `👆 I tapped ${c} buttons and ${r} responded.`,
    keys: "⌨️ Arrow keys and space work.",
    overflow: "↔️ Something is wider than a phone screen.",
    small: (n) => `👌 ${n} button(s) are too small for a finger.`,
    fps: (f) => `🎞️ Animation runs at ${f} fps.`,
    slow: (ms) => `⏱️ Loading took ${(ms / 1000).toFixed(1)} s.`,
    score: (s) => `Speed & quality score: **${s}/100**`,
    nothing: "I didn't find buttons or fields to try.",
  },
  ar: {
    hello: "🤖 **لاعب الاختبار في Cravio** جرّب عملك الآن على هاتف افتراضي:",
    good: "كل شيء عمل بسلاسة – أحسنت! 🎉",
    errors: (n) => `🐞 وُجدت ${n} أخطاء في الكونسول – يمكن إصلاحها بلمسة.`,
    clicked: (r, c) => `👆 ضغطت على ${c} أزرار واستجاب ${r} منها.`,
    keys: "⌨️ الأسهم والمسافة تعمل.",
    overflow: "↔️ هناك عنصر أعرض من شاشة الهاتف.",
    small: (n) => `👌 ${n} أزرار صغيرة جدًا للإصبع.`,
    fps: (f) => `🎞️ الرسوم تعمل بـ ${f} إطارًا في الثانية.`,
    slow: (ms) => `⏱️ استغرق التحميل ${(ms / 1000).toFixed(1)} ثانية.`,
    score: (s) => `درجة السرعة والجودة: **${s}/100**`,
    nothing: "لم أجد أزرارًا أو حقولًا لتجربتها.",
  },
  ru: {
    hello: "🤖 **Тестовый игрок Cravio** только что поиграл в вашу работу на виртуальном телефоне:",
    good: "Всё работает гладко – отлично! 🎉",
    errors: (n) => `🐞 Найдено ошибок в консоли: ${n} – их можно исправить одним касанием.`,
    clicked: (r, c) => `👆 Нажал ${c} кнопок, отреагировали ${r}.`,
    keys: "⌨️ Стрелки и пробел работают.",
    overflow: "↔️ Что-то шире экрана телефона.",
    small: (n) => `👌 Слишком маленьких кнопок: ${n}.`,
    fps: (f) => `🎞️ Анимация: ${f} кадров в секунду.`,
    slow: (ms) => `⏱️ Загрузка заняла ${(ms / 1000).toFixed(1)} с.`,
    score: (s) => `Оценка скорости и качества: **${s}/100**`,
    nothing: "Не нашёл кнопок или полей для проверки.",
  },
  es: {
    hello: "🤖 **El jugador de prueba de Cravio** acaba de probar tu creación en un móvil virtual:",
    good: "Todo funcionó sin problemas, ¡buen trabajo! 🎉",
    errors: (n) => `🐞 Encontré ${n} error(es) en la consola: puedes arreglarlos con un toque.`,
    clicked: (r, c) => `👆 Pulsé ${c} botones y ${r} respondieron.`,
    keys: "⌨️ Las flechas y el espacio funcionan.",
    overflow: "↔️ Algo es más ancho que la pantalla del móvil.",
    small: (n) => `👌 ${n} botón(es) demasiado pequeños para un dedo.`,
    fps: (f) => `🎞️ La animación va a ${f} fps.`,
    slow: (ms) => `⏱️ La carga tardó ${(ms / 1000).toFixed(1)} s.`,
    score: (s) => `Puntuación de velocidad y calidad: **${s}/100**`,
    nothing: "No encontré botones ni campos para probar.",
  },
});

/** A friendly playtest review for the Advisory chat. */
export function simReview(sim: SimReport, audit: Audit, lang: Lang): string {
  const c = R[lang];
  const lines = [c.hello];
  if (sim.errors.length) lines.push(c.errors(sim.errors.length));
  if (sim.clicked) lines.push(c.clicked(sim.reacted, sim.clicked));
  else if (!sim.canvases && !sim.inputs) lines.push(c.nothing);
  if (sim.keysReacted && sim.canvases) lines.push(c.keys);
  if (sim.overflowX) lines.push(c.overflow);
  if (sim.smallTargets > 1) lines.push(c.small(sim.smallTargets));
  if (sim.canvases) lines.push(c.fps(sim.fps));
  if (sim.loadMs > 2500) lines.push(c.slow(sim.loadMs));
  if (!sim.errors.length && !sim.overflowX && sim.smallTargets <= 1) lines.push(c.good);
  lines.push(c.score(audit.score));
  return lines.join("\n");
}
