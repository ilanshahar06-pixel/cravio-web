import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ownCoverPath } from "./covers";
import { isOwnThumbnailUrl, thumbnailPath } from "./time-machine/thumbnail";

/** Deletes public cover objects and clears their references when a creation is unpublished. */
export async function removeProjectArtOnUnpublish(projectId: string, userId?: string): Promise<void> {
  let query = supabaseAdmin.from("projects").select("owner_id, cover_url, thumbnail_url").eq("id", projectId);
  if (userId) query = query.eq("owner_id", userId);
  const { data: row, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return;
  const art = row as { owner_id: string; cover_url?: string | null; thumbnail_url?: string | null };
  const paths: string[] = [];
  try {
    const cover = ownCoverPath(art.cover_url, art.owner_id);
    if (cover) paths.push(cover);
  } catch {
    /* A malformed legacy URL is cleared below even if it cannot map to an object. */
  }
  if (art.thumbnail_url && isOwnThumbnailUrl(art.thumbnail_url, art.owner_id, projectId)) paths.push(thumbnailPath(art.owner_id, projectId));
  if (paths.length) {
    const { error: removeError } = await supabaseAdmin.storage.from("covers").remove(paths);
    if (removeError) throw new Error("UNPUBLISH_ART_FAILED");
  }
  let update = supabaseAdmin.from("projects").update({ cover_url: null, thumbnail_url: null } as never).eq("id", projectId);
  if (userId) update = update.eq("owner_id", userId);
  const { error: clearError } = await update;
  if (clearError) throw new Error(clearError.message);
}
