import { REEL_RUNTIME } from "./runtime";
import { downloadPolicy } from "../media/limits";
import { REEL_DATA_ID, reelTimeline, type ReelSpec } from "./spec";
import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
import { langDir } from "@/lib/langs";

export type ReelLang = Lang;

type Copy = {
  tag: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  fullscreen: string;
  download: string;
  exporting: string;
  noExport: string;
  loading: string;
  scenes: string;
  credits: string;
  seconds: string;
};

const COPY: Record<ReelLang, Copy> = localized({
  he: {
    tag: "סטודיו וידאו",
    play: "ניגון",
    pause: "השהיה",
    mute: "השתקה",
    unmute: "ביטול השתקה",
    fullscreen: "מסך מלא",
    download: "📥 הורדת הסרטון",
    exporting: "מקליט… {p}%",
    noExport: "את הצילומים האלה הדפדפן לא מאפשר להקליט. אפשר לצפות בהם כאן ולשתף את הקישור.",
    loading: "מכין צילומים קולנועיים… {n}/{m}",
    scenes: "סצנות",
    credits: "צילומים",
    seconds: "שנ׳",
  },
  en: {
    tag: "Video Studio",
    play: "Play",
    pause: "Pause",
    mute: "Mute",
    unmute: "Unmute",
    fullscreen: "Full screen",
    download: "📥 Download video",
    exporting: "Recording… {p}%",
    noExport: "The browser can't record this footage. You can watch it here and share the link.",
    loading: "Preparing cinematic shots… {n}/{m}",
    scenes: "Scenes",
    credits: "Footage",
    seconds: "s",
  },
  ar: {
    tag: "استوديو الفيديو",
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    mute: "كتم الصوت",
    unmute: "إلغاء الكتم",
    fullscreen: "ملء الشاشة",
    download: "📥 تنزيل الفيديو",
    exporting: "جارٍ التسجيل… {p}%",
    noExport: "لا يسمح المتصفح بتسجيل هذه اللقطات. يمكنك مشاهدتها هنا ومشاركة الرابط.",
    loading: "نجهّز لقطات سينمائية… {n}/{m}",
    scenes: "المشاهد",
    credits: "اللقطات",
    seconds: "ث",
  },
  ru: {
    tag: "Видеостудия",
    play: "Воспроизвести",
    pause: "Пауза",
    mute: "Без звука",
    unmute: "Включить звук",
    fullscreen: "Во весь экран",
    download: "📥 Скачать видео",
    exporting: "Запись… {p}%",
    noExport: "Браузер не может записать эти кадры. Их можно смотреть здесь и делиться ссылкой.",
    loading: "Готовим кинематографичные кадры… {n}/{m}",
    scenes: "Сцены",
    credits: "Видео",
    seconds: "с",
  },
  es: {
    tag: "Estudio de vídeo",
    play: "Reproducir",
    pause: "Pausa",
    mute: "Silenciar",
    unmute: "Activar sonido",
    fullscreen: "Pantalla completa",
    download: "📥 Descargar vídeo",
    exporting: "Grabando… {p}%",
    noExport:
      "El navegador no puede grabar estas imágenes. Puedes verlas aquí y compartir el enlace.",
    loading: "Preparando planos cinematográficos… {n}/{m}",
    scenes: "Escenas",
    credits: "Imágenes",
    seconds: "s",
  },
});

export const reelCopy = (lang: ReelLang) => COPY[lang] ?? COPY.en;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** JSON that is safe inside a <script> element. */
const scriptJson = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{color-scheme:dark;--acc:#a855f7}
html,body{background:#0c0714}
body{min-height:100vh;color:#f5f3ff;font-family:Rubik,"Noto Kufi Arabic",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;padding:16px 14px 32px;background:radial-gradient(1000px 520px at 50% -12%,rgba(168,85,247,.22),transparent 62%),radial-gradient(700px 420px at 100% 110%,rgba(34,211,238,.08),transparent 60%),#0c0714;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;cursor:pointer}
[hidden]{display:none!important}
.cr{max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
.glass{background:rgba(20,12,34,.62);border:1px solid rgba(255,255,255,.08);border-radius:20px;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:0 24px 60px -30px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.04)}
.cr-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.cr-brand{display:flex;align-items:center;gap:10px;min-width:0}
.cr-logo{flex-shrink:0;width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:16px;background:linear-gradient(135deg,#1f1235,#3b1d6b);border:1px solid rgba(168,85,247,.45);box-shadow:0 0 22px rgba(168,85,247,.45)}
.cr-tag{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#c4b5fd}
#cr-title{font-size:clamp(18px,3.2vw,24px);font-weight:800;line-height:1.15;overflow-wrap:anywhere}
.cr-chips{display:flex;gap:6px;flex-wrap:wrap}
.cr-chip{font-size:12px;padding:5px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:rgba(255,255,255,.75);font-variant-numeric:tabular-nums}
#cr-stagewrap{position:relative;margin:0 auto;width:100%;border-radius:18px;overflow:hidden;background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.07),0 30px 80px -30px rgba(168,85,247,.55),0 0 120px -50px rgba(34,211,238,.4)}
#cr-stage{display:block;width:100%;height:100%;cursor:pointer}
#cr-stagewrap:fullscreen{border-radius:0;display:grid;place-items:center;background:#000}
#cr-stagewrap:fullscreen #cr-stage{width:auto;height:auto;max-width:100vw;max-height:100vh}
#cr-bigplay{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(12,7,20,.45);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-size:28px;padding-inline-start:6px;box-shadow:0 0 40px rgba(168,85,247,.55);transition:transform .2s}
#cr-bigplay:hover{transform:scale(1.06)}
#cr-loading{position:absolute;top:14px;inset-inline-start:14px;display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;font-size:12px;background:rgba(12,7,20,.7);border:1px solid rgba(255,255,255,.1);pointer-events:none}
#cr-loading i{width:12px;height:12px;border-radius:50%;border:2px solid rgba(255,255,255,.25);border-top-color:#c084fc;animation:spin .9s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.cr-bar{display:flex;align-items:center;gap:12px;padding:10px 14px}
#cr-play{flex-shrink:0;width:46px;height:46px;border-radius:50%;border:0;font-size:15px;background:linear-gradient(135deg,#a855f7,#7c3aed);box-shadow:0 0 0 5px rgba(168,85,247,.14),0 0 24px rgba(168,85,247,.6)}
#cr-time{flex-shrink:0;font-size:13px;color:rgba(255,255,255,.75);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;min-width:86px;text-align:center}
#cr-track{position:relative;flex:1;height:30px;cursor:pointer;touch-action:none;outline:none}
#cr-track::before{content:"";position:absolute;inset-inline:0;top:13px;height:4px;border-radius:4px;background:rgba(255,255,255,.12)}
#cr-fill{position:absolute;inset-inline-start:0;top:13px;height:4px;border-radius:4px;background:linear-gradient(90deg,#a855f7,#22d3ee);box-shadow:0 0 12px rgba(168,85,247,.7)}
#cr-knob{position:absolute;top:8px;width:14px;height:14px;margin-inline-start:-7px;border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(168,85,247,.9)}
#cr-track:focus-visible #cr-knob{outline:2px solid #c084fc;outline-offset:2px}
.cr-tick{position:absolute;top:10px;width:2px;height:10px;margin-inline-start:-1px;border-radius:1px;background:rgba(255,255,255,.35)}
.cr-icon{flex-shrink:0;width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);font-size:15px}
.cr-icon:hover{background:rgba(255,255,255,.09)}
#cr-dl{flex-shrink:0;min-height:40px;padding:0 16px;border-radius:999px;border:0;font-weight:800;font-size:13px;color:#fff;background:linear-gradient(135deg,#a855f7,#ec4899);box-shadow:0 0 24px rgba(168,85,247,.55);white-space:nowrap}
#cr-dl:disabled{opacity:.8;cursor:progress}
@media (max-width:640px){.cr-bar{flex-wrap:wrap}#cr-track{order:-1;flex-basis:100%}#cr-dl{margin-inline-start:auto}}
#cr-note{padding:10px 14px;font-size:13px;color:#fde68a}
.cr-label{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.45);padding:0 4px}
#cr-scenes{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
.cr-scene{flex-shrink:0;display:flex;flex-direction:column;gap:2px;align-items:flex-start;text-align:start;min-width:130px;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);transition:all .2s}
.cr-scene b{font-size:13px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cr-scene span{font-size:11px;color:rgba(255,255,255,.5);font-variant-numeric:tabular-nums}
.cr-scene.on{border-color:rgba(168,85,247,.6);background:rgba(168,85,247,.16);box-shadow:0 0 18px rgba(168,85,247,.3)}
#cr-credits{font-size:11px;color:rgba(255,255,255,.4);padding:0 4px}
`;

/** A Cravio Reel page: the cinematic player with its scenes. */
export function renderReelPlayer({ spec, lang, pro }: { spec: ReelSpec; lang: ReelLang; pro?: boolean }): string {
  // Free accounts download the first minutes of a video; Pro gets all of it.
  const policy = downloadPolicy("video", pro !== false, lang);
  const t = reelCopy(lang);
  const dir = langDir(lang);
  const total = reelTimeline(spec).at(-1)?.end ?? 0;
  const ratio = spec.aspect === "9:16" ? "9 / 16" : spec.aspect === "1:1" ? "1 / 1" : "16 / 9";
  // The stage fits the window: as wide as it can be without being taller than most of the screen.
  const width =
    spec.aspect === "9:16"
      ? "min(100%, calc(78vh * 9 / 16))"
      : spec.aspect === "1:1"
        ? "min(100%, 78vh)"
        : "min(100%, calc(78vh * 16 / 9))";
  const data = scriptJson({ v: 1, lang, reel: spec, t, cap: policy.cap, capNote: policy.note });
  const mins = Math.floor(total / 60);
  const secs = Math.round(total % 60);
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(spec.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;700;800;900&family=Noto+Kufi+Arabic:wght@300;400;700;900&display=swap" rel="stylesheet">
<style>${CSS}#cr-stagewrap{aspect-ratio:${ratio};max-width:${width}}:root{--acc:${spec.accent}}</style>
</head>
<body>
<main class="cr">
  <header class="cr-top">
    <div class="cr-brand">
      <span class="cr-logo" aria-hidden="true">🎬</span>
      <div><div class="cr-tag">Cravio · ${escapeHtml(t.tag)}</div><h1 id="cr-title">${escapeHtml(spec.title)}</h1></div>
    </div>
    <div class="cr-chips"><span class="cr-chip">${spec.aspect}</span><span class="cr-chip">${mins ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs} ${escapeHtml(t.seconds)}`}</span><span class="cr-chip">${spec.scenes.length} ${escapeHtml(t.scenes)}</span></div>
  </header>
  <div id="cr-stagewrap">
    <canvas id="cr-stage" aria-label="${escapeHtml(spec.title)}"></canvas>
    <button type="button" id="cr-bigplay" aria-label="${escapeHtml(t.play)}">▶</button>
    <div id="cr-loading" role="status"><i></i><span id="cr-loading-t"></span></div>
  </div>
  <div class="cr-bar glass">
    <button type="button" id="cr-play" aria-label="${escapeHtml(t.play)}">▶</button>
    <span id="cr-time">0:00 / 0:00</span>
    <div id="cr-track" role="slider" tabindex="0" aria-label="${escapeHtml(t.scenes)}" aria-valuemin="0" aria-valuenow="0"><div id="cr-fill"></div><div id="cr-knob"></div></div>
    <button type="button" class="cr-icon" id="cr-mute" aria-label="${escapeHtml(t.mute)}">🔊</button>
    <button type="button" class="cr-icon" id="cr-full" aria-label="${escapeHtml(t.fullscreen)}">⛶</button>
    <button type="button" id="cr-dl">${escapeHtml(t.download)}</button>
  </div>
  <div id="cr-note" class="glass" role="status" hidden></div>
  <div class="cr-label">${escapeHtml(t.scenes)}</div>
  <div id="cr-scenes"></div>
  <p id="cr-credits" hidden></p>
</main>
<script type="application/json" id="${REEL_DATA_ID}">${data}</script>
<script>${REEL_RUNTIME}</script>
</body>
</html>`;
}
