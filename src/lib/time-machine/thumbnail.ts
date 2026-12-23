// Auto-thumbnails: when a build finishes, a picture of the creation is taken in a hidden frame
// and kept in the "covers" bucket as <user>/thumb-<project>.jpg, so cards on My creations and
// in the community show it without running the whole creation.

import { COVER_BUCKET, isCoverUrl } from "@/lib/covers";
import { SNAPSHOT_HOOK, snapshotPreview } from "@/lib/preview-snapshot";

export const THUMB_WIDTH = 960;
export const THUMB_HEIGHT = 600;
export const THUMB_MAX = 640;

export function thumbnailPath(userId: string, projectId: string): string {
  return `${userId}/thumb-${projectId}.jpg`;
}

/** True for this person's own thumbnail of this creation in the covers bucket (any ?v=). */
export function isOwnThumbnailUrl(url: string, userId: string, projectId: string): boolean {
  if (!isCoverUrl(url)) return false;
  const marker = `/storage/v1/object/public/${COVER_BUCKET}/`;
  const at = url.indexOf(marker);
  if (at < 0) return false;
  return (
    decodeURIComponent(url.slice(at + marker.length).split("?")[0]) ===
    thumbnailPath(userId, projectId)
  );
}

/** The thumbnail to show, or null: only https addresses are shown. */
export function thumbnailOf(value: unknown): string | null {
  return typeof value === "string" && isCoverUrl(value) ? value : null;
}

/**
 * Games open on a title screen ("Tap to start"). Before the picture is taken, this presses start the
 * way a player would (Space / Enter, then a tap on the game canvas or a start button in the middle),
 * so the thumbnail shows real gameplay: the board, sprites and score. Pages that aren't games ignore it.
 */
export const AUTOPLAY_HOOK = `<script>(function(){function go(){try{
var o={bubbles:true,cancelable:true};
[' ','Enter'].forEach(function(k){var e={key:k,code:k===' '?'Space':'Enter',keyCode:k===' '?32:13,bubbles:true,cancelable:true};
window.dispatchEvent(new KeyboardEvent('keydown',e));document.dispatchEvent(new KeyboardEvent('keydown',e));
setTimeout(function(){window.dispatchEvent(new KeyboardEvent('keyup',e));document.dispatchEvent(new KeyboardEvent('keyup',e));},120);});
var x=innerWidth/2,y=innerHeight/2,t=document.elementFromPoint(x,y);
if(t&&(t.tagName==='CANVAS'||/^(start|play|go|▶|התחל|שחק|ابدأ|العب|старт|играть|empezar|jugar|jugar ahora)/i.test((t.textContent||'').trim()))){
var p={bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,isPrimary:true};
t.dispatchEvent(new PointerEvent('pointerdown',p));t.dispatchEvent(new MouseEvent('mousedown',p));
t.dispatchEvent(new PointerEvent('pointerup',p));t.dispatchEvent(new MouseEvent('mouseup',p));t.dispatchEvent(new MouseEvent('click',p));}
}catch(e){}}
addEventListener('message',function(e){if(e.data&&e.data.__cravioAutoplay)go();});})();</script>`;

/** Puts the snapshot (and start-the-game) scripts in the page, right after <head> (or at the start). */
export function withSnapshotHook(code: string): string {
  const hooks = SNAPSHOT_HOOK + AUTOPLAY_HOOK;
  const m = /<head[^>]*>/i.exec(code);
  if (!m) return hooks + code;
  const i = m.index + m[0].length;
  return code.slice(0, i) + hooks + code.slice(i);
}

/** How long after pressing start the picture is taken: long enough to see play, short enough not to lose. */
export const AUTOPLAY_SETTLE_MS = 1300;

/** True when a code string is worth a picture (an HTML page with something in it). */
export function canThumbnail(code: string | null | undefined): code is string {
  return !!code && code.length > 40 && /<(html|body|div|canvas|main|svg)\b/i.test(code);
}

/** Plays the creation in a hidden frame for a moment and returns a JPEG data URL of it. */
export function captureThumbnail(code: string, settleMs = 1800): Promise<string | null> {
  if (typeof document === "undefined" || !canThumbnail(code)) return Promise.resolve(null);
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    Object.assign(frame.style, {
      // On screen but invisible: browsers pause animation in frames placed off screen, and then a
      // game would never leave its title screen for the picture.
      position: "fixed",
      left: "0",
      top: "0",
      opacity: "0",
      zIndex: "-1",
      width: `${THUMB_WIDTH}px`,
      height: `${THUMB_HEIGHT}px`,
      border: "0",
      pointerEvents: "none",
    });
    let finished = false;
    const finish = (v: string | null) => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      frame.remove();
      resolve(v);
    };
    const guard = setTimeout(() => finish(null), settleMs + AUTOPLAY_SETTLE_MS + 9000);
    frame.onload = () => {
      setTimeout(() => {
        // Press start, let a moment of play happen, then take the picture.
        frame.contentWindow?.postMessage({ __cravioAutoplay: 1 }, "*");
        setTimeout(() => {
          void snapshotPreview(frame.contentWindow, THUMB_MAX, 6000).then(finish);
        }, AUTOPLAY_SETTLE_MS);
      }, settleMs);
    };
    frame.srcdoc = withSnapshotHook(code);
    document.body.appendChild(frame);
  });
}

/**
 * True when a captured frame shows nothing: one flat colour (a black canvas, a blank page) with
 * almost no pixels that stand out. `rgba` is image data (4 bytes a pixel); a sample is enough.
 */
export function frameLooksBlank(rgba: ArrayLike<number>): boolean {
  const px = Math.floor(rgba.length / 4);
  if (px === 0) return true;
  const step = Math.max(1, Math.floor(px / 4000));
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < px; i += step) { r += rgba[i * 4]; g += rgba[i * 4 + 1]; b += rgba[i * 4 + 2]; n++; }
  r /= n; g /= n; b /= n;
  let off = 0;
  for (let i = 0; i < px; i += step) {
    const d = Math.abs(rgba[i * 4] - r) + Math.abs(rgba[i * 4 + 1] - g) + Math.abs(rgba[i * 4 + 2] - b);
    if (d > 60) off++;
  }
  return off / n < 0.004;
}

/** The bytes of a data URL, for upload. */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const m = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl);
  if (!m) return null;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: m[1] });
}

/** A missing thumbnail_url column (before the database update) reads as this. */
export function thumbnailColumnMissing(error: unknown): boolean {
  const msg =
    typeof error === "object" && error && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error ?? "");
  return /thumbnail_url/.test(msg);
}
