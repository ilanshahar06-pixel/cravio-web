import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Heart, Loader2, Repeat2, Rocket } from "lucide-react";
import { SOCIAL_COPY } from "@/lib/arcade/social";
import { fill } from "@/lib/teaser";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useCreatorAccount } from "@/lib/creator-account";
import { CREATOR_COPY } from "@/lib/creator-copy";
import { useHydrated } from "@/components/AuthSkeleton";
import { useI18n } from "@/lib/i18n";
import { useAccountPrefs } from "@/lib/account-prefs";
import { FeedbackInbox, useFeedbackInbox } from "@/components/feedback/CreatorFeedback";

export function CreatorNotifications() {
  const [open, setOpen] = useState(false);
  const { lang, dir } = useI18n();
  const c = CREATOR_COPY[lang];
  const { data: viewerId } = useCreatorAccount();
  const hydrated = useHydrated();
  const qc = useQueryClient();
  // "Alerts from creators you follow" off in settings: the list stays reachable, without the unread badge.
  const prefs = useAccountPrefs();
  const alerts = useQuery({ queryKey: ["creator-alerts", viewerId], enabled: !!viewerId, queryFn: async () => {
    if (!viewerId) return [];
    const { data, error } = await supabase.from("creator_notifications").select("id,project_name,publish_slug,read_at,created_at").eq("recipient_id", viewerId).order("created_at", { ascending: false }).limit(30);
    if (error) throw error;
    return data ?? [];
  } });
  // Likes and remixes of your creations. Before that table exists, simply none (never an error).
  const activity = useQuery({ queryKey: ["creator-activity", viewerId], enabled: !!viewerId, retry: false, queryFn: async () => {
    if (!viewerId) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).from("creator_activity").select("id,kind,actor_id,project_name,publish_slug,read_at,created_at").eq("recipient_id", viewerId).order("created_at", { ascending: false }).limit(30);
    if (error) return [];
    const rows = (data ?? []) as { id: string; kind: "like" | "remix"; actor_id: string; project_name: string; publish_slug: string | null; read_at: string | null; created_at: string }[];
    const ids = [...new Set(rows.map((r) => r.actor_id))];
    const { data: names } = ids.length ? await supabase.from("creator_profiles").select("user_id,display_name").in("user_id", ids) : { data: [] };
    const nameOf = new Map((names ?? []).map((n) => [n.user_id, n.display_name]));
    return rows.map((r) => ({ ...r, actor: nameOf.get(r.actor_id) || "Cravio Creator" }));
  } });
  const sc = SOCIAL_COPY[lang] ?? SOCIAL_COPY.en;
  // Feedback from people who tried your creations (before that table exists: none).
  const feedback = useFeedbackInbox(!!viewerId);
  const read = useMutation({ mutationFn: async () => {
    if (!viewerId) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("creator_notifications").update({ read_at: now }).eq("recipient_id", viewerId).is("read_at", null);
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("creator_activity").update({ read_at: now }).eq("recipient_id", viewerId).is("read_at", null);
    void qc.invalidateQueries({ queryKey: ["creator-activity", viewerId] });
  }, onSuccess: () => void qc.invalidateQueries({ queryKey: ["creator-alerts", viewerId] }), onError: () => toast.error(c.alertError) });
  if (!hydrated || !viewerId) return null;
  const activityUnread = activity.data?.filter((a) => !a.read_at).length ?? 0;
  const feedbackUnread = feedback.data?.ready ? feedback.data.unread : 0;
  const unread = (prefs.data?.notifyFollowing === false ? 0 : (alerts.data?.filter((a) => !a.read_at).length ?? 0)) + activityUnread + feedbackUnread;
  // One list, newest first: new creations from people you follow, and likes / remixes of yours.
  type Item = { id: string; kind: "publish" | "like" | "remix"; text: string; href: string | null; read: boolean; at: string };
  const items: Item[] = [
    ...(alerts.data ?? []).map((a): Item => ({ id: `n:${a.id}`, kind: "publish", text: a.project_name, href: `/p/${a.publish_slug}`, read: !!a.read_at, at: a.created_at })),
    ...(activity.data ?? []).map((a): Item => ({ id: `a:${a.id}`, kind: a.kind, text: fill(a.kind === "like" ? sc.like : sc.remix, { name: a.actor, project: a.project_name }), href: a.publish_slug ? `/p/${a.publish_slug}` : null, read: !!a.read_at, at: a.created_at })),
  ].sort((x, y) => y.at.localeCompare(x.at));
  return <>
    <Button variant="outline" size="icon" aria-label={c.alerts} title={c.alerts} className="relative shrink-0" onClick={() => { setOpen(true); void alerts.refetch(); void activity.refetch(); void feedback.refetch(); }}><Bell />{unread > 0 && <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{unread}</span>}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent dir={dir} className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-popover">
      <DialogTitle className="tracking-normal">{c.alerts}</DialogTitle><DialogDescription>{c.newCreation}</DialogDescription>
      {alerts.isPending ? <Loader2 className="motion-safe:animate-spin" /> : alerts.isError ? <div role="alert"><p>{c.alertError}</p><Button variant="outline" onClick={() => void alerts.refetch()}>{c.retry}</Button></div> : !items.length ? (feedback.data?.ready && feedback.data.items.length ? null : <p className="py-8 text-center text-sm text-muted-foreground">{c.noAlerts}</p>) : <div className="divide-y divide-border">{items.map((a) => {
        const Icon = a.kind === "like" ? Heart : a.kind === "remix" ? Repeat2 : Rocket;
        const body = <><Icon className={`h-5 w-5 shrink-0 ${a.kind === "like" ? "text-pink-500" : "text-accent"}`} /><span className="min-w-0 break-words text-sm" dir="auto">{a.text}</span>{!a.read && <span className="ms-auto h-2 w-2 shrink-0 rounded-full bg-primary" />}</>;
        const cls = `flex min-w-0 items-center gap-3 py-3 ${a.read ? "text-muted-foreground" : "text-foreground"}`;
        return a.href ? <a key={a.id} href={a.href} className={cls}>{body}</a> : <div key={a.id} className={cls}>{body}</div>;
      })}</div>}
      <FeedbackInbox enabled={!!viewerId} />
      {unread - feedbackUnread > 0 && <Button variant="outline" disabled={read.isPending} onClick={() => read.mutate()}><CheckCheck />{c.markRead}</Button>}
    </DialogContent></Dialog>
  </>;
}