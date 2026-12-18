/**
 * Silent self-healing for the builder preview. A game or animation loop built on
 * requestAnimationFrame dies for good when one frame throws before it schedules the next one.
 * This hook catches such a frame, keeps the loop alive on the next frame and tells the builder
 * once (`__cravioHealed`). A loop that keeps failing frame after frame is a real bug: after
 * MAX_FAILS frames in a row it is left to stop and its error goes to the builder as usual
 * (`__cravioError`), so the fix flow still sees it. Nothing in the creation's code is changed.
 *
 * Plain ES5 text, injected before the creation's own scripts.
 */
export const HEAL_MAX_FAILS = 90;

export const HEAL_SCRIPT = String.raw`(function(){
  var w = window, raf = w.requestAnimationFrame;
  if (!raf || w.__cravioHeal) return;
  w.__cravioHeal = 1;
  var MAX = ${HEAL_MAX_FAILS}, told = false, fails = new WeakMap(), current = null, again = false;
  function post(msg){ try { parent.postMessage(msg, "*"); } catch (e) {} }
  function healed(){ if (!told) { told = true; post({ __cravioHealed: 1 }); } }
  w.requestAnimationFrame = function(cb){
    if (typeof cb !== "function") return raf.call(w, cb);
    if (cb === current) again = true;
    return raf.call(w, function(t){
      var prev = current, prevAgain = again;
      current = cb; again = false;
      try {
        cb(t);
        fails.set(cb, 0);
      } catch (err) {
        var n = (fails.get(cb) || 0) + 1;
        fails.set(cb, n);
        if (n < MAX) {
          healed();
          // Only revive the loop when the frame threw before scheduling its next frame.
          if (!again) w.requestAnimationFrame(cb);
        } else {
          var m = String(err && err.message || err || "");
          post({ __cravioError: (m + " (animation loop)").slice(0, 300) });
        }
      } finally {
        current = prev; again = prevAgain;
      }
    });
  };
})();`;

export const HEAL_HOOK = `<script>${HEAL_SCRIPT}</script>`;

/** The creation's HTML with the heal hook first, keeping its <!DOCTYPE> first (standards mode). */
export function withHeal(code: string): string {
  const m = /^\s*<!doctype[^>]*>/i.exec(code);
  return m ? m[0] + HEAL_HOOK + code.slice(m[0].length) : HEAL_HOOK + code;
}
