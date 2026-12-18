import type { Lang } from "@/lib/i18n";
import type { SimReport } from "./hook";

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
  | "description";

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
};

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
};

export function auditFixPrompt(audit: Audit): string {
  const bad = audit.checks.filter((c) => !c.ok);
  return `Raise the speed & quality score to 100 without changing the design or features. Fix exactly these issues:\n${bad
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

const R: Record<Lang, ReviewCopy> = {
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
};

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
