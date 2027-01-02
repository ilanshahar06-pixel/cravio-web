// How a creation is shown live inside a small card: the real page, at a desktop-sized 16:9
// viewport scaled down to the card, and never scrollable (no bars, no wheel or touch scroll).

/** The virtual screen a card preview renders at, then scales to the card (16:9, true to the app). */
export const CARD_VIEW_W = 1280;
export const CARD_VIEW_H = 720;

export const NO_SCROLL_STYLE =
  "<style>html,body{overflow:hidden!important;scrollbar-width:none!important;-ms-overflow-style:none!important;overscroll-behavior:none!important}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}</style>";

/**
 * Sandboxed card previews have no real storage, and reading it throws, which can leave an app
 * blank. Each card gets an empty in-memory localStorage/sessionStorage instead.
 */
export const MEMORY_STORAGE_HOOK =
  '<script>(function(){function m(){var d={};return{getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[String(k)]=String(v)},removeItem:function(k){delete d[String(k)]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}["localStorage","sessionStorage"].forEach(function(n){try{window[n].getItem("x")}catch(e){try{Object.defineProperty(window,n,{value:m(),configurable:true})}catch(_){}}})})();</script>';

/**
 * A card preview never takes focus or scrolls the page around it: inside the card, focus() and
 * scrollIntoView() do nothing and autofocus is dropped, so a game that focuses its canvas on load
 * cannot pull the list down to its card.
 */
export const NO_FOCUS_HOOK =
  '<script>(function(){var n=function(){};try{HTMLElement.prototype.focus=n;SVGElement.prototype.focus=n;Element.prototype.scrollIntoView=n;window.focus=n}catch(e){}function d(){try{document.querySelectorAll("[autofocus]").forEach(function(e){e.removeAttribute("autofocus")})}catch(e){}}d();document.addEventListener("DOMContentLoaded",d)})();</script>';

/** The creation's page with scrolling switched off, placed in <head> so the page keeps its mode. */
export function cardPreviewDoc(code: string): string {
  const m = /<head[^>]*>/i.exec(code);
  if (m) {
    const i = m.index + m[0].length;
    return code.slice(0, i) + NO_SCROLL_STYLE + MEMORY_STORAGE_HOOK + NO_FOCUS_HOOK + code.slice(i);
  }
  const doctype = /^\s*<!doctype[^>]*>/i.exec(code);
  if (doctype) return doctype[0] + NO_SCROLL_STYLE + MEMORY_STORAGE_HOOK + NO_FOCUS_HOOK + code.slice(doctype[0].length);
  return NO_SCROLL_STYLE + MEMORY_STORAGE_HOOK + NO_FOCUS_HOOK + code;
}

/** The scale that makes the virtual screen cover a card box of this size (no distortion). */
export function cardScale(boxW: number, boxH: number): number {
  if (boxW <= 0 || boxH <= 0) return 0.25;
  return Math.max(boxW / CARD_VIEW_W, boxH / CARD_VIEW_H);
}

/**
 * The virtual screen for a card of any shape: as wide as a desktop and exactly the card's own
 * proportions, so it fills the card with nothing cut off. Near-square cards get a narrower screen.
 */
export function liveView(boxW: number, boxH: number): { width: number; height: number; scale: number } {
  if (boxW <= 0 || boxH <= 0) return { width: CARD_VIEW_W, height: CARD_VIEW_H, scale: 0.25 };
  const scale = Math.max(boxW / CARD_VIEW_W, boxH / 960);
  return { width: Math.round(boxW / scale), height: Math.round(boxH / scale), scale };
}
