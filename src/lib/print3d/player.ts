import { MESH_LIB } from "./mesh";
import { PRINT_RUNTIME } from "./runtime";
import {
  MAX_PRINT_TEXT,
  PRINT_DATA_ID,
  PRINT_MATERIALS,
  TEXT_SHAPES,
  type PrintMaterial,
  type PrintSpec,
} from "./spec";
import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
import { langDir } from "@/lib/langs";

export type PrintLang = Lang;

type Copy = {
  tag: string;
  auto: string;
  est: string;
  grams: string;
  material: string;
  materials: Record<PrintMaterial, string>;
  emboss: string;
  placeholder: string;
  apply: string;
  noText: string;
  download: string;
  ascii: string;
  hint: string;
  noGl: string;
  save: string;
  saving: string;
  saved: string;
  saveFailed: string;
};

const COPY: Record<PrintLang, Copy> = localized({
  he: {
    tag: "סטודיו הדפסת תלת-ממד",
    auto: "סיבוב אוטומטי",
    est: "זמן הדפסה משוער: {time}",
    grams: "{g} גרם PLA",
    material: "חומר",
    materials: { purple: "PLA סגול ניאון", black: "שחור מט", glow: "זוהר בחושך", gold: "זהב משי" },
    emboss: "✏️ טקסט בולט",
    placeholder: "שם או טקסט קצר",
    apply: "הוספה",
    noText: "לאגרטל אין טקסט בולט",
    download: "📥 הורד קובץ הדפסה STL",
    ascii: "STL טקסט (ASCII)",
    hint: "גררו לסיבוב · צביטה או גלגלת לזום",
    noGl: "התצוגה התלת-ממדית לא זמינה בדפדפן הזה, אבל אפשר להוריד את קובץ ה-STL.",
    save: "שמירה ביצירה",
    saving: "שומר…",
    saved: "נשמר ביצירה ✨",
    saveFailed: "השמירה נכשלה, נסו שוב",
  },
  en: {
    tag: "3D Print Studio",
    auto: "Auto-rotate",
    est: "Est. print: {time}",
    grams: "{g}g PLA",
    material: "Material",
    materials: {
      purple: "PLA Neon Purple",
      black: "Matte Black",
      glow: "Glow-in-the-dark",
      gold: "Silk Gold",
    },
    emboss: "✏️ Emboss text",
    placeholder: "A name or short text",
    apply: "Add",
    noText: "Vases have no raised text",
    download: "📥 Download STL print file",
    ascii: "ASCII STL",
    hint: "Drag to rotate · pinch or scroll to zoom",
    noGl: "3D preview isn't available in this browser, but the STL download works.",
    save: "Save to creation",
    saving: "Saving…",
    saved: "Saved to your creation ✨",
    saveFailed: "Couldn't save, please try again",
  },
  ar: {
    tag: "استوديو الطباعة ثلاثية الأبعاد",
    auto: "دوران تلقائي",
    est: "وقت الطباعة التقديري: {time}",
    grams: "{g} غ PLA",
    material: "الخامة",
    materials: {
      purple: "PLA بنفسجي نيون",
      black: "أسود مطفي",
      glow: "يتوهج في الظلام",
      gold: "ذهبي حريري",
    },
    emboss: "✏️ نص بارز",
    placeholder: "اسم أو نص قصير",
    apply: "إضافة",
    noText: "لا نص بارز على المزهرية",
    download: "📥 تنزيل ملف الطباعة STL",
    ascii: "STL نصي (ASCII)",
    hint: "اسحب للتدوير · قرّب بإصبعين أو بالعجلة",
    noGl: "العرض ثلاثي الأبعاد غير متاح في هذا المتصفح، لكن تنزيل STL يعمل.",
    save: "حفظ في الإبداع",
    saving: "جارٍ الحفظ…",
    saved: "تم الحفظ في إبداعك ✨",
    saveFailed: "تعذّر الحفظ، حاول مرة أخرى",
  },
  ru: {
    tag: "Студия 3D-печати",
    auto: "Автовращение",
    est: "Печать ≈ {time}",
    grams: "{g} г PLA",
    material: "Материал",
    materials: {
      purple: "PLA неон-фиолетовый",
      black: "Матовый чёрный",
      glow: "Светится в темноте",
      gold: "Шёлковое золото",
    },
    emboss: "✏️ Рельефный текст",
    placeholder: "Имя или короткий текст",
    apply: "Добавить",
    noText: "На вазе нет рельефного текста",
    download: "📥 Скачать STL для печати",
    ascii: "ASCII STL",
    hint: "Тяните для вращения · щипок или колесо для масштаба",
    noGl: "3D-просмотр недоступен в этом браузере, но STL скачать можно.",
    save: "Сохранить в творении",
    saving: "Сохраняем…",
    saved: "Сохранено в творении ✨",
    saveFailed: "Не удалось сохранить, попробуйте ещё раз",
  },
  es: {
    tag: "Estudio de impresión 3D",
    auto: "Rotación automática",
    est: "Impresión est.: {time}",
    grams: "{g} g PLA",
    material: "Material",
    materials: {
      purple: "PLA Morado Neón",
      black: "Negro Mate",
      glow: "Brilla en la oscuridad",
      gold: "Oro Seda",
    },
    emboss: "✏️ Texto en relieve",
    placeholder: "Un nombre o texto corto",
    apply: "Añadir",
    noText: "Los jarrones no llevan texto en relieve",
    download: "📥 Descargar archivo STL",
    ascii: "STL ASCII",
    hint: "Arrastra para girar · pellizca o usa la rueda para acercar",
    noGl: "La vista 3D no está disponible en este navegador, pero la descarga STL funciona.",
    save: "Guardar en la creación",
    saving: "Guardando…",
    saved: "Guardado en tu creación ✨",
    saveFailed: "No se pudo guardar, inténtalo de nuevo",
  },
});

export const printCopy = (lang: PrintLang) => COPY[lang] ?? COPY.en;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** JSON that is safe inside a <script> element. */
const scriptJson = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

const SWATCH: Record<PrintMaterial, string> = {
  purple: "radial-gradient(circle at 30% 30%,#e9d5ff,#a855f7 55%,#6b21a8)",
  black: "radial-gradient(circle at 30% 30%,#52525b,#1f1f24 60%,#09090b)",
  glow: "radial-gradient(circle at 30% 30%,#f0fff4,#a7f3c0 55%,#34d399)",
  gold: "radial-gradient(circle at 30% 30%,#fff3c4,#d6a63a 55%,#8a5a12)",
};

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{background:#05040a;color:#f5f3ff;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Rubik,Arial,sans-serif;overflow:hidden;-webkit-tap-highlight-color:transparent}
button,input{font:inherit;color:inherit}
button{cursor:pointer}
[hidden]{display:none!important}
#cp-app{position:relative;height:100%;background:radial-gradient(900px 520px at 50% 115%,rgba(168,85,247,.28),transparent 65%),radial-gradient(700px 420px at 100% -10%,rgba(34,211,238,.14),transparent 60%),#06050c}
#cp-canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;display:block}
#cp-canvas:active{cursor:grabbing}
.glass{background:rgba(18,13,31,.62);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 12px 40px rgba(0,0,0,.45)}
.cp-top{position:absolute;inset:12px 12px auto;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;pointer-events:none}
.cp-top>*{pointer-events:auto}
.cp-head{border-radius:18px;padding:10px 14px;max-width:min(560px,calc(100% - 64px))}
.cp-tag{font-size:11px;font-weight:700;letter-spacing:.04em;color:#c4b5fd;text-transform:uppercase}
.cp-title{font-size:clamp(17px,2.4vw,24px);font-weight:800;margin-top:2px;line-height:1.2;overflow-wrap:anywhere}
.cp-specs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.cp-chip{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;background:rgba(168,85,247,.16);border:1px solid rgba(168,85,247,.4);color:#ede9fe;white-space:nowrap}
.cp-chip.c{background:rgba(34,211,238,.12);border-color:rgba(34,211,238,.38);color:#cffafe}
.cp-icon{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-size:19px;border:1px solid rgba(255,255,255,.12);background:rgba(18,13,31,.62);backdrop-filter:blur(18px);transition:.2s}
.cp-icon[aria-pressed=true]{background:rgba(168,85,247,.32);border-color:rgba(192,132,252,.7);box-shadow:0 0 18px rgba(168,85,247,.6)}
.cp-tray{position:absolute;inset:auto 12px 12px;border-radius:22px;padding:10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}
.cp-group{display:flex;align-items:center;gap:6px}
.cp-label{font-size:11px;color:rgba(245,243,255,.55);font-weight:600}
.cp-sw{width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.14);transition:.2s}
.cp-sw[aria-checked=true]{border-color:#fff;box-shadow:0 0 0 3px rgba(168,85,247,.55),0 0 16px rgba(168,85,247,.7)}
#cp-mat-name{font-size:12px;font-weight:700;min-width:7.5em}
.cp-pill{min-height:40px;border-radius:999px;padding:0 14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);font-size:13px;font-weight:700;transition:.2s}
.cp-pill:hover:not(:disabled){border-color:rgba(34,211,238,.6);background:rgba(34,211,238,.12)}
.cp-pill:disabled{opacity:.45;cursor:not-allowed}
.cp-pill[aria-expanded=true]{border-color:rgba(192,132,252,.7);background:rgba(168,85,247,.2)}
#cp-text-form{display:flex;gap:6px;flex:1 1 220px}
#cp-text{flex:1;min-width:0;min-height:40px;border-radius:999px;border:1px solid rgba(192,132,252,.5);background:rgba(0,0,0,.35);padding:0 14px;font-size:16px;outline:none}
#cp-text:focus{box-shadow:0 0 14px rgba(168,85,247,.5)}
.cp-spacer{flex:1}
.cp-dl{display:flex;flex-direction:column;align-items:stretch;gap:3px}
#cp-stl{min-height:46px;border:0;border-radius:16px;padding:0 20px;font-size:15px;font-weight:800;color:#fff;background:linear-gradient(90deg,#a855f7,#d946ef);box-shadow:0 0 22px rgba(168,85,247,.75),0 0 46px rgba(217,70,239,.35);animation:cpglow 2.6s ease-in-out infinite}
#cp-stl:hover{filter:brightness(1.1)}
@keyframes cpglow{50%{box-shadow:0 0 30px rgba(168,85,247,.95),0 0 60px rgba(217,70,239,.5)}}
#cp-stl-ascii{background:none;border:0;font-size:11px;color:rgba(245,243,255,.55);text-decoration:underline;text-underline-offset:3px}
#cp-save{min-height:40px;border-radius:999px;padding:0 14px;border:1px solid rgba(52,211,153,.55);background:rgba(52,211,153,.14);color:#d1fae5;font-size:13px;font-weight:700}
#cp-hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:8px 14px;border-radius:999px;font-size:13px;color:rgba(245,243,255,.85);pointer-events:none;transition:opacity .8s}
#cp-hint.gone{opacity:0}
#cp-nogl{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);max-width:min(420px,90%);text-align:center;padding:14px 18px;border-radius:16px;font-size:14px}
@media (max-width:640px){.cp-tray{padding:8px;gap:8px}.cp-dl{flex:1 1 100%}#cp-stl{width:100%}#cp-mat-name{display:none}.cp-head{padding:8px 12px}}
@media (prefers-reduced-motion:reduce){#cp-stl{animation:none}}
`;

/** The 3D Print studio page for a model. */
export function renderPrintStudio({
  spec,
  lang,
  name,
}: {
  spec: PrintSpec;
  lang: PrintLang;
  name?: string;
}): string {
  const t = printCopy(lang);
  const dir = langDir(lang);
  const data = {
    v: 1,
    lang,
    model: spec,
    name: name || spec.title,
    maxText: MAX_PRINT_TEXT,
    textShapes: TEXT_SHAPES,
    t: {
      est: t.est,
      grams: t.grams,
      materials: t.materials,
      noText: t.noText,
      save: "💾 " + t.save,
      saving: t.saving,
    },
  };
  const swatches = PRINT_MATERIALS.map(
    (m) =>
      `<button type="button" class="cp-sw" role="radio" data-mat="${m}" aria-label="${escapeHtml(t.materials[m])}" title="${escapeHtml(t.materials[m])}" style="background:${SWATCH[m]}"></button>`,
  ).join("");
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${escapeHtml(spec.title)}</title>
<style>${CSS}</style>
</head>
<body>
<div id="cp-app">
  <canvas id="cp-canvas" aria-label="${escapeHtml(spec.title)}"></canvas>
  <div id="cp-hint" class="glass">${escapeHtml(t.hint)}</div>
  <div id="cp-nogl" class="glass" hidden>${escapeHtml(t.noGl)}</div>
  <div class="cp-top">
    <div class="cp-head glass">
      <div class="cp-tag">🖨️ ${escapeHtml(t.tag)}</div>
      <h1 class="cp-title">${escapeHtml(spec.title)}</h1>
      <div class="cp-specs" aria-live="polite">
        <span class="cp-chip" dir="ltr">📏 <span id="cp-dims"></span></span>
        <span class="cp-chip c">⏱️ <span id="cp-est"></span></span>
        <span class="cp-chip c">⚖️ <span id="cp-grams"></span></span>
      </div>
    </div>
    <button type="button" id="cp-auto" class="cp-icon" aria-pressed="true" aria-label="${escapeHtml(t.auto)}" title="${escapeHtml(t.auto)}">🔄</button>
  </div>
  <div class="cp-tray glass">
    <div class="cp-group" role="radiogroup" aria-label="${escapeHtml(t.material)}">
      <span class="cp-label">🎨</span>${swatches}<span id="cp-mat-name"></span>
    </div>
    <button type="button" id="cp-emboss" class="cp-pill" aria-expanded="false">${escapeHtml(t.emboss)}</button>
    <form id="cp-text-form" hidden>
      <input id="cp-text" dir="auto" autocomplete="off" placeholder="${escapeHtml(t.placeholder)}" aria-label="${escapeHtml(t.placeholder)}">
      <button type="submit" class="cp-pill">${escapeHtml(t.apply)}</button>
    </form>
    <button type="button" id="cp-save" hidden>💾 ${escapeHtml(t.save)}</button>
    <span class="cp-spacer"></span>
    <div class="cp-dl">
      <button type="button" id="cp-stl">${escapeHtml(t.download)}</button>
      <button type="button" id="cp-stl-ascii">${escapeHtml(t.ascii)}</button>
    </div>
  </div>
</div>
<script type="application/json" id="${PRINT_DATA_ID}">${scriptJson(data)}</script>
<script>${MESH_LIB}</script>
<script>${PRINT_RUNTIME}</script>
</body>
</html>`;
}
