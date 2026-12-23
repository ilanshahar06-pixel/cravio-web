/**
 * Tells a creator's followers, and everyone signed up for its teaser, about a newly launched creation. Only the first publish of a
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
  // Everyone who pre-registered for the teaser hears about the launch too (once each).
  const signups = await db
    .from("teaser_signups" as never)
    .select("user_id")
    .eq("project_id", projectId)
    .limit(20000)
    .then((r) => (r.error ? [] : ((r.data ?? []) as unknown as { user_id: string }[])), () => []);
  const recipients = [...new Set([...(followers ?? []).map((f) => f.follower_id), ...signups.map((s) => s.user_id)])];
  const rows = recipients
    .filter((id) => id !== creatorId)
    .map((id) => ({
      recipient_id: id,
      creator_id: creatorId,
      project_id: projectId,
      project_name: name.slice(0, 120),
      publish_slug: slug,
    }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("creator_notifications").insert(rows.slice(i, i + 500));
    if (error) return i;
  }
  // Followers and launch-list signups also get a Web Push alert (a quiet no-op when push is not set up).
  try {
    const { pushToUsers } = await import("@/lib/push/push.server");
    const { keepWorking } = await import("@/lib/keep-working.server");
    await keepWorking(pushToUsers(rows.map((r) => r.recipient_id), "launch", { name, url: `/p/${slug}`, tag: `cravio-launch-${projectId}` }));
  } catch {
    // Alerts in the app were saved already.
  }
  return rows.length;
}
