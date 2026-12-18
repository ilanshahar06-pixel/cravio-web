// Scripts added to each screen card on the multi-screen canvas. Cards run the creation's own code,
// so the builder treats every message from them as untrusted.

/** JSON that is safe inside a <script>. */
function inline(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/\u2028|\u2029/g, " ");
}

/**
 * Shared state: cards are sandboxed and have no real localStorage, so each gets one in memory,
 * seeded from the canvas, and every change is sent to the canvas and from there to the others.
 */
export function stateHook(snapshot: Record<string, string>): string {
  return `<script>(function(){var d=${inline(snapshot)},q=function(k){return Object.prototype.hasOwnProperty.call(d,k)};var s={getItem:function(k){k=String(k);return q(k)?d[k]:null},setItem:function(k,v){k=String(k);v=String(v);d[k]=v;try{parent.postMessage({__cvState:{k:k,v:v}},"*")}catch(e){}},removeItem:function(k){k=String(k);delete d[k];try{parent.postMessage({__cvState:{k:k,v:null}},"*")}catch(e){}},clear:function(){Object.keys(d).forEach(function(k){s.removeItem(k)})},key:function(i){return Object.keys(d)[i]||null}};Object.defineProperty(s,"length",{get:function(){return Object.keys(d).length}});try{Object.defineProperty(window,"localStorage",{value:s,configurable:true})}catch(e){}addEventListener("message",function(m){var x=m.data&&m.data.__cvStateSet;if(!x||m.source!==parent)return;var k=String(x.k);if(x.v===null)delete d[k];else d[k]=String(x.v);try{dispatchEvent(new StorageEvent("storage",{key:k,newValue:x.v}))}catch(e){}try{dispatchEvent(new CustomEvent("cravio:state",{detail:{key:k}}))}catch(e){}})})();</script>`;
}

/** Shows one screen of the creation in a card. */
export function showScreenHook(screen: string, all: string[], marked: boolean): string {
  return `<script>(function(){var id=${inline(screen)},all=${inline(all)},m=${marked ? "true" : "false"};function el(s){return m?document.querySelector('[data-screen="'+s.replace(/"/g,"")+'"]'):document.getElementById(s)}function show(){if(typeof window.cravioGo==="function"){try{window.cravioGo(id);return}catch(e){}}for(var i=0;i<all.length;i++){var e=el(all[i]);if(!e)continue;if(all[i]===id){e.classList.remove("hidden");e.style.display="";if(getComputedStyle(e).display==="none")e.style.display="block"}else e.style.display="none"}}function go(){show();setTimeout(show,60)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(go,0)});else setTimeout(go,0)})();</script>`;
}

/**
 * "Select element" mode: every clickable from the source glows, and pressing one tells the canvas
 * which one it was (by its data-cv-i index) and where it sits in the card.
 */
export const SELECT_HOOK = `<script>(function(){var on=false,st=document.createElement("style");st.textContent="[data-cv-i]{outline:2px dashed rgba(34,211,238,.9)!important;outline-offset:2px!important;box-shadow:0 0 14px rgba(34,211,238,.55)!important;cursor:crosshair!important}[data-cv-i]:hover{outline-color:#e879f9!important;box-shadow:0 0 18px rgba(232,121,249,.8)!important}";function set(v){on=v;if(on){(document.head||document.documentElement).appendChild(st)}else if(st.parentNode){st.parentNode.removeChild(st)}}var drag=false;function pick(e){if(!on)return;var t=e.target&&e.target.closest&&e.target.closest("[data-cv-i]");e.preventDefault();e.stopPropagation();if(!t||e.type!=="pointerdown")return;var r=t.getBoundingClientRect();drag=true;parent.postMessage({__cvAnchor:{i:Number(t.getAttribute("data-cv-i")),label:(t.innerText||t.getAttribute("aria-label")||"").trim().replace(/\\s+/g," ").slice(0,30),x:r.left+r.width/2,y:r.top+r.height/2}},"*")}document.addEventListener("pointermove",function(e){if(on&&drag)parent.postMessage({__cvDrag:{x:e.clientX,y:e.clientY,up:false}},"*")},true);document.addEventListener("pointerup",function(e){if(!on||!drag)return;drag=false;parent.postMessage({__cvDrag:{x:e.clientX,y:e.clientY,up:true}},"*")},true);["pointerdown","mousedown","click","touchstart"].forEach(function(t){document.addEventListener(t,pick,true)});addEventListener("message",function(m){if(m.source!==parent||!m.data)return;if("__cvSelect" in m.data)set(!!m.data.__cvSelect)})})();</script>`;

export type AnchorPick = { i: number; label: string; x: number; y: number };

/** The anchor from a card message, cleaned, or null. */
export function readAnchor(data: unknown): AnchorPick | null {
  const a = (data as { __cvAnchor?: Record<string, unknown> } | null)?.__cvAnchor;
  if (!a || typeof a !== "object") return null;
  const i = a.i;
  if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i > 100000) return null;
  const num = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(-5000, Math.min(5000, v)) : 0;
  const label = typeof a.label === "string" ? a.label.replace(/[<>\n\r]/g, " ").slice(0, 30) : "";
  return { i, label, x: num(a.x), y: num(a.y) };
}

/** A drag that started on an anchor, in the card's own coordinates, or null. */
export function readDrag(data: unknown): { x: number; y: number; up: boolean } | null {
  const d = (data as { __cvDrag?: Record<string, unknown> } | null)?.__cvDrag;
  if (!d || typeof d.x !== "number" || typeof d.y !== "number") return null;
  if (!Number.isFinite(d.x) || !Number.isFinite(d.y)) return null;
  const c = (v: number) => Math.max(-5000, Math.min(5000, v));
  return { x: c(d.x), y: c(d.y), up: d.up === true };
}

export const MAX_STATE_KEYS = 200;
export const MAX_STATE_VALUE = 50_000;

/** A shared-state change from a card, cleaned, or null. */
export function readStateChange(data: unknown): { k: string; v: string | null } | null {
  const s = (data as { __cvState?: { k?: unknown; v?: unknown } } | null)?.__cvState;
  if (!s || typeof s.k !== "string" || s.k.length > 200) return null;
  if (s.v === null) return { k: s.k, v: null };
  if (typeof s.v !== "string" || s.v.length > MAX_STATE_VALUE) return null;
  return { k: s.k, v: s.v };
}
