export type CardProject = {
  id: string;
  name: string;
  is_published: boolean;
  publish_slug: string | null;
  /** Optional: a published creation seen by others has no share link of its own here. */
  share_id?: string | null;
  share_permission?: string | null;
};

/**
 * The best address for a creation: its published page, else its share link, else the
 * builder (which only the owner can open).
 */
export function creationLink(p: CardProject, origin: string): { url: string; isPublic: boolean } {
  if (p.is_published && p.publish_slug)
    return { url: `${origin}/p/${encodeURIComponent(p.publish_slug)}`, isPublic: true };
  if (p.share_permission && p.share_permission !== "none" && p.share_id)
    return { url: `${origin}/s/${encodeURIComponent(p.share_id)}`, isPublic: true };
  return { url: `${origin}/build/${p.id}`, isPublic: false };
}
