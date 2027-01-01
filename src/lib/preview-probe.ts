// Asks the running preview which element sits under given points, so visual feedback can name
// what was marked ("button "Start""). The preview is sandboxed without same-origin, so this goes
// through postMessage; a creation that does not answer just leaves the names out.
import type { Point } from "./annotations";

/** Script added to the preview: answers `{__cravioProbe:{id,points}}` with element descriptions. */
export const PROBE_HOOK = `<script>(function(){var PO="";try{PO=new URL(document.referrer).origin}catch(e){}function d(e){if(!e||e===document.body||e===document.documentElement)return null;var t=e.tagName.toLowerCase();var x=(e.innerText||e.getAttribute("alt")||e.getAttribute("placeholder")||e.getAttribute("aria-label")||"").trim().replace(/\\s+/g," ").slice(0,40);return t+(e.id?"#"+e.id:"")+(x?' "'+x+'"':"")}addEventListener("message",function(m){var q=m.data&&m.data.__cravioProbe;if(!q||m.source!==parent||m.origin!==PO)return;var items=(q.points||[]).slice(0,40).map(function(p){try{return d(document.elementFromPoint(p[0]*innerWidth,p[1]*innerHeight))}catch(_){return null}});parent.postMessage({__cravioProbeResult:{id:q.id,items:items}},"*")})})();</script>`;

/** Reads an answer to a probe: one short string or null per point. */
export function readProbeResult(
  data: unknown,
  id: string,
  count: number,
): (string | null)[] | null {
  const r = (data as { __cravioProbeResult?: { id?: unknown; items?: unknown } } | null)
    ?.__cravioProbeResult;
  if (!r || r.id !== id || !Array.isArray(r.items)) return null;
  return Array.from({ length: count }, (_, i) => {
    const v = (r.items as unknown[])[i];
    return typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : null;
  });
}

/** Names the elements under the points in the preview, or nulls after `timeout` ms. */
export function probePreview(
  win: Window | null | undefined,
  points: Point[],
  timeout = 800,
): Promise<(string | null)[]> {
  const none = points.map(() => null);
  if (!win || points.length === 0) return Promise.resolve(none);
  const id = Math.random().toString(36).slice(2);
  return new Promise((resolve) => {
    const done = (items: (string | null)[]) => {
      window.removeEventListener("message", onMsg);
      clearTimeout(timer);
      resolve(items);
    };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== win || e.origin !== "null") return;
      const items = readProbeResult(e.data, id, points.length);
      if (items) done(items);
    };
    const timer = setTimeout(() => done(none), timeout);
    window.addEventListener("message", onMsg);
    win.postMessage({ __cravioProbe: { id, points } }, "*");
  });
}
