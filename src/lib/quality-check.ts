// The one-click quality check before publishing: a short pass / warning / fail checklist built
// from the playtest (a hidden 390px phone frame) and the code, plus the fix prompt for what the
// AI can repair. Pure, browser- and Node-safe.

import type { SimReport } from "@/lib/simulator/hook";
import { auditFixPrompt, unlabeledInputs, type AuditCheck, type AuditCheckId } from "@/lib/simulator/audit";
import { localized } from "@/lib/langs";

export type QualityId = "blank" | "errors" | "buttons" | "labels" | "overflow" | "viewport" | "textSize" | "touch" | "cover";
export type QualityStatus = "pass" | "warn" | "fail";
export type QualityItem = { id: QualityId; status: QualityStatus; detail?: string };

export const QUALITY_IDS: QualityId[] = ["blank", "errors", "buttons", "labels", "overflow", "viewport", "textSize", "touch", "cover"];

// ---- Mobile readiness, from the code alone ----

/** Phone width the checks are made for. */
export const PHONE_WIDTH = 390;
/** Smallest readable text on a phone. */
export const MIN_TEXT_PX = 12;

/** How many places set text smaller than 12px: CSS font-size (px/rem/em) and Tailwind text-[Npx]. */
export function smallTextCount(code: string): number {
  let n = 0;
  for (const m of code.matchAll(/font-size\s*:\s*(\d*\.?\d+)\s*(px|rem|em)\b/gi)) {
    const v = Number(m[1]);
    const px = m[2]!.toLowerCase() === "px" ? v : v * 16;
    if (px > 0 && px < MIN_TEXT_PX) n++;
  }
  for (const m of code.matchAll(/\btext-\[(\d*\.?\d+)(px|rem)\]/g)) {
    const px = m[2] === "px" ? Number(m[1]) : Number(m[1]) * 16;
    if (px > 0 && px < MIN_TEXT_PX) n++;
  }
  return n;
}

/** A proper viewport tag: <meta name="viewport" content="width=device-width…">. */
export function hasMobileViewport(code: string): boolean {
  for (const m of code.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    if (/name\s*=\s*["']?viewport["']?/i.test(tag) && /content\s*=\s*["'][^"']*width\s*=\s*device-width/i.test(tag)) return true;
  }
  return false;
}

/**
 * The widest fixed width (width or min-width in px) above a phone's 390px in a CSS rule or inline
 * style that has no max-width to hold it in; null when there is none. Media query conditions and
 * max-width itself don't count.
 */
export function widestFixedWidth(code: string): number | null {
  const blocks: string[] = [];
  for (const m of code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) for (const b of m[1]!.matchAll(/\{([^{}]*)\}/g)) blocks.push(b[1]!);
  for (const m of code.matchAll(/\sstyle\s*=\s*"([^"]*)"|\sstyle\s*=\s*'([^']*)'/gi)) blocks.push(m[1] ?? m[2] ?? "");
  let widest: number | null = null;
  for (const body of blocks) {
    if (/max-width\s*:/i.test(body)) continue;
    for (const d of body.matchAll(/(?<![-\w])(?:min-)?width\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
      const w = Number(d[1]);
      if (w > PHONE_WIDTH && (widest === null || w > widest)) widest = w;
    }
  }
  return widest;
}

/**
 * Can a game be played on a phone? "na": not a keyboard/canvas creation; "ok": it handles touch,
 * pointer or click, or has on-screen buttons; "keyboardOnly": keys and nothing for fingers;
 * "canvasNoInput": a canvas with no input at all (maybe just an animation).
 */
export function touchReadiness(code: string): "na" | "ok" | "keyboardOnly" | "canvasNoInput" {
  const keyboard = /addEventListener\(\s*["']key(?:down|up|press)["']|\bonkey(?:down|up|press)\s*=/i.test(code);
  const canvas = /<canvas[\s>]/i.test(code) || /createElement\(\s*["']canvas["']\s*\)/i.test(code);
  if (!keyboard && !canvas) return "na";
  const touch = /["'](?:touchstart|touchend|touchmove|pointerdown|pointerup|pointermove|mousedown|mouseup|click)["']|\bon(?:touchstart|touchend|pointerdown|pointerup|mousedown|click)\s*=/i.test(code);
  const buttons = /<button[\s>]/i.test(code) || /createElement\(\s*["']button["']\s*\)/i.test(code);
  if (touch || buttons) return "ok";
  return keyboard ? "keyboardOnly" : "canvasNoInput";
}

/** The checklist. `sim` is null when the playtest could not run (then those checks are warnings). */
export function qualityChecklist(input: { code: string; sim: SimReport | null; hasCover: boolean }): QualityItem[] {
  const { code, sim, hasCover } = input;
  const items: QualityItem[] = [];
  const emptyCode = !/<body[\s>][\s\S]*\S[\s\S]*<\/body>/i.test(code) && code.trim().length < 40;
  if (!sim) {
    items.push({ id: "blank", status: emptyCode ? "fail" : "warn" });
    items.push({ id: "errors", status: "warn" });
    items.push({ id: "buttons", status: "warn" });
  } else {
    const blank = sim.textLength === 0 && sim.canvases === 0 && sim.buttons === 0 && sim.inputs === 0;
    items.push({ id: "blank", status: blank || emptyCode ? "fail" : "pass" });
    items.push({
      id: "errors",
      status: sim.errors.length ? "fail" : "pass",
      ...(sim.errors[0] ? { detail: sim.errors[0] } : {}),
    });
    const controls = sim.buttons + sim.inputs;
    const dead = sim.clicked > 0 && sim.reacted === 0 && !sim.keysReacted;
    const some = sim.clicked > 1 && sim.reacted > 0 && sim.reacted < sim.clicked / 2;
    items.push({
      id: "buttons",
      status: controls === 0 ? "pass" : dead ? "fail" : some ? "warn" : "pass",
      ...(sim.clicked ? { detail: `${sim.reacted}/${sim.clicked}` } : {}),
    });
  }
  const unlabeled = unlabeledInputs(code);
  items.push({ id: "labels", status: unlabeled ? "warn" : "pass", ...(unlabeled ? { detail: String(unlabeled) } : {}) });
  items.push({ id: "overflow", status: sim ? (sim.overflowX ? "fail" : "pass") : "warn" });
  // Mobile readiness from the code: a viewport tag, no fixed widths wider than a phone, readable
  // text, and games that work by touch.
  const wide = widestFixedWidth(code);
  items.push(
    !hasMobileViewport(code)
      ? { id: "viewport", status: "fail", detail: "missing" }
      : wide !== null
        ? { id: "viewport", status: "warn", detail: `${wide}px` }
        : { id: "viewport", status: "pass" },
  );
  const small = smallTextCount(code);
  items.push({ id: "textSize", status: small ? "warn" : "pass", ...(small ? { detail: String(small) } : {}) });
  const touch = touchReadiness(code);
  items.push(
    touch === "keyboardOnly"
      ? { id: "touch", status: "fail", detail: "keyboard" }
      : touch === "canvasNoInput"
        ? { id: "touch", status: "warn", detail: "canvas" }
        : { id: "touch", status: "pass" },
  );
  items.push({ id: "cover", status: hasCover ? "pass" : "warn" });
  return items;
}

/** 0-100: a pass counts fully, a warning half, a failure nothing. */
export function qualityScore(items: QualityItem[]): number {
  if (!items.length) return 0;
  const got = items.reduce((n, i) => n + (i.status === "pass" ? 1 : i.status === "warn" ? 0.5 : 0), 0);
  return Math.round((got / items.length) * 100);
}

/** "ready": nothing failed; "review": a failure that publishing anyway would show to players. */
export function qualityVerdict(items: QualityItem[]): "ready" | "review" {
  return items.some((i) => i.status === "fail") ? "review" : "ready";
}

/** Which issues the AI can repair (the cover is the creator's own choice). */
const AI_FIX: Partial<Record<QualityId, AuditCheckId>> = {
  blank: "errors",
  errors: "errors",
  buttons: "interactive",
  labels: "labels",
  overflow: "overflow",
  viewport: "viewport",
  textSize: "fontsize",
  touch: "touch",
};

/** What the auto-fix is asked to repair for an item (a too-wide layout is an overflow fix). */
function aiFixFor(i: QualityItem): AuditCheckId | undefined {
  if (i.id === "viewport" && i.status === "warn") return "overflow";
  return AI_FIX[i.id];
}

export function fixableIssues(items: QualityItem[]): QualityItem[] {
  return items.filter((i) => i.status !== "pass" && aiFixFor(i) && !(i.status === "warn" && i.id !== "labels" && !i.detail));
}

/**
 * The prompt for the free auto-fix pipeline (the audit's "fix to 100" format), or null when
 * nothing the AI can repair is wrong.
 */
export function qualityFixPrompt(items: QualityItem[]): string | null {
  const issues = fixableIssues(items);
  if (!issues.length) return null;
  const seen = new Set<AuditCheckId>();
  const checks: AuditCheck[] = [];
  for (const i of issues) {
    const id = aiFixFor(i)!;
    if (seen.has(id)) continue;
    seen.add(id);
    checks.push({ id, ok: false, weight: 1, ...(i.detail && id === "errors" ? { detail: i.detail } : {}) });
  }
  return auditFixPrompt({ score: 0, checks });
}

export type QualityCopy = {
  run: string;
  running: string;
  title: string;
  ready: string;
  review: string;
  fix: string;
  publishAnyway: string;
  rerun: string;
  failed: string;
  items: Record<QualityId, { label: string; pass: string; warn: string; fail: string }>;
};

export const QUALITY_COPY = localized<QualityCopy>({
  he: {
    run: "בדוק איכות לפני פרסום",
    running: "בודק את היצירה במסך של טלפון…",
    title: "בדיקת איכות",
    ready: "הכל נראה מעולה — מוכן לפרסום!",
    review: "נמצאו כמה דברים לתיקון לפני הפרסום",
    fix: "תקן אוטומטית",
    publishAnyway: "פרסם בכל זאת",
    rerun: "בדוק שוב",
    failed: "לא הצלחנו להריץ את הבדיקה. נסו שוב.",
    items: {
      blank: { label: "מסך לבן / ריק", pass: "היצירה מציגה תוכן", warn: "לא הצלחנו להריץ את היצירה לבדיקה", fail: "היצירה נטענת למסך ריק" },
      errors: { label: "שגיאות JavaScript", pass: "אין שגיאות", warn: "לא נבדק", fail: "נמצאה שגיאה בזמן ריצה" },
      buttons: { label: "כפתורים פעילים", pass: "הכפתורים מגיבים", warn: "חלק מהכפתורים לא מגיבים", fail: "הכפתורים לא עושים כלום" },
      labels: { label: "שדות עם תוויות", pass: "לכל השדות יש תווית", warn: "יש שדות בלי תווית", fail: "יש שדות בלי תווית" },
      overflow: { label: "מתאים לטלפון (390px)", pass: "אין גלילה הצידה", warn: "לא נבדק", fail: "התוכן חורג מרוחב המסך" },
      viewport: { label: "מוכן למסך טלפון", pass: "מוגדר נכון למסכי טלפון", warn: "יש רוחב קבוע רחב יותר ממסך טלפון", fail: "חסר תג viewport – בטלפון הכל ייראה זעיר" },
      textSize: { label: "טקסט קריא בטלפון", pass: "כל הטקסט בגודל 12px ומעלה", warn: "יש טקסט קטן מ-12px", fail: "יש טקסט קטן מ-12px" },
      touch: { label: "אפשר לשחק במגע", pass: "עובד במגע או שיש כפתורים על המסך", warn: "קנבס בלי שליטה במגע או בלחיצה", fail: "רק מקלדת – אי אפשר לשחק בטלפון" },
      cover: { label: "תמונת כריכה", pass: "יש כריכה מותאמת", warn: "מומלץ להעלות כריכה משלך", fail: "אין כריכה" },
    },
  },
  en: {
    run: "Run Quality Check",
    running: "Testing your creation on a phone screen…",
    title: "Quality check",
    ready: "Everything looks great — ready to publish!",
    review: "A few things to fix before publishing",
    fix: "Fix automatically",
    publishAnyway: "Publish anyway",
    rerun: "Check again",
    failed: "The check couldn't run. Please try again.",
    items: {
      blank: { label: "White / blank screen", pass: "Your creation shows content", warn: "We couldn't run it for testing", fail: "It loads to a blank screen" },
      errors: { label: "JavaScript errors", pass: "No errors", warn: "Not checked", fail: "A runtime error was found" },
      buttons: { label: "Working buttons", pass: "Buttons respond", warn: "Some buttons don't respond", fail: "Buttons don't do anything" },
      labels: { label: "Labeled inputs", pass: "Every field has a label", warn: "Some fields have no label", fail: "Some fields have no label" },
      overflow: { label: "Fits a phone (390px)", pass: "No sideways scrolling", warn: "Not checked", fail: "Content is wider than the screen" },
      viewport: { label: "Ready for phone screens", pass: "Set up for phone screens", warn: "A fixed width is wider than a phone screen", fail: "No viewport tag – phones will show everything tiny" },
      textSize: { label: "Readable text on phones", pass: "All text is at least 12px", warn: "Some text is smaller than 12px", fail: "Some text is smaller than 12px" },
      touch: { label: "Playable by touch", pass: "Works by touch or has on-screen buttons", warn: "A canvas with no touch or click controls", fail: "Keyboard only – it can't be played on a phone" },
      cover: { label: "Cover thumbnail", pass: "Custom cover set", warn: "Add your own cover for the Arcade", fail: "No cover" },
    },
  },
  ar: {
    run: "افحص الجودة قبل النشر",
    running: "نختبر إبداعك على شاشة هاتف…",
    title: "فحص الجودة",
    ready: "كل شيء يبدو رائعًا — جاهز للنشر!",
    review: "هناك بعض الأمور لإصلاحها قبل النشر",
    fix: "إصلاح تلقائي",
    publishAnyway: "انشر على أي حال",
    rerun: "افحص مجددًا",
    failed: "تعذّر تشغيل الفحص. حاول مرة أخرى.",
    items: {
      blank: { label: "شاشة بيضاء / فارغة", pass: "إبداعك يعرض محتوى", warn: "تعذّر تشغيله للاختبار", fail: "يُحمَّل إلى شاشة فارغة" },
      errors: { label: "أخطاء JavaScript", pass: "لا أخطاء", warn: "لم يُفحص", fail: "وُجد خطأ أثناء التشغيل" },
      buttons: { label: "أزرار تعمل", pass: "الأزرار تستجيب", warn: "بعض الأزرار لا تستجيب", fail: "الأزرار لا تفعل شيئًا" },
      labels: { label: "حقول بعناوين", pass: "لكل حقل عنوان", warn: "بعض الحقول بلا عنوان", fail: "بعض الحقول بلا عنوان" },
      overflow: { label: "يناسب الهاتف (390px)", pass: "لا تمرير جانبي", warn: "لم يُفحص", fail: "المحتوى أعرض من الشاشة" },
      viewport: { label: "جاهز لشاشات الهاتف", pass: "مضبوط لشاشات الهاتف", warn: "يوجد عرض ثابت أعرض من شاشة الهاتف", fail: "وسم viewport مفقود – سيظهر كل شيء صغيرًا جدًا على الهاتف" },
      textSize: { label: "نص مقروء على الهاتف", pass: "كل النص 12px أو أكبر", warn: "بعض النص أصغر من 12px", fail: "بعض النص أصغر من 12px" },
      touch: { label: "قابل للعب باللمس", pass: "يعمل باللمس أو فيه أزرار على الشاشة", warn: "لوحة رسم بلا تحكم باللمس أو النقر", fail: "لوحة المفاتيح فقط – لا يمكن اللعب على الهاتف" },
      cover: { label: "صورة الغلاف", pass: "غلاف مخصص", warn: "أضف غلافك الخاص للأركيد", fail: "لا غلاف" },
    },
  },
  ru: {
    run: "Проверить качество",
    running: "Проверяем ваше творение на экране телефона…",
    title: "Проверка качества",
    ready: "Всё отлично — можно публиковать!",
    review: "Есть что поправить перед публикацией",
    fix: "Исправить автоматически",
    publishAnyway: "Всё равно опубликовать",
    rerun: "Проверить снова",
    failed: "Не удалось запустить проверку. Попробуйте снова.",
    items: {
      blank: { label: "Белый / пустой экран", pass: "Творение показывает контент", warn: "Не удалось запустить для проверки", fail: "Открывается пустой экран" },
      errors: { label: "Ошибки JavaScript", pass: "Ошибок нет", warn: "Не проверено", fail: "Найдена ошибка выполнения" },
      buttons: { label: "Рабочие кнопки", pass: "Кнопки реагируют", warn: "Некоторые кнопки не реагируют", fail: "Кнопки ничего не делают" },
      labels: { label: "Подписи полей", pass: "У всех полей есть подписи", warn: "У некоторых полей нет подписи", fail: "У некоторых полей нет подписи" },
      overflow: { label: "Под телефон (390px)", pass: "Нет горизонтальной прокрутки", warn: "Не проверено", fail: "Контент шире экрана" },
      viewport: { label: "Готово для телефона", pass: "Настроено для экранов телефонов", warn: "Фиксированная ширина больше экрана телефона", fail: "Нет тега viewport — на телефоне всё будет крошечным" },
      textSize: { label: "Читаемый текст на телефоне", pass: "Весь текст не меньше 12px", warn: "Есть текст меньше 12px", fail: "Есть текст меньше 12px" },
      touch: { label: "Играется касанием", pass: "Работает касанием или есть экранные кнопки", warn: "Canvas без управления касанием или кликом", fail: "Только клавиатура — на телефоне не поиграть" },
      cover: { label: "Обложка", pass: "Своя обложка задана", warn: "Добавьте свою обложку для Аркады", fail: "Нет обложки" },
    },
  },
  es: {
    run: "Revisar calidad",
    running: "Probando tu creación en una pantalla de móvil…",
    title: "Revisión de calidad",
    ready: "Todo se ve genial — ¡lista para publicar!",
    review: "Hay algunas cosas que arreglar antes de publicar",
    fix: "Arreglar automáticamente",
    publishAnyway: "Publicar de todos modos",
    rerun: "Revisar de nuevo",
    failed: "No se pudo ejecutar la revisión. Inténtalo de nuevo.",
    items: {
      blank: { label: "Pantalla blanca / vacía", pass: "Tu creación muestra contenido", warn: "No pudimos ejecutarla para probarla", fail: "Carga una pantalla vacía" },
      errors: { label: "Errores de JavaScript", pass: "Sin errores", warn: "No revisado", fail: "Se encontró un error en ejecución" },
      buttons: { label: "Botones que funcionan", pass: "Los botones responden", warn: "Algunos botones no responden", fail: "Los botones no hacen nada" },
      labels: { label: "Campos con etiqueta", pass: "Todos los campos tienen etiqueta", warn: "Algunos campos no tienen etiqueta", fail: "Algunos campos no tienen etiqueta" },
      overflow: { label: "Cabe en un móvil (390px)", pass: "Sin desplazamiento lateral", warn: "No revisado", fail: "El contenido es más ancho que la pantalla" },
      viewport: { label: "Listo para móviles", pass: "Configurado para pantallas de móvil", warn: "Hay un ancho fijo mayor que la pantalla de un móvil", fail: "Falta la etiqueta viewport: en el móvil todo se verá diminuto" },
      textSize: { label: "Texto legible en móvil", pass: "Todo el texto mide al menos 12px", warn: "Hay texto de menos de 12px", fail: "Hay texto de menos de 12px" },
      touch: { label: "Se juega con el tacto", pass: "Funciona con el tacto o tiene botones en pantalla", warn: "Un canvas sin controles táctiles ni de clic", fail: "Solo teclado: no se puede jugar en el móvil" },
      cover: { label: "Portada", pass: "Portada propia", warn: "Añade tu propia portada para el Arcade", fail: "Sin portada" },
    },
  },
});
