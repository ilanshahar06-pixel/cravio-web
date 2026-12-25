import { BEAT_RUNTIME } from "./runtime";
import { BEAT_DATA_ID, MAX_BEAT_VERSIONS, type BeatSpec } from "./spec";
import type { Lang } from "@/lib/langs";
import { langDir } from "@/lib/langs";

export type BeatLang = Lang;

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
body{min-height:100vh;background:radial-gradient(1200px 600px at 50% -10%,rgba(168,85,247,.28),transparent 60%),radial-gradient(800px 500px at 100% 100%,rgba(34,211,238,.12),transparent 60%),#0c0714;color:#f4f1ff;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Rubik,Arial,sans-serif;padding:20px 14px 40px}
button,input{font:inherit;color:inherit}
.cb{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.glass{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);border-radius:22px;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 20px 60px -30px rgba(168,85,247,.55)}
.cb-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cb-brand{display:inline-flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.02em}
.cb-logo{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#a855f7,#ec4899 55%,#22d3ee);box-shadow:0 0 18px rgba(168,85,247,.7)}
.cb-plan{font-size:12px;padding:6px 12px;border-radius:999px;border:1px solid rgba(168,85,247,.4);background:rgba(168,85,247,.12);color:#e9d5ff}
.cb-plan.pro{border-color:rgba(34,211,238,.5);background:rgba(34,211,238,.12);color:#cffafe}
.cb-hero{padding:22px;display:flex;flex-direction:column;gap:14px}
.cb-head{display:flex;gap:16px;align-items:center}
.cb-cover{flex-shrink:0;width:76px;height:76px;border-radius:20px;display:grid;place-items:center;font-size:34px;background:conic-gradient(from 200deg,#7c3aed,#ec4899,#22d3ee,#7c3aed);box-shadow:0 0 30px rgba(168,85,247,.55),inset 0 0 20px rgba(0,0,0,.35)}
.cb-title{font-size:clamp(22px,4.5vw,32px);font-weight:900;line-height:1.1;background:linear-gradient(90deg,#fff,#e9d5ff 40%,#67e8f9);-webkit-background-clip:text;background-clip:text;color:transparent}
.cb-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.cb-chip{font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.8)}
.cb-versions{display:flex;gap:6px;flex-wrap:wrap}
.cb-ver{padding:5px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);cursor:pointer;font-size:13px;font-weight:700}
.cb-ver.on{background:rgba(168,85,247,.25);border-color:rgba(168,85,247,.6);box-shadow:0 0 14px rgba(168,85,247,.45)}
.cb-viz-wrap{position:relative;height:150px;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(168,85,247,.08));border:1px solid rgba(255,255,255,.07)}
#cb-viz{width:100%;height:100%;display:block}
#cb-chord{position:absolute;inset-inline-end:12px;top:10px;font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.4);color:#f0abfc}
.cb-transport{display:flex;align-items:center;gap:14px}
#cb-play{flex-shrink:0;width:64px;height:64px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;font-size:22px;color:#fff;background:linear-gradient(135deg,#a855f7,#ec4899);box-shadow:0 0 0 6px rgba(168,85,247,.15),0 0 28px rgba(168,85,247,.7);transition:transform .15s}
#cb-play:hover{transform:scale(1.05)}#cb-play.on{background:linear-gradient(135deg,#7c3aed,#22d3ee)}
.cb-timeline{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.cb-times{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.6);font-variant-numeric:tabular-nums;direction:ltr}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:999px;background:linear-gradient(90deg,#a855f7 0,#ec4899 var(--p,0%),rgba(255,255,255,.12) var(--p,0%));outline:none;direction:ltr;cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(168,85,247,.9)}
input[type=range]::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(168,85,247,.9)}
#cb-tempo{background:rgba(255,255,255,.12)}
.cb-btn{padding:9px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);cursor:pointer;font-size:13px;font-weight:700;white-space:nowrap;transition:all .15s}
.cb-btn:hover{border-color:rgba(168,85,247,.6)}.cb-btn.on{background:rgba(168,85,247,.22);border-color:rgba(168,85,247,.6);box-shadow:0 0 14px rgba(168,85,247,.4)}
.cb-btn:disabled{opacity:.6;cursor:wait}
.cb-controls{padding:16px 18px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media (max-width:560px){.cb-controls{grid-template-columns:1fr}.cb-head{align-items:flex-start}.cb-cover{width:60px;height:60px;font-size:26px}}
.cb-label{font-size:12px;font-weight:700;color:rgba(255,255,255,.55);margin-bottom:8px;display:flex;justify-content:space-between;gap:8px}
.cb-segs{display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08)}
.cb-seg{flex:1;padding:7px 6px;border-radius:10px;border:0;background:transparent;cursor:pointer;font-size:12px;font-weight:700;color:rgba(255,255,255,.65)}
.cb-seg.on{background:rgba(168,85,247,.3);color:#fff;box-shadow:0 0 12px rgba(168,85,247,.45)}
.cb-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#cb-download{font-size:13px;color:#67e8f9;font-weight:700}
.cb-panel{padding:16px 18px}
.cb-loading{font-size:12px;color:#67e8f9;margin-top:10px}
.cb-credits{font-size:11px;color:rgba(255,255,255,.38);text-align:center;line-height:1.5}
.cb-vocal{border-color:rgba(236,72,153,.5);background:rgba(236,72,153,.14);color:#fbcfe8}
.cb-sections{display:flex;gap:4px;flex-wrap:wrap}
.cb-sec{flex-basis:0;min-width:64px;padding:8px 6px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);cursor:pointer;font-size:12px;font-weight:700;color:rgba(255,255,255,.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cb-sec.on{background:rgba(168,85,247,.25);border-color:rgba(168,85,247,.6);color:#fff;box-shadow:0 0 14px rgba(168,85,247,.4)}
#cb-lyrics{max-height:240px;overflow-y:auto;position:relative;padding-inline-end:4px}
.cb-ly-sec{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#c084fc;margin:12px 0 4px}
.cb-ly-sec:first-child{margin-top:0}
.cb-line{padding:4px 8px;border-radius:10px;font-size:16px;line-height:1.5;color:rgba(255,255,255,.45);cursor:pointer;transition:all .25s}
.cb-line.on{color:#fff;background:rgba(168,85,247,.16);text-shadow:0 0 14px rgba(168,85,247,.8);font-weight:700}
.cb-empty{color:rgba(255,255,255,.5);font-size:14px}
.cb-refine{padding:16px 18px;display:flex;flex-direction:column;gap:10px}
.cb-pills{display:flex;gap:8px;flex-wrap:wrap}
.cb-pill{padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);cursor:pointer;font-size:13px;font-weight:600;color:rgba(255,255,255,.8);transition:all .15s}
.cb-pill:hover{background:rgba(168,85,247,.2);border-color:rgba(168,85,247,.55);color:#fff;box-shadow:0 0 15px rgba(168,85,247,.4)}
.cb-refine-row{display:flex;gap:8px}
#cb-refine-in{flex:1;min-width:0;padding:11px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);outline:none}
#cb-refine-in:focus{border-color:rgba(168,85,247,.6);box-shadow:0 0 14px rgba(168,85,247,.35)}
#cb-refine-send{border-radius:999px;background:linear-gradient(135deg,#a855f7,#ec4899);border:0;color:#fff}
#cb-refine-note{font-size:13px;color:#67e8f9}
#cb-flash{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);padding:10px 16px;border-radius:14px;background:rgba(20,10,35,.95);border:1px solid rgba(236,72,153,.5);font-size:14px;z-index:5}
#cb-tempo-v,#cb-bpm-chip,#cb-len-chip{direction:ltr;unicode-bidi:isolate}
[hidden]{display:none!important}
`;

/**
 * A complete Cravio Beat player page. `versions` holds every version of the song
 * (oldest first); the newest one opens first and older ones stay a click away.
 */
export function renderBeatPlayer(opts: {
  versions: BeatSpec[];
  lang: BeatLang;
  pro: boolean;
}): string {
  const versions = opts.versions.slice(-MAX_BEAT_VERSIONS);
  const latest = versions[versions.length - 1];
  if (!latest) throw new Error("A Cravio Beat player needs at least one version");
  const dir = langDir(opts.lang ?? "en");
  const data = scriptJson({ v: 1, lang: opts.lang, pro: opts.pro, versions });
  return `<!DOCTYPE html>
<html lang="${opts.lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Cravio Beat">
<title>${escapeHtml(latest.title)}</title>
<style>${CSS}</style>
</head>
<body>
<main class="cb">
  <div class="cb-top">
    <span class="cb-brand"><span class="cb-logo">🎵</span>Cravio Beat</span>
    <span class="cb-plan" id="cb-plan"></span>
  </div>
  <section class="glass cb-hero">
    <div class="cb-head">
      <div class="cb-cover" aria-hidden="true">🎧</div>
      <div style="min-width:0">
        <h1 class="cb-title" id="cb-title">${escapeHtml(latest.title)}</h1>
        <div class="cb-meta" id="cb-meta"></div>
      </div>
    </div>
    <div class="cb-versions" id="cb-versions" hidden></div>
    <div class="cb-viz-wrap"><canvas id="cb-viz" aria-hidden="true"></canvas><span id="cb-chord"></span></div>
    <div class="cb-transport">
      <button type="button" id="cb-play" aria-label="Play"><span id="cb-play-icon">▶</span></button>
      <div class="cb-timeline">
        <input type="range" id="cb-scrub" min="0" max="1" value="0" step="1" aria-label="Timeline">
        <div class="cb-times"><span id="cb-time">0:00</span><span id="cb-total">0:00</span></div>
      </div>
      <button type="button" class="cb-btn" id="cb-loop" aria-pressed="true"></button>
    </div>
  </section>
  <section class="glass cb-controls">
    <div>
      <div class="cb-label"><span id="cb-tempo-l"></span><span id="cb-tempo-v"></span></div>
      <input type="range" id="cb-tempo" min="60" max="180" step="1" value="${latest.bpm}">
    </div>
    <div>
      <div class="cb-label"><span id="cb-stems-l"></span></div>
      <div class="cb-segs" id="cb-stems"></div>
    </div>
    <div class="cb-actions">
      <button type="button" class="cb-btn" id="cb-export"></button>
      <a id="cb-download" hidden></a>
    </div>
    <p id="cb-loading" class="cb-loading" role="status" hidden></p>
  </section>
  <section class="glass cb-panel">
    <div class="cb-label"><span id="cb-structure-l"></span></div>
    <div class="cb-sections" id="cb-sections"></div>
  </section>
  <section class="glass cb-panel">
    <div class="cb-label"><span id="cb-lyrics-l"></span></div>
    <div id="cb-lyrics"></div>
  </section>
  <section class="glass cb-refine" id="cb-refine" hidden>
    <div class="cb-pills" id="cb-pills"></div>
    <div class="cb-refine-row"><input id="cb-refine-in" maxlength="1000"><button type="button" class="cb-btn" id="cb-refine-send"></button></div>
    <div id="cb-refine-note" hidden></div>
  </section>
  <p class="cb-credits" id="cb-credits"></p>
</main>
<div id="cb-flash" role="status" hidden></div>
<script type="application/json" id="${BEAT_DATA_ID}">${data}</script>
<script>${BEAT_RUNTIME}</script>
</body>
</html>`;
}
