// Game keys for the builder preview: while the person is over (or playing in) the preview, the
// keys games use are kept from scrolling the builder and handed to the creation inside the iframe.

/** The keys games listen for, by `code`. */
export const GAME_KEY_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "Enter",
  "NumpadEnter",
]);

export type KeyLike = {
  code: string;
  key: string;
  keyCode: number;
  which: number;
  type: string;
  repeat?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
};

/** True for a place the person is typing in the builder (those keys are theirs, not the game's). */
export function isTyping(target: EventTarget | null | undefined): boolean {
  const el = target as (HTMLElement & { isContentEditable?: boolean }) | null | undefined;
  if (!el || typeof el !== "object" || !("tagName" in el)) return false;
  const tag = String(el.tagName).toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!el.isContentEditable;
}

/** Whether this key should go to the game instead of the builder. */
export function shouldForward(e: KeyLike, previewActive: boolean): boolean {
  if (!previewActive) return false;
  if (e.type !== "keydown" && e.type !== "keyup") return false;
  if (e.ctrlKey || e.metaKey || e.altKey) return false; // builder shortcuts stay the builder's
  if (isTyping(e.target)) return false;
  return GAME_KEY_CODES.has(e.code);
}

/** The message the preview's bridge turns back into a key event. */
export function keyMessage(e: KeyLike) {
  return {
    __cravioKey: {
      type: e.type,
      key: e.key,
      code: e.code,
      keyCode: e.keyCode,
      which: e.which || e.keyCode,
      repeat: !!e.repeat,
      shiftKey: !!e.shiftKey,
    },
  };
}

/**
 * Runs inside the preview. Rebuilds each forwarded key as a real KeyboardEvent (with keyCode and
 * which, which the constructor ignores, set by hand for older games) and fires it once on the
 * focused element, so it bubbles to the canvas, body, document and window listeners exactly once.
 * Only messages from the builder page itself are accepted.
 */
export const KEYBOARD_BRIDGE_HOOK = `<script>(function(){window.addEventListener("message",function(e){if(e.source!==parent)return;var k=e.data&&e.data.__cravioKey;if(!k||(k.type!=="keydown"&&k.type!=="keyup"))return;var ev;try{ev=new KeyboardEvent(k.type,{key:k.key,code:k.code,repeat:!!k.repeat,shiftKey:!!k.shiftKey,bubbles:true,cancelable:true,composed:true})}catch(x){return}try{Object.defineProperty(ev,"keyCode",{get:function(){return k.keyCode}});Object.defineProperty(ev,"which",{get:function(){return k.which}})}catch(x){}var t=document.activeElement&&document.activeElement!==document.documentElement?document.activeElement:(document.body||document);t.dispatchEvent(ev)})})();</script>`;
