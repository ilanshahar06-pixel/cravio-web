import { POD_RUNTIME } from "./runtime";
import { POD_DATA_ID, type PodSpec } from "./spec";
import { downloadPolicy } from "../media/limits";
import type { Lang } from "@/lib/langs";
import { langDir } from "@/lib/langs";

export type PodLang = Lang;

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
:root{color-scheme:dark}
body{min-height:100vh;background:radial-gradient(1100px 600px at 50% -10%,rgba(168,85,247,.28),transparent 60%),radial-gradient(800px 500px at 100% 100%,rgba(34,211,238,.12),transparent 60%),#0c0714;color:#f4f1ff;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Rubik,Arial,sans-serif;padding:18px 14px 40px;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;cursor:pointer}
[hidden]{display:none!important}
.cp{max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.glass{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);border-radius:22px;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 20px 60px -30px rgba(168,85,247,.55)}
.cp-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cp-brand{display:inline-flex;align-items:center;gap:8px;font-weight:800}
.cp-logo{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#f59e0b,#ec4899 55%,#a855f7);box-shadow:0 0 18px rgba(236,72,153,.6)}
.cp-chip{font-size:12px;padding:6px 12px;border-radius:999px;border:1px solid rgba(168,85,247,.4);background:rgba(168,85,247,.12);color:#e9d5ff}
.cp-tabs{display:flex;gap:6px;padding:5px;border-radius:16px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08);align-self:center}
.cp-tabs button{border:0;background:transparent;padding:9px 18px;border-radius:12px;font-weight:800;font-size:14px;color:rgba(255,255,255,.6)}
.cp-tabs button.on{background:linear-gradient(135deg,rgba(168,85,247,.45),rgba(236,72,153,.35));color:#fff;box-shadow:0 0 16px rgba(168,85,247,.45)}
#cp-studio,#cp-gram{display:flex;flex-direction:column;gap:14px}
.cp-hero{padding:20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
#cp-cover{flex-shrink:0;width:84px;height:84px;border-radius:22px;display:grid;place-items:center;font-size:40px;background:conic-gradient(from 210deg,#7c3aed,#ec4899,#f59e0b,#22d3ee,#7c3aed);box-shadow:0 0 30px rgba(168,85,247,.55),inset 0 0 20px rgba(0,0,0,.35)}
.cp-hero-t{flex:1;min-width:200px}
#cp-title{font-size:clamp(22px,4.5vw,32px);font-weight:900;line-height:1.1;background:linear-gradient(90deg,#fff,#fbcfe8 45%,#67e8f9);-webkit-background-clip:text;background-clip:text;color:transparent}
#cp-tagline{color:rgba(255,255,255,.7);margin-top:6px}
#cp-meta{font-size:12px;color:rgba(255,255,255,.5);margin-top:6px}
#cp-hosts{display:flex;gap:10px;flex-wrap:wrap;width:100%}
.cp-host{display:flex;align-items:center;gap:10px;padding:8px 12px 8px 8px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
[dir=rtl] .cp-host{padding:8px 8px 8px 12px}
.cp-host b{display:block;font-size:14px}.cp-host small{font-size:12px;color:rgba(255,255,255,.55)}
.cp-av{flex-shrink:0;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-size:20px;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.25),transparent 60%),var(--c);box-shadow:0 0 16px var(--c)}
.cp-av.sm{width:34px;height:34px;font-size:16px;box-shadow:0 0 10px var(--c)}
.cp-row{padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.cp-label{font-size:12px;font-weight:800;color:rgba(255,255,255,.55)}
.cp-segs{display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);flex-wrap:wrap}
.cp-seg{flex:1;min-width:max-content;padding:8px 10px;border-radius:10px;border:0;background:transparent;font-size:13px;font-weight:700;color:rgba(255,255,255,.65)}
.cp-seg.on{background:rgba(168,85,247,.32);color:#fff;box-shadow:0 0 12px rgba(168,85,247,.45)}
.cp-note{font-size:13px;color:#67e8f9}
.cp-hd{align-self:flex-start;background:linear-gradient(135deg,rgba(168,85,247,.35),rgba(34,211,238,.18));border-color:rgba(168,85,247,.55);box-shadow:0 0 18px rgba(168,85,247,.35)}
button:disabled{opacity:.55;cursor:progress}
.cp-transport{padding:14px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.cp-round{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);font-size:16px}
.cp-play{width:64px;height:64px;border-radius:50%;border:0;font-size:20px;color:#fff;background:linear-gradient(135deg,#a855f7,#ec4899);box-shadow:0 0 0 6px rgba(168,85,247,.15),0 0 28px rgba(168,85,247,.7);transition:transform .15s}
.cp-play:hover{transform:scale(1.05)}.cp-play.on{background:linear-gradient(135deg,#7c3aed,#22d3ee)}
[dir=rtl] .cp-flip{transform:scaleX(-1)}
#cp-time{font-variant-numeric:tabular-nums;font-size:14px;color:rgba(255,255,255,.7);direction:ltr;unicode-bidi:isolate}
.cp-speedbox{margin-inline-start:auto;display:flex;flex-direction:column;gap:6px;min-width:200px}
@media (max-width:560px){.cp-speedbox{margin-inline-start:0;width:100%}}
#cp-script{padding:10px;max-height:min(60vh,560px);overflow-y:auto;display:flex;flex-direction:column;gap:4px;scroll-behavior:smooth;overscroll-behavior:contain}
.cp-topic{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 6px 4px;padding:6px 12px;border-radius:12px;background:linear-gradient(90deg,rgba(168,85,247,.22),rgba(34,211,238,.08));border:1px solid rgba(168,85,247,.3)}
.cp-topic:first-child{margin-top:2px}
.cp-topic-t{font-size:13px;font-weight:900;letter-spacing:.03em;color:#e9d5ff}
.cp-ts{font-size:11px;color:rgba(255,255,255,.5);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}
.cp-line{display:flex;gap:10px;align-items:flex-start;width:100%;padding:10px;border-radius:14px;border:1px solid transparent;background:transparent;text-align:start;transition:background .2s,border-color .2s}
.cp-line:hover{background:rgba(255,255,255,.04)}
.cp-line.on{background:rgba(168,85,247,.14);border-color:rgba(168,85,247,.45);box-shadow:0 0 18px -6px rgba(168,85,247,.6)}
.cp-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.cp-who{display:flex;gap:8px;align-items:baseline}.cp-who b{font-size:13px}
.cp-text{font-size:16px;line-height:1.6;color:rgba(255,255,255,.75)}
.cp-w{border-radius:6px;transition:color .12s,background .12s}
.cp-line.on .cp-w{color:rgba(255,255,255,.45)}
.cp-line.on .cp-w.said{color:#fff}
.cp-line.on .cp-w.now{color:#fff;background:rgba(217,70,239,.4);box-shadow:0 0 12px rgba(217,70,239,.6);padding:0 2px}
#cp-stage{display:flex;justify-content:center;padding:4px}
#cp-canvas{display:block;border-radius:22px;box-shadow:0 30px 80px -30px rgba(0,0,0,.8),0 0 40px rgba(168,85,247,.3);max-width:100%;height:auto;max-height:70vh;width:auto}
#cp-stage[data-aspect="9:16"] #cp-canvas{max-height:72vh}
.cp-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}
.cp-btn{padding:10px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);font-size:13px;font-weight:700;white-space:nowrap;transition:all .15s}
.cp-btn:hover{border-color:rgba(168,85,247,.6);box-shadow:0 0 14px rgba(168,85,247,.35)}
.cp-btn.on{background:rgba(239,68,68,.25);border-color:rgba(239,68,68,.6)}
.cp-small{font-size:12px;color:rgba(255,255,255,.55);text-align:center;line-height:1.5}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
`;

/** A complete Cravio Pod studio page. */
export function renderPodStudio(opts: { spec: PodSpec; lang: PodLang; pro?: boolean }): string {
  const { spec, lang } = opts;
  const dir = langDir(lang);
  // Free accounts download the first minutes of an episode; Pro gets all of it.
  const policy = downloadPolicy("podcast", opts.pro !== false, lang);
  const data = scriptJson({ v: 1, lang, episode: spec, cap: policy.cap, capNote: policy.note });
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Cravio Pod">
<title>${escapeHtml(spec.title)}</title>
<style>${CSS}</style>
</head>
<body>
<main class="cp">
  <div class="cp-top">
    <span class="cp-brand"><span class="cp-logo">🎙️</span>Cravio Pod</span>
    <span class="cp-chip" id="cp-format"></span>
  </div>
  <div class="cp-tabs" role="tablist"><button type="button" role="tab" id="cp-tab-studio" class="on" aria-selected="true"></button><button type="button" role="tab" id="cp-tab-gram" aria-selected="false"></button></div>
  <section id="cp-studio">
    <div class="glass cp-hero">
      <div id="cp-cover" aria-hidden="true"></div>
      <div class="cp-hero-t"><h1 id="cp-title">${escapeHtml(spec.title)}</h1><p id="cp-tagline"></p><p id="cp-meta"></p></div>
      <div id="cp-hosts"></div>
    </div>
    <div class="glass cp-row" id="cp-engine-row"><span class="cp-label" id="cp-engine-l"></span><div class="cp-segs" id="cp-engine"></div><p class="cp-note" id="cp-engine-note" hidden></p></div>
    <div class="glass cp-row"><span class="cp-label" id="cp-setup-l"></span><div class="cp-segs" id="cp-setup"></div><p class="cp-note" id="cp-setup-note" hidden></p></div>
    <div class="glass cp-transport">
      <button type="button" class="cp-round" id="cp-prev"><span class="cp-flip">⏮</span></button>
      <button type="button" class="cp-play" id="cp-play"><span>▶</span></button>
      <button type="button" class="cp-round" id="cp-next"><span class="cp-flip">⏭</span></button>
      <span id="cp-time">0:00</span>
      <div class="cp-speedbox"><span class="cp-label" id="cp-speed-l"></span><div class="cp-segs" id="cp-speed"></div></div>
      <p class="cp-note" id="cp-voice-note" hidden style="width:100%;color:#fcd34d"></p>
    </div>
    <div class="glass"><div class="cp-row" style="padding-bottom:0"><span class="cp-label" id="cp-script-l"></span></div><div id="cp-script"></div></div>
  </section>
  <section id="cp-gram" hidden>
    <div class="glass cp-row"><span class="cp-label" id="cp-aspect-l"></span><div class="cp-segs" id="cp-aspect"></div></div>
    <div id="cp-stage"><canvas id="cp-canvas" width="1080" height="1080" aria-hidden="true"></canvas></div>
    <div class="cp-actions">
      <button type="button" class="cp-play" id="cp-play2"><span>▶</span></button>
      <button type="button" class="cp-btn" id="cp-dl-player"></button>
      <button type="button" class="cp-btn" id="cp-dl-srt"></button>
      <button type="button" class="cp-btn" id="cp-dl-txt"></button>
      <button type="button" class="cp-btn" id="cp-rec"></button>
    </div>
    <p class="cp-small" id="cp-rec-note" hidden></p>
    <p class="cp-small" id="cp-cap-note" hidden style="color:#fcd34d"></p>
  </section>
</main>
<script type="application/json" id="${POD_DATA_ID}">${data}</script>
<script>${POD_RUNTIME}</script>
</body>
</html>`;
}
