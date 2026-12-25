import { SLIDES_RUNTIME } from "./runtime";
import { QR_ENCODER_JS } from "@/lib/qr/encoder";
import { SLIDES_DATA_ID, type SlidesSpec } from "./spec";
import type { Lang } from "@/lib/langs";
import { langDir } from "@/lib/langs";

export type SlidesLang = Lang;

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
html,body{height:100%}
body{background:#05040a;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Rubik,Arial,sans-serif;overflow:hidden;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;cursor:pointer}
[hidden]{display:none!important}
#cs-app{position:relative;height:100%;display:flex;flex-direction:column;background:var(--page);color:var(--fg)}
.theme-neon{--page:#05040a;--bg:radial-gradient(1000px 600px at 15% -10%,rgba(168,85,247,.38),transparent 60%),radial-gradient(900px 600px at 110% 110%,rgba(34,211,238,.22),transparent 60%),#07060d;--fg:#f5f3ff;--muted:rgba(245,243,255,.68);--accent:#a855f7;--accent2:#22d3ee;--card:rgba(255,255,255,.055);--border:rgba(255,255,255,.12);--glow:0 0 40px rgba(168,85,247,.45);--grad:linear-gradient(90deg,#fff,#e9d5ff 35%,#67e8f9)}
.theme-purple{--page:#0a0118;--bg:radial-gradient(1100px 700px at 80% -20%,rgba(217,70,239,.35),transparent 60%),radial-gradient(900px 700px at -10% 120%,rgba(99,102,241,.35),transparent 60%),linear-gradient(160deg,#16022e,#0b0120);--fg:#fbf5ff;--muted:rgba(251,245,255,.7);--accent:#c084fc;--accent2:#f0abfc;--card:rgba(192,132,252,.09);--border:rgba(240,171,252,.22);--glow:0 0 44px rgba(217,70,239,.45);--grad:linear-gradient(90deg,#fdf4ff,#f0abfc 45%,#a5b4fc)}
.theme-slate{--page:#e2e8f0;--bg:linear-gradient(180deg,#f8fafc,#eef2f7);--fg:#0f172a;--muted:#475569;--accent:#4f46e5;--accent2:#0ea5e9;--card:#ffffff;--border:#dbe3ee;--glow:0 18px 40px -24px rgba(15,23,42,.35);--grad:linear-gradient(90deg,#0f172a,#334155)}
.cs-wrap{position:relative;flex:1;min-height:0;display:grid;place-items:center;padding:14px;touch-action:pan-y}
.cs-frame{width:var(--sw,100%);height:var(--sh,100%);position:relative}
#cs-stage{position:absolute;inset:0 auto auto 0;transform-origin:0 0;border-radius:28px;overflow:hidden;background:var(--bg);box-shadow:0 30px 80px -30px rgba(0,0,0,.7),var(--glow);border:1px solid var(--border)}
[dir=rtl] #cs-stage{inset:0 0 auto auto;transform-origin:100% 0}
.cs-progress{position:absolute;inset:0 0 auto;height:8px;background:rgba(127,127,127,.15);z-index:3}
#cs-progress-bar{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent),var(--accent2));box-shadow:0 0 18px var(--accent);transition:width .45s cubic-bezier(.2,.8,.2,1)}
[dir=rtl] .cs-progress{transform:scaleX(-1)}
.cs-slide{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:90px 110px;opacity:0;pointer-events:none;transform:translateX(calc(var(--dir,1) * 60px)) scale(.98);transition:opacity .5s ease,transform .6s cubic-bezier(.2,.8,.2,1)}
[dir=rtl] .cs-slide{transform:translateX(calc(var(--dir,1) * -60px)) scale(.98)}
.cs-slide.on{opacity:1;pointer-events:auto;transform:none!important}
.tall .cs-slide{padding:120px 70px}
.cs-inner{position:relative;z-index:1;width:100%;max-width:1320px;display:flex;flex-direction:column;gap:30px}
.L-title .cs-inner,.L-subtitle .cs-inner,.L-stat .cs-inner{align-items:center;text-align:center}
.cs-orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55;pointer-events:none}
.cs-orb1{width:520px;height:520px;background:var(--accent);top:-220px;inset-inline-end:-160px;opacity:.28}
.cs-orb2{width:420px;height:420px;background:var(--accent2);bottom:-200px;inset-inline-start:-140px;opacity:.2}
.theme-slate .cs-orb{opacity:.12}
.cs-photo{position:absolute;inset:-2%;background:#0c0714 center/cover no-repeat;transform:scale(1.04);transition:transform 9s cubic-bezier(.2,.6,.2,1)}
.cs-slide.on .cs-photo{transform:scale(1.14)}
.cs-shade{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,rgba(12,7,20,.35),rgba(12,7,20,.82)),linear-gradient(180deg,rgba(12,7,20,.15),rgba(12,7,20,.75))}
.has-photo{--fg:#fff;--muted:rgba(255,255,255,.82);--card:rgba(12,7,20,.5);--border:rgba(255,255,255,.16);--grad:linear-gradient(90deg,#fff,#f5f3ff 50%,#e0f2fe);color:#fff}
.has-photo .cs-card,.has-photo .cs-col{backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.cs-emoji{font-size:92px;line-height:1;filter:drop-shadow(0 10px 30px rgba(0,0,0,.25))}
.L-bullets .cs-emoji,.L-split .cs-emoji{font-size:64px}
.cs-h1{font-size:104px;line-height:1.02;font-weight:900;letter-spacing:-.02em;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;text-wrap:balance}
.cs-h2{font-size:64px;line-height:1.08;font-weight:850;letter-spacing:-.015em;text-wrap:balance}
.cs-h2.cs-big{font-size:96px;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.cs-sub{font-size:38px;line-height:1.35;color:var(--muted);max-width:1100px;text-wrap:balance}
.cs-kicker{font-size:30px;font-weight:900;letter-spacing:.3em;color:var(--accent);padding:8px 22px;border-radius:999px;border:2px solid var(--border)}
.cs-cards{display:grid;grid-template-columns:1fr;gap:20px}
.cs-cards.two{grid-template-columns:1fr 1fr}
.cs-card{display:flex;align-items:center;gap:22px;padding:26px 30px;border-radius:24px;background:var(--card);border:1px solid var(--border);font-size:34px;line-height:1.3;box-shadow:0 14px 40px -26px rgba(0,0,0,.6);opacity:0;transform:translateY(16px)}
.on .cs-card{animation:cs-up .55s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--d) + 150ms)}
@keyframes cs-up{to{opacity:1;transform:none}}
.cs-num{flex-shrink:0;width:58px;height:58px;border-radius:18px;display:grid;place-items:center;font-size:28px;font-weight:900;color:#fff;background:linear-gradient(135deg,var(--accent),var(--accent2));box-shadow:0 0 22px var(--accent)}
.theme-slate .cs-num{box-shadow:none}
.cs-split{display:grid;grid-template-columns:1fr auto 1fr;gap:26px;align-items:stretch}
.tall .cs-split{grid-template-columns:1fr;gap:18px}
.cs-col{padding:34px;border-radius:28px;background:var(--card);border:1px solid var(--border)}
.cs-col.right{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent),var(--glow)}
.cs-col-h{font-size:40px;font-weight:850;margin-bottom:18px;color:var(--accent)}
.cs-col.left .cs-col-h{color:var(--muted)}
.cs-col ul{list-style:none;display:flex;flex-direction:column;gap:14px}
.cs-col li{font-size:32px;line-height:1.3;padding-inline-start:38px;position:relative}
.cs-col li::before{content:"";position:absolute;inset-inline-start:0;top:.42em;width:16px;height:16px;border-radius:50%;background:var(--accent2);box-shadow:0 0 12px var(--accent2)}
.cs-col.left li::before{background:var(--muted);box-shadow:none}
.cs-vs{align-self:center;font-size:30px;font-weight:900;padding:14px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;box-shadow:0 0 30px var(--accent)}
.tall .cs-vs{justify-self:center}
.cs-stat{font-size:220px;line-height:1;font-weight:950;letter-spacing:-.04em;background:linear-gradient(135deg,var(--accent),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 40px rgba(168,85,247,.35));direction:ltr;unicode-bidi:isolate}
.cs-stat-l{font-size:44px;font-weight:800}
.tall .cs-h1{font-size:92px}.tall .cs-h2{font-size:58px}.tall .cs-stat{font-size:180px}
.cs-bar{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 14px 16px;flex-wrap:wrap}
.cs-btn{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(20,14,34,.8);color:#f5f3ff;font-size:14px;font-weight:700;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);transition:all .15s}
.cs-btn:hover:not(:disabled){border-color:rgba(168,85,247,.7);box-shadow:0 0 16px rgba(168,85,247,.45)}
.cs-btn:disabled{opacity:.35;cursor:default}
.cs-btn.icon{width:42px;padding:0;justify-content:center;font-size:18px}
.cs-arrow{display:inline-block}
[dir=rtl] .cs-arrow{transform:scaleX(-1)}
#cs-count{height:42px;display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;background:linear-gradient(135deg,rgba(168,85,247,.28),rgba(34,211,238,.18));border:1px solid rgba(168,85,247,.45);color:#fff;font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;box-shadow:0 0 18px rgba(168,85,247,.3)}
.theme-slate #cs-count{color:#1e1b4b}
#cs-hint{position:absolute;bottom:70px;left:50%;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(10,6,20,.8);color:rgba(255,255,255,.8);font-size:13px;pointer-events:none;transition:opacity .6s}
#cs-hint.gone{opacity:0}
@media (min-width:900px) and (pointer:fine){#cs-hint{display:none}}
@media (max-width:520px){.cs-btn .lbl{display:none}.cs-btn{padding:0 12px}}
#cs-presenter{position:absolute;z-index:10;inset-inline-end:14px;bottom:72px;width:min(380px,calc(100% - 28px));max-height:calc(100% - 96px);overflow-y:auto;padding:16px;border-radius:22px;background:rgba(18,12,30,.9);color:#f5f3ff;border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 70px rgba(0,0,0,.6),0 0 30px rgba(168,85,247,.25);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);display:flex;flex-direction:column;gap:12px;animation:cs-pop .2s ease-out}
@keyframes cs-pop{from{opacity:0;transform:translateY(8px) scale(.98)}}
.cs-p-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cs-p-head b{font-size:15px}
.cs-p-x{width:32px;height:32px;border-radius:10px;border:0;background:rgba(255,255,255,.08)}
.cs-p-box{padding:12px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
.cs-p-l{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#c4b5fd;margin-bottom:6px;display:flex;justify-content:space-between;gap:8px}
#cs-p-notes{font-size:15px;line-height:1.55}
#cs-p-notes.empty{color:rgba(255,255,255,.45)}
#cs-p-next{font-size:14px;font-weight:700;color:rgba(255,255,255,.85)}
.cs-p-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#cs-p-time{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;direction:ltr}
.cs-p-small{height:32px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);font-size:12px;font-weight:700}
.cs-live{display:flex;gap:12px;align-items:center}
#cs-qr{width:120px;height:120px;flex-shrink:0;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 0 20px rgba(168,85,247,.4)}
#cs-qr svg{display:block;width:100%;height:100%}
.cs-demo{font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(251,191,36,.18);color:#fcd34d}
#cs-p-scan{font-size:13px;color:rgba(255,255,255,.75);line-height:1.4}
#cs-p-poll{font-size:14px;font-weight:800;margin:10px 0 8px}
.cs-opt{position:relative;display:flex;justify-content:space-between;width:100%;padding:9px 12px;margin-bottom:6px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);font-size:13px;font-weight:700;overflow:hidden;text-align:start}
.cs-opt i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,rgba(168,85,247,.45),rgba(34,211,238,.3));transition:width .5s}
[dir=rtl] .cs-opt i{inset:0 0 0 auto}
.cs-opt span{position:relative}
#cs-votes{font-size:12px;color:rgba(255,255,255,.55)}
#cs-app:fullscreen .cs-wrap{padding:0}
#cs-app:fullscreen #cs-stage{border-radius:0}
@media (prefers-reduced-motion:reduce){.cs-slide,.cs-card,#cs-progress-bar{transition:none!important;animation:none!important;opacity:1}}
`;

/** A complete Cravio Slide deck page. */
/** `url`: the deck's public address for its QR code (else the page's own address is used). */
export function renderSlidesDeck(opts: { spec: SlidesSpec; lang: SlidesLang; url?: string }): string {
  const { spec, lang } = opts;
  const dir = langDir(lang);
  const data = scriptJson({ v: 1, lang, deck: spec, ...(opts.url ? { url: opts.url } : {}) });
  const tall = spec.aspect === "9:16" ? " tall" : "";
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Cravio Slide">
<title>${escapeHtml(spec.title)}</title>
<style>${CSS}</style>
</head>
<body>
<div id="cs-app" class="theme-${spec.theme}${tall}">
  <div class="cs-wrap"><div class="cs-frame"><div id="cs-stage" role="region" aria-roledescription="carousel" aria-label="${escapeHtml(spec.title)}">
    <div class="cs-progress"><i id="cs-progress-bar"></i></div>
    <div id="cs-slides"></div>
  </div></div><div id="cs-hint" aria-hidden="true"></div></div>
  <nav class="cs-bar">
    <button type="button" class="cs-btn" id="cs-prev"><span class="cs-arrow">←</span><span class="lbl" id="cs-prev-t"></span></button>
    <span id="cs-count" aria-live="polite"></span>
    <button type="button" class="cs-btn" id="cs-next"><span class="lbl" id="cs-next-t"></span><span class="cs-arrow">→</span></button>
    <button type="button" class="cs-btn" id="cs-pres" aria-expanded="false" aria-controls="cs-presenter">🎤<span class="lbl" id="cs-pres-t"></span></button>
    <button type="button" class="cs-btn icon" id="cs-fs">⛶</button>
  </nav>
  <aside id="cs-presenter" hidden>
    <div class="cs-p-head"><b id="cs-p-title"></b><button type="button" class="cs-p-x" id="cs-p-close">✕</button></div>
    <div class="cs-p-row"><button type="button" class="cs-p-small" id="cs-p-fs"></button></div>
    <div class="cs-p-box"><div class="cs-p-l"><span id="cs-p-notes-l"></span><span id="cs-p-pos"></span></div><p id="cs-p-notes"></p></div>
    <div class="cs-p-box"><div class="cs-p-l"><span id="cs-p-next-l"></span></div><p id="cs-p-next"></p></div>
    <div class="cs-p-box cs-p-row" style="justify-content:space-between"><div><div class="cs-p-l"><span id="cs-p-time-l"></span></div><div id="cs-p-time">0:00</div></div><button type="button" class="cs-p-small" id="cs-p-reset"></button></div>
    <div class="cs-p-box">
      <div class="cs-p-l"><span id="cs-p-live"></span><span class="cs-demo" id="cs-p-demo"></span></div>
      <div class="cs-live"><div id="cs-qr" role="img" aria-label="QR"></div><p id="cs-p-scan"></p></div>
      <p id="cs-p-poll"></p>
      <button type="button" class="cs-opt" id="cs-o0"><i id="cs-o0-bar"></i><span id="cs-o0-t"></span><span id="cs-o0-v"></span></button>
      <button type="button" class="cs-opt" id="cs-o1"><i id="cs-o1-bar"></i><span id="cs-o1-t"></span><span id="cs-o1-v"></span></button>
      <button type="button" class="cs-opt" id="cs-o2"><i id="cs-o2-bar"></i><span id="cs-o2-t"></span><span id="cs-o2-v"></span></button>
      <div id="cs-votes"></div>
    </div>
  </aside>
</div>
<script type="application/json" id="${SLIDES_DATA_ID}">${data}</script>
<script>${QR_ENCODER_JS}${SLIDES_RUNTIME}</script>
</body>
</html>`;
}
