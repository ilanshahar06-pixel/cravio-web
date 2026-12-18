/** Data a playtest sends back from inside the creation. */
export type SimReport = {
  errors: string[];
  buttons: number;
  inputs: number;
  links: number;
  canvases: number;
  clicked: number;
  reacted: number;
  keysReacted: boolean;
  smallTargets: number;
  overflowX: boolean;
  imagesNoAlt: number;
  fps: number;
  loadMs: number;
  textLength: number;
  width: number;
};

/**
 * ES5 playtest added to a copy of the creation: catches errors, looks at the page, clicks the
 * buttons, presses the arrow keys and space, types into fields, counts frames, then reports.
 */
export const SIM_HOOK = `<script>(function(){
var errs=[];var t0=Date.now();
function push(m){m=String(m||"").slice(0,200);if(m&&errs.indexOf(m)<0&&errs.length<10)errs.push(m);}
window.addEventListener("error",function(e){push(e.message||(e.target&&e.target.src?"Failed to load "+e.target.src:"error"));},true);
window.addEventListener("unhandledrejection",function(e){push("Unhandled: "+(e.reason&&e.reason.message||e.reason));});
var ce=console.error;console.error=function(){try{push([].slice.call(arguments).join(" "));}catch(x){}return ce.apply(console,arguments);};
window.alert=function(){};window.confirm=function(){return true;};window.prompt=function(){return "test";};
function visible(el){var r=el.getBoundingClientRect();var s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&s.display!=="none";}
function run(){var loadMs=Date.now()-t0;var muts=0;var mo=new MutationObserver(function(l){muts+=l.length;});mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});
var btns=[].slice.call(document.querySelectorAll("button,[role=button],input[type=button],input[type=submit]")).filter(visible);
var inputs=[].slice.call(document.querySelectorAll("input:not([type=button]):not([type=submit]):not([type=hidden]),textarea")).filter(visible);
var links=document.querySelectorAll("a[href]").length;var canv=document.querySelectorAll("canvas").length;
var small=0;btns.concat(inputs).forEach(function(el){var r=el.getBoundingClientRect();if(r.width<32||r.height<32)small++;});
var noAlt=[].slice.call(document.querySelectorAll("img")).filter(function(i){return !i.getAttribute("alt");}).length;
var overflow=document.documentElement.scrollWidth>innerWidth+4;var text=(document.body&&document.body.innerText||"").length;
inputs.slice(0,4).forEach(function(el){try{el.focus();el.value=el.type==="number"?"3":"test";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}catch(x){push(x.message);}});
var clicked=0,reacted=0;var i=0;
function nextClick(){if(i>=Math.min(btns.length,6)){keys();return;}var b=btns[i++];var before=muts;try{b.click();clicked++;}catch(x){push(x.message);}setTimeout(function(){if(muts>before)reacted++;nextClick();},180);}
function keys(){var before=muts;var target=document.activeElement&&document.activeElement!==document.body?document.activeElement:document;
["ArrowRight","ArrowLeft","ArrowUp"," ","ArrowDown"].forEach(function(k,j){setTimeout(function(){try{var o={key:k,code:k===" "?"Space":k,bubbles:true};target.dispatchEvent(new KeyboardEvent("keydown",o));setTimeout(function(){target.dispatchEvent(new KeyboardEvent("keyup",o));},60);}catch(x){}},j*90);});
setTimeout(function(){var keysReacted=muts>before;fps(function(f){mo.disconnect();
parent.postMessage({__cravioSim:{errors:errs,buttons:btns.length,inputs:inputs.length,links:links,canvases:canv,clicked:clicked,reacted:reacted,keysReacted:keysReacted||canv>0,smallTargets:small,overflowX:overflow,imagesNoAlt:noAlt,fps:f,loadMs:loadMs,textLength:text,width:innerWidth}},"*");});},600);}
function fps(cb){var n=0,s=performance.now();function f(){n++;if(performance.now()-s<1000)requestAnimationFrame(f);else cb(Math.round(n*1000/(performance.now()-s)));}requestAnimationFrame(f);}
nextClick();}
if(document.readyState==="complete")setTimeout(run,700);else window.addEventListener("load",function(){setTimeout(run,700);});
})();</script>`;

/** Adds the playtest right after <head> (so it sees early errors), or at the start. */
export function withSimHook(html: string): string {
  const m = html.match(/<head[^>]*>/i);
  if (m && m.index !== undefined)
    return html.slice(0, m.index + m[0].length) + SIM_HOOK + html.slice(m.index + m[0].length);
  return SIM_HOOK + html;
}

export function readSimReport(data: unknown): SimReport | null {
  const r = (data as { __cravioSim?: Partial<SimReport> } | null)?.__cravioSim;
  if (!r || typeof r !== "object") return null;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);
  return {
    errors: Array.isArray(r.errors)
      ? r.errors.filter((e): e is string => typeof e === "string").slice(0, 10)
      : [],
    buttons: n(r.buttons),
    inputs: n(r.inputs),
    links: n(r.links),
    canvases: n(r.canvases),
    clicked: n(r.clicked),
    reacted: n(r.reacted),
    keysReacted: !!r.keysReacted,
    smallTargets: n(r.smallTargets),
    overflowX: !!r.overflowX,
    imagesNoAlt: n(r.imagesNoAlt),
    fps: n(r.fps),
    loadMs: n(r.loadMs),
    textLength: n(r.textLength),
    width: n(r.width),
  };
}
