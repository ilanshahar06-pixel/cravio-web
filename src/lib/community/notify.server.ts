/**
 * Tells a creator's followers about a newly published creation. Only the first publish of a
 * creation sends alerts, so updating it never spams followers. Returns how many were told.
 */
export async function notifyFollowersOfPublish(
  projectId: string,
  creatorId: string,
  name: string,
  slug: string,
): Promise<number> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { count } = await db
    .from("creator_notifications")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId);
  if (count && count > 0) return 0;
  const { data: followers } = await db
    .from("creator_follows")
    .select("follower_id")
    .eq("creator_id", creatorId)
    .limit(5000);
  const rows = (followers ?? [])
    .filter((f) => f.follower_id !== creatorId)
    .map((f) => ({
      recipient_id: f.follower_id,
      creator_id: creatorId,
      project_id: projectId,
      project_name: name.slice(0, 120),
      publish_slug: slug,
    }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("creator_notifications").insert(rows.slice(i, i + 500));
    if (error) return i;
  }
  return rows.length;
}
