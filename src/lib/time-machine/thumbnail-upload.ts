// Browser side of auto-thumbnails: take the picture, upload it over the previous one, and save
// its address on the creation. Every failure (no bucket yet, no column yet, offline) is quiet.

import { supabase } from "@/integrations/supabase/client";
import { COVER_BUCKET } from "@/lib/covers";
import { captureThumbnail, dataUrlToBlob, frameLooksBlank, thumbnailPath } from "./thumbnail";

export async function refreshThumbnail(
  code: string,
  ownerId: string,
  projectId: string,
  save: (url: string) => Promise<unknown>,
): Promise<string | null> {
  try {
    // Games get a second, later try if the first frame was still blank (a canvas that hadn't drawn).
    let dataUrl = await captureThumbnail(code);
    if (dataUrl && (await isBlankImage(dataUrl))) dataUrl = await captureThumbnail(code, 3200);
    if (!dataUrl || (await isBlankImage(dataUrl))) return null;
    const blob = dataUrlToBlob(dataUrl);
    if (!blob || blob.size < 1500) return null;
    const path = thumbnailPath(ownerId, projectId);
    const bucket = supabase.storage.from(COVER_BUCKET);
    const { error } = await bucket.upload(path, blob, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "60",
    });
    if (error) return null;
    const url = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
    await save(url);
    return url;
  } catch {
    return null;
  }
}

/** Never keep a black or empty picture as a creation's thumbnail. */
async function isBlankImage(dataUrl: string): Promise<boolean> {
  try {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 60;
    const ctx = c.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return frameLooksBlank(ctx.getImageData(0, 0, c.width, c.height).data);
  } catch {
    return false;
  }
}

/**
 * One capture at a time, page-wide: a list of creations without pictures asks for them in turn,
 * so the page never runs several hidden previews at once.
 */
let queue: Promise<unknown> = Promise.resolve();
export function queueThumbnail<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => null);
  return run;
}

/**
 * True when a loaded picture is one flat colour (an old black-canvas thumbnail). Needs the image
 * loaded with crossOrigin="anonymous"; a picture that can't be read counts as fine.
 */
export function imageLooksBlank(img: HTMLImageElement): boolean {
  try {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 60;
    const ctx = c.getContext("2d");
    if (!ctx || !img.naturalWidth) return false;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return frameLooksBlank(ctx.getImageData(0, 0, c.width, c.height).data);
  } catch {
    return false;
  }
}
