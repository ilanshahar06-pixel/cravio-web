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

/** Puts the snapshot script in the page, right after <head> (or at the start). */
export function withSnapshotHook(code: string): string {
  const m = /<head[^>]*>/i.exec(code);
  if (!m) return SNAPSHOT_HOOK + code;
  const i = m.index + m[0].length;
  return code.slice(0, i) + SNAPSHOT_HOOK + code.slice(i);
}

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
      position: "fixed",
      left: "-10000px",
      top: "0",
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
    const guard = setTimeout(() => finish(null), settleMs + 9000);
    frame.onload = () => {
      setTimeout(() => {
        void snapshotPreview(frame.contentWindow, THUMB_MAX, 6000).then(finish);
      }, settleMs);
    };
    frame.srcdoc = withSnapshotHook(code);
    document.body.appendChild(frame);
  });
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
