// Magic actions: one-tap add-ons for web creations that need no AI build. Each is a small,
// self-contained block of CSS or script added before </body> between markers, so it can be
// switched, replaced or taken out again without touching the creation's own code.
import type { Lang } from "./i18n";
import { localized } from "@/lib/langs";

export const MAGIC_PALETTES = ["neon", "retro", "minimal", "cyberpunk"] as const;
export type MagicPalette = (typeof MAGIC_PALETTES)[number];
export type MagicKind = "palette" | "sfx" | "confetti";
export type MagicState = { palette: MagicPalette | null; sfx: boolean; confetti: boolean };

type Palette = {
  scheme: "dark" | "light";
  bg: string;
  bgImage: string;
  surface: string;
  border: string;
  fg: string;
  head: string;
  accent: string;
  accent2: string;
  on: string;
  glow: string;
};

const PALETTES: Record<MagicPalette, Palette> = {
  neon: {
    scheme: "dark",
    bg: "#07060d",
    bgImage:
      "radial-gradient(900px 500px at 10% -10%,rgba(168,85,247,.35),transparent 60%),radial-gradient(800px 500px at 110% 110%,rgba(34,211,238,.2),transparent 60%)",
    surface: "rgba(255,255,255,.06)",
    border: "rgba(168,85,247,.45)",
    fg: "#f5f3ff",
    head: "#e9d5ff",
    accent: "#a855f7",
    accent2: "#22d3ee",
    on: "#ffffff",
    glow: "0 0 18px rgba(168,85,247,.65)",
  },
  retro: {
    scheme: "dark",
    bg: "#1b0b2e",
    bgImage: "linear-gradient(180deg,#2b0f45 0%,#1b0b2e 55%,#3a0d3a 100%)",
    surface: "rgba(255,110,199,.08)",
    border: "rgba(255,179,71,.45)",
    fg: "#fff1fb",
    head: "#ffb347",
    accent: "#ff6ec7",
    accent2: "#ffb347",
    on: "#1b0b2e",
    glow: "0 0 18px rgba(255,110,199,.6)",
  },
  minimal: {
    scheme: "light",
    bg: "#fafafa",
    bgImage: "none",
    surface: "#ffffff",
    border: "#e5e7eb",
    fg: "#111827",
    head: "#111827",
    accent: "#111827",
    accent2: "#2563eb",
    on: "#ffffff",
    glow: "0 1px 2px rgba(0,0,0,.08)",
  },
  cyberpunk: {
    scheme: "dark",
    bg: "#0a0a0f",
    bgImage:
      "linear-gradient(135deg,rgba(252,238,10,.06) 0 25%,transparent 25% 50%,rgba(0,240,255,.05) 50% 75%,transparent 75%),radial-gradient(700px 400px at 90% 0%,rgba(0,240,255,.18),transparent 60%)",
    surface: "rgba(0,240,255,.06)",
    border: "rgba(252,238,10,.55)",
    fg: "#eafcff",
    head: "#fcee0a",
    accent: "#fcee0a",
    accent2: "#00f0ff",
    on: "#0a0a0f",
    glow: "0 0 16px rgba(0,240,255,.55)",
  },
};

/** The CSS for a palette. It recolors the page's background, text, headings, links, buttons, fields and cards. */
export function paletteCss(id: MagicPalette): string {
  const p = PALETTES[id];
  return `:root{color-scheme:${p.scheme};--cravio-bg:${p.bg};--cravio-surface:${p.surface};--cravio-border:${p.border};--cravio-fg:${p.fg};--cravio-accent:${p.accent};--cravio-accent2:${p.accent2}}
html,body{background-color:${p.bg}!important;color:${p.fg}!important}
body{background-image:${p.bgImage}!important;background-attachment:fixed!important}
h1,h2,h3,h4{color:${p.head}!important}
a{color:${p.accent2}!important}
button,[role=button],input[type=button],input[type=submit],.btn,.button{background:${p.accent}!important;color:${p.on}!important;border-color:${p.accent2}!important;box-shadow:${p.glow}!important}
input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select{background:${p.surface}!important;color:${p.fg}!important;border-color:${p.border}!important}
[class*=card],[class*=panel],[class*=modal],[class*=box]{background-color:${p.surface}!important;border-color:${p.border}!important;color:${p.fg}!important}
::selection{background:${p.accent};color:${p.on}}`;
}

const WIN = String.raw`/(you win|you won|victory|well done|congrat|level complete|success|ניצחת|ניצחון|כל הכבוד|הצלחת|מזל טוב|أحسنت|فزت|مبروك|победа|выиграл|поздравля|молодец|ganaste|victoria|felicidades|bien hecho)/i`;
const LOSE = String.raw`/(game over|you lose|you lost|try again|הפסדת|המשחק נגמר|נסה שוב|خسرت|انتهت اللعبة|игра окончена|проиграл|perdiste|fin del juego)/i`;

/**
 * Sound effects made with the Web Audio API: a click on buttons and links, and game sounds when a
 * score goes up or a win or game-over message appears. Creations can also call
 * window.cravioSfx("coin" | "jump" | "win" | "lose" | "hit" | "click"). A small button mutes them.
 */
export const SFX_SCRIPT = String.raw`(function(){if(window.cravioSfx)return;var ac=null,muted=false,last={};try{muted=localStorage.getItem("cravio_sfx_muted")==="1"}catch(e){}
function ctx(){if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A()}if(ac.state==="suspended")ac.resume();return ac}
function tone(f1,f2,dur,type,vol,delay){var c=ctx();if(!c)return;var t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||"square";o.frequency.setValueAtTime(f1,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.12,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+0.02)}
function noise(dur,vol){var c=ctx();if(!c)return;var n=c.sampleRate*dur,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);var s=c.createBufferSource(),g=c.createGain();g.gain.value=vol||0.15;s.buffer=b;s.connect(g);g.connect(c.destination);s.start()}
var SOUNDS={click:function(){tone(660,990,0.06,"square",0.06)},coin:function(){tone(988,988,0.07,"square",0.09);tone(1319,1319,0.16,"square",0.09,0.07)},jump:function(){tone(320,760,0.16,"sine",0.14)},hit:function(){noise(0.12,0.18);tone(180,70,0.14,"sawtooth",0.08)},win:function(){[523,659,784,1047].forEach(function(f,i){tone(f,f,0.16,"triangle",0.12,i*0.1)})},lose:function(){tone(440,110,0.6,"sawtooth",0.1)}};
window.cravioSfx=function(name){if(muted)return;var now=Date.now();if(last[name]&&now-last[name]<(name==="click"?40:400))return;last[name]=now;(SOUNDS[name]||SOUNDS.click)()};
document.addEventListener("pointerdown",function(e){var t=e.target&&e.target.closest&&e.target.closest("button,a,[role=button],input[type=button],input[type=submit],input[type=checkbox],input[type=radio],select,summary,.btn");if(t&&t.id!=="cravio-sfx-mute")window.cravioSfx("click")},true);
var WIN=${WIN},LOSE=${LOSE},SCORE=/score|point|coin|ניקוד|נקוד|очк|punt|نقاط/i,scores=new WeakMap();
function num(s){var m=String(s).replace(/,/g,"").match(/-?\d+(\.\d+)?/);return m?parseFloat(m[0]):null}
function look(el){if(!el||el.nodeType!==1||el.id==="cravio-sfx-mute")return;var txt=(el.textContent||"").slice(0,200),key=(el.id||"")+" "+(typeof el.className==="string"?el.className:"");if(SCORE.test(key)||SCORE.test(txt.slice(0,20))){var v=num(txt),p=scores.get(el);if(v!==null){if(p!==undefined&&v>p)window.cravioSfx("coin");scores.set(el,v)}}if(txt.length<120){if(WIN.test(txt))window.cravioSfx("win");else if(LOSE.test(txt))window.cravioSfx("lose")}}
new MutationObserver(function(list){list.forEach(function(m){look(m.type==="characterData"?m.target.parentElement:m.target);if(m.addedNodes)[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1)look(n)})})}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});
function button(){var b=document.createElement("button");b.id="cravio-sfx-mute";b.type="button";b.setAttribute("aria-label","Sound");b.style.cssText="position:fixed;bottom:10px;inset-inline-start:10px;z-index:2147483000;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(15,10,30,.65);color:#fff;font-size:15px;cursor:pointer;opacity:.7;backdrop-filter:blur(6px)";var paint=function(){b.textContent=muted?"🔇":"🔊"};paint();b.onclick=function(){muted=!muted;try{localStorage.setItem("cravio_sfx_muted",muted?"1":"0")}catch(e){}paint()};document.body.appendChild(b)}
if(document.body)button();else document.addEventListener("DOMContentLoaded",button)})();`;

/**
 * Celebration confetti: window.cravioConfetti() bursts it, and it fires by itself when a win or
 * success message appears, a form is sent, or a finish/submit button is pressed.
 */
export const CONFETTI_SCRIPT = String.raw`(function(){if(window.cravioConfetti)return;var cv=null,cx=null,parts=[],running=false,lastAt=0,COLORS=["#a855f7","#22d3ee","#f472b6","#fbbf24","#34d399","#ffffff"];
function setup(){if(cv)return;cv=document.createElement("canvas");cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483001";document.body.appendChild(cv);cx=cv.getContext("2d");size();addEventListener("resize",size)}
function size(){if(!cv)return;var r=Math.min(window.devicePixelRatio||1,2);cv.width=innerWidth*r;cv.height=innerHeight*r;cx.setTransform(r,0,0,r,0,0)}
function frame(){cx.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(function(p){return p.life>0&&p.y<innerHeight+30});parts.forEach(function(p){p.vy+=0.18;p.vx*=0.992;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;p.life--;cx.save();cx.globalAlpha=Math.min(1,p.life/40);cx.translate(p.x,p.y);cx.rotate(p.rot);cx.fillStyle=p.c;if(p.round){cx.beginPath();cx.arc(0,0,p.s/2,0,6.283);cx.fill()}else cx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);cx.restore()});if(parts.length)requestAnimationFrame(frame);else{running=false;cx.clearRect(0,0,innerWidth,innerHeight)}}
window.cravioConfetti=function(o){o=o||{};var now=Date.now();if(now-lastAt<700&&!o.force)return;lastAt=now;if(!document.body)return;setup();var n=o.count||150,x=o.x!=null?o.x:innerWidth/2,y=o.y!=null?o.y:innerHeight*0.35;for(var i=0;i<n;i++){var a=Math.random()*6.283,sp=4+Math.random()*9;parts.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-6,s:6+Math.random()*7,c:COLORS[i%COLORS.length],rot:Math.random()*6,vr:(Math.random()-.5)*.4,life:120+Math.random()*60,round:Math.random()<.3})}if(!running){running=true;requestAnimationFrame(frame)}};
var WIN=${WIN},DONE=/(finish|done|complete|submit|send|claim|סיום|סיימתי|שלח|שליחה|שמור|إرسال|إنهاء|готово|отправить|завершить|enviar|terminar|listo)/i;
document.addEventListener("submit",function(){setTimeout(function(){window.cravioConfetti()},150)},true);
document.addEventListener("click",function(e){var t=e.target&&e.target.closest&&e.target.closest("button,[role=button],input[type=submit]");if(!t)return;var s=(t.innerText||t.value||t.getAttribute("aria-label")||"").slice(0,40);if(DONE.test(s)){var r=t.getBoundingClientRect();window.cravioConfetti({x:r.left+r.width/2,y:r.top})}},true);
new MutationObserver(function(list){list.forEach(function(m){var el=m.type==="characterData"?m.target.parentElement:m.target;var nodes=[el].concat(m.addedNodes?[].slice.call(m.addedNodes):[]);nodes.forEach(function(n){if(n&&n.nodeType===1){var t=(n.textContent||"").slice(0,120);if(t.length<120&&WIN.test(t))window.cravioConfetti()}})})}).observe(document.documentElement,{subtree:true,childList:true,characterData:true})})();`;

const OPEN = (kind: MagicKind, extra = "") =>
  `<!--cravio-magic:${kind}${extra ? `:${extra}` : ""}-->`;
const CLOSE = (kind: MagicKind) => `<!--/cravio-magic:${kind}-->`;
const blockRe = (kind: MagicKind) =>
  new RegExp(
    `\\n?<!--cravio-magic:${kind}(?::[a-z]+)?-->[\\s\\S]*?<!--/cravio-magic:${kind}-->`,
    "g",
  );

/** Which magic add-ons a creation has. */
export function magicState(code: string | null | undefined): MagicState {
  const c = code ?? "";
  const p = c.match(/<!--cravio-magic:palette:([a-z]+)-->/)?.[1];
  return {
    palette: MAGIC_PALETTES.includes(p as MagicPalette) ? (p as MagicPalette) : null,
    sfx: c.includes(OPEN("sfx")),
    confetti: c.includes(OPEN("confetti")),
  };
}

/** The palette after this one: neon → retro → minimal → cyberpunk → the creation's own colors. */
export function nextPalette(current: MagicPalette | null): MagicPalette | null {
  if (!current) return MAGIC_PALETTES[0];
  const i = MAGIC_PALETTES.indexOf(current);
  return i + 1 < MAGIC_PALETTES.length ? MAGIC_PALETTES[i + 1] : null;
}

function insert(code: string, block: string): string {
  const i = code.search(/<\/body>(?![\s\S]*<\/body>)/i);
  return i >= 0 ? `${code.slice(0, i)}\n${block}${code.slice(i)}` : `${code}\n${block}`;
}

/** The code with one magic action applied: the next palette, or sound effects / confetti switched on or off. */
export function applyMagic(code: string, kind: MagicKind): { code: string; state: MagicState } {
  const before = magicState(code);
  let out = code.replace(blockRe(kind), "");
  if (kind === "palette") {
    const next = nextPalette(before.palette);
    if (next)
      out = insert(
        out,
        `${OPEN("palette", next)}<style data-cravio-magic="palette">${paletteCss(next)}</style>${CLOSE("palette")}`,
      );
  } else if (!before[kind]) {
    const script = kind === "sfx" ? SFX_SCRIPT : CONFETTI_SCRIPT;
    out = insert(
      out,
      `${OPEN(kind)}<script data-cravio-magic="${kind}">${script}</script>${CLOSE(kind)}`,
    );
  }
  return { code: out, state: magicState(out) };
}

type MagicCopy = {
  bar: string;
  palette: string;
  sfx: string;
  confetti: string;
  palettes: Record<MagicPalette, string>;
  original: string;
  on: string;
  off: string;
  failed: string;
  hint: string;
};

const COPY: Record<Lang, MagicCopy> = localized({
  he: {
    bar: "פעולות קסם",
    palette: "🎨 החלפת פלטה",
    sfx: "🔊 חבילת צלילים",
    confetti: "🎉 קונפטי",
    palettes: {
      neon: "ניאון כהה",
      retro: "רטרו סינת'",
      minimal: "מינימליסטי נקי",
      cyberpunk: "סייברפאנק",
    },
    original: "הצבעים המקוריים",
    on: "הופעל",
    off: "כובה",
    failed: "הפעולה לא הצליחה, נסו שוב",
    hint: "חינם ומיידי · נשמר כגרסה חדשה",
  },
  en: {
    bar: "Magic actions",
    palette: "🎨 Switch palette",
    sfx: "🔊 Add SFX pack",
    confetti: "🎉 Add confetti",
    palettes: {
      neon: "Dark Neon",
      retro: "Retro Synth",
      minimal: "Clean Minimal",
      cyberpunk: "Cyberpunk",
    },
    original: "Original colors",
    on: "on",
    off: "off",
    failed: "That didn't work, try again",
    hint: "Free and instant · saved as a new version",
  },
  ar: {
    bar: "إجراءات سحرية",
    palette: "🎨 تبديل الألوان",
    sfx: "🔊 حزمة مؤثرات صوتية",
    confetti: "🎉 قصاصات احتفال",
    palettes: {
      neon: "نيون داكن",
      retro: "ريترو سينث",
      minimal: "بسيط ونظيف",
      cyberpunk: "سايبربانك",
    },
    original: "الألوان الأصلية",
    on: "مفعّل",
    off: "متوقف",
    failed: "لم ينجح ذلك، حاول مجددًا",
    hint: "مجاني وفوري · يُحفظ كنسخة جديدة",
  },
  ru: {
    bar: "Магические действия",
    palette: "🎨 Сменить палитру",
    sfx: "🔊 Звуковые эффекты",
    confetti: "🎉 Конфетти",
    palettes: {
      neon: "Тёмный неон",
      retro: "Ретро-синт",
      minimal: "Чистый минимализм",
      cyberpunk: "Киберпанк",
    },
    original: "Исходные цвета",
    on: "вкл.",
    off: "выкл.",
    failed: "Не получилось, попробуйте ещё раз",
    hint: "Бесплатно и сразу · сохраняется как новая версия",
  },
  es: {
    bar: "Acciones mágicas",
    palette: "🎨 Cambiar paleta",
    sfx: "🔊 Pack de sonidos",
    confetti: "🎉 Confeti",
    palettes: {
      neon: "Neón oscuro",
      retro: "Retro Synth",
      minimal: "Minimal limpio",
      cyberpunk: "Cyberpunk",
    },
    original: "Colores originales",
    on: "activado",
    off: "desactivado",
    failed: "No funcionó, inténtalo de nuevo",
    hint: "Gratis e instantáneo · se guarda como nueva versión",
  },
});

export const magicCopy = (lang: Lang) => COPY[lang] ?? COPY.en;

/** The version note saved with a magic change. */
export function magicVersionNote(kind: MagicKind, state: MagicState): string {
  if (kind === "palette") return `✨ Magic: palette ${state.palette ?? "original"}`;
  return `✨ Magic: ${kind} ${state[kind] ? "on" : "off"}`;
}
