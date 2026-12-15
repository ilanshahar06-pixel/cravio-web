import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Loader2, Rocket } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useCreatorAccount } from "@/lib/creator-account";
import { CREATOR_COPY } from "@/lib/creator-copy";
import { useI18n } from "@/lib/i18n";
import { useAccountPrefs } from "@/lib/account-prefs";

export function CreatorNotifications() {
  const [open, setOpen] = useState(false);
  const { lang, dir } = useI18n();
  const c = CREATOR_COPY[lang];
  const { data: viewerId } = useCreatorAccount();
  const qc = useQueryClient();
  // "Alerts from creators you follow" off in settings: the list stays reachable, without the unread badge.
  const prefs = useAccountPrefs();
  const alerts = useQuery({ queryKey: ["creator-alerts", viewerId], enabled: !!viewerId, queryFn: async () => {
    if (!viewerId) return [];
    const { data, error } = await supabase.from("creator_notifications").select("id,project_name,publish_slug,read_at,created_at").eq("recipient_id", viewerId).order("created_at", { ascending: false }).limit(30);
    if (error) throw error;
    return data ?? [];
  } });
  const read = useMutation({ mutationFn: async () => {
    if (!viewerId) return;
    const { error } = await supabase.from("creator_notifications").update({ read_at: new Date().toISOString() }).eq("recipient_id", viewerId).is("read_at", null);
    if (error) throw error;
  }, onSuccess: () => void qc.invalidateQueries({ queryKey: ["creator-alerts", viewerId] }), onError: () => toast.error(c.alertError) });
  if (!viewerId) return null;
  const unread = prefs.data?.notifyFollowing === false ? 0 : (alerts.data?.filter((a) => !a.read_at).length ?? 0);
  return <>
    <Button variant="outline" size="icon" aria-label={c.alerts} title={c.alerts} className="relative shrink-0" onClick={() => { setOpen(true); void alerts.refetch(); }}><Bell />{unread > 0 && <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{unread}</span>}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent dir={dir} className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-popover">
      <DialogTitle className="tracking-normal">{c.alerts}</DialogTitle><DialogDescription>{c.newCreation}</DialogDescription>
      {alerts.isPending ? <Loader2 className="motion-safe:animate-spin" /> : alerts.isError ? <div role="alert"><p>{c.alertError}</p><Button variant="outline" onClick={() => void alerts.refetch()}>{c.retry}</Button></div> : !alerts.data?.length ? <p className="py-8 text-center text-sm text-muted-foreground">{c.noAlerts}</p> : <div className="divide-y divide-border">{alerts.data.map((a) => <a key={a.id} href={`/p/${a.publish_slug}`} className={`flex min-w-0 items-center gap-3 py-3 ${a.read_at ? "text-muted-foreground" : "text-foreground"}`}><Rocket className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words text-sm">{a.project_name}</span>{!a.read_at && <span className="ms-auto h-2 w-2 shrink-0 rounded-full bg-primary" />}</a>)}</div>}
      {unread > 0 && <Button variant="outline" disabled={read.isPending} onClick={() => read.mutate()}><CheckCheck />{c.markRead}</Button>}
    </DialogContent></Dialog>
  </>;
}