// Browser side of auto-thumbnails: take the picture, upload it over the previous one, and save
// its address on the creation. Every failure (no bucket yet, no column yet, offline) is quiet.

import { supabase } from "@/integrations/supabase/client";
import { COVER_BUCKET } from "@/lib/covers";
import { captureThumbnail, dataUrlToBlob, thumbnailPath } from "./thumbnail";

export async function refreshThumbnail(
  code: string,
  ownerId: string,
  projectId: string,
  save: (url: string) => Promise<unknown>,
): Promise<string | null> {
  try {
    const dataUrl = await captureThumbnail(code);
    const blob = dataUrl ? dataUrlToBlob(dataUrl) : null;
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
