import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellPlus, BellRing, Check, Crown, Eye, Flame, Gamepad2, Loader2, Lock, Play, ShieldCheck, Trophy, Users, Unlock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { getCreatorProfile } from "@/lib/creators.functions";
import { CREATOR_COPY } from "@/lib/creator-copy";
import { communityCopy } from "@/lib/community/copy";
import { CreatorBadges } from "@/components/prestige/Prestige";
import { achievementTier, canFollow, catalogCreatorId, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { ARCADE_COPY, ARCADE_GAMES, type ArcadeGame } from "@/lib/arcade-catalog";
import cravioLogo from "@/assets/cravio-logo.png";

export function CreatorProfileCard({ creatorId, onClose, onPlay }: { creatorId: string; onClose: () => void; onPlay: (game: ArcadeGame) => void }) {
  const { lang, dir, locale } = useI18n();
  const c = CREATOR_COPY[lang];
  const arcade = ARCADE_COPY[lang];
  const [page, setPage] = useState(0);
  const profileFn = useServerFn(getCreatorProfile);
  const qc = useQueryClient();
  const { data: viewerId = null, isPending: accountLoading } = useCreatorAccount();
  const profileQuery = useQuery({ queryKey: ["creator-profile", creatorId, page], queryFn: () => profileFn({ data: { creatorId, page } }) });
  const { data: following = false, isPending: followLoading } = useQuery({
    queryKey: ["creator-follow", viewerId, creatorId], enabled: canFollow(viewerId, creatorId),
    queryFn: async () => {
      if (!viewerId) return false;
      const { data, error } = await supabase.from("creator_follows").select("creator_id").eq("follower_id", viewerId).eq("creator_id", creatorId).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  const follow = useMutation({ mutationFn: async () => {
    if (!viewerId || !canFollow(viewerId, creatorId)) throw new Error(c.followError);
    const result = following
      ? await supabase.from("creator_follows").delete().eq("follower_id", viewerId).eq("creator_id", creatorId)
      : await supabase.from("creator_follows").insert({ follower_id: viewerId, creator_id: creatorId });
    if (result.error) throw result.error;
    return !following;
  }, onSuccess: (next) => {
    qc.setQueryData(["creator-follow", viewerId, creatorId], next);
    void qc.invalidateQueries({ queryKey: ["creator-profile", creatorId] });
    toast.success(next ? c.followed : c.unfollowed);
  }, onError: () => toast.error(c.followError) });

  const data = profileQuery.data;
  const profile = data?.profile;
  const catalog = ARCADE_GAMES.filter((g) => catalogCreatorId(g) === creatorId);
  const publishedCatalog = catalog.filter((g) => g.flagship);
  const tier = achievementTier(profile?.top5_weeks ?? 0, profile?.top5_streak ?? 0);
  const AwardIcon = tier === 3 ? Crown : tier === 2 ? Flame : Trophy;
  const award = tier === 3 ? c.badge3 : tier === 2 ? c.badge2 : c.badge1;

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent dir={dir} className="creator-card left-0 top-auto bottom-0 flex max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-t-2xl border-primary/40 bg-popover p-0 neon sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[86dvh] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg">
      <div className="creator-banner shrink-0 border-b border-border px-6 pb-5 pt-8 sm:px-8">
        <div className="flex items-center gap-4 pe-8">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-primary/50 bg-background/80 text-2xl font-bold neon">
            {profile?.verified ? <img src={cravioLogo} alt="Cravio" className="h-12 w-12 object-contain" /> : <span>{creatorInitials(profile?.display_name ?? "")}</span>}
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-xs text-accent">{c.profile}</p>
            <DialogTitle className="break-words text-2xl leading-tight tracking-normal">{profile?.display_name ?? c.loading}</DialogTitle>
            <DialogDescription className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {profile?.verified && <span className="flex items-center gap-1 text-accent"><ShieldCheck className="h-3.5 w-3.5" />{c.verified}</span>}
              {profile?.flagship_creator && <span className="flex items-center gap-1 text-sun"><Crown className="h-3.5 w-3.5" />{c.official}</span>}
              {!profile?.verified && !profile?.flagship_creator && c.portfolio}
            </DialogDescription>
            <Link to="/creator/$creatorId" params={{ creatorId }} onClick={onClose} className="mt-2 inline-block text-xs font-semibold text-accent underline-offset-2 hover:underline">{communityCopy(lang).viewProfile} →</Link>
          </div>
        </div>
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-8">
        {profileQuery.isPending ? <div role="status" className="flex justify-center gap-2 py-12 text-muted-foreground"><Loader2 className="h-5 w-5 motion-safe:animate-spin" />{c.loading}</div> : profileQuery.isError ? <div role="alert" className="py-8 text-center"><p>{c.error}</p><Button variant="outline" className="mt-4" onClick={() => void profileQuery.refetch()}>{c.retry}</Button></div> : profile && data && <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4 text-accent" /><strong className="text-foreground">{data.followers.toLocaleString(locale)}</strong>{c.followers}</span>
            {viewerId === creatorId ? <span className="text-xs text-muted-foreground">{c.own}</span> : !viewerId ? <Button asChild variant="outline" disabled={accountLoading}><Link to="/auth"><BellPlus />{c.signIn}</Link></Button> : <Button variant={following ? "outline" : "default"} aria-pressed={following} title={following ? c.unfollow : c.follow} onClick={() => follow.mutate()} disabled={follow.isPending || followLoading} className={following ? "border-accent/50 text-accent" : "neon"}>{follow.isPending ? <Loader2 className="motion-safe:animate-spin" /> : following ? <Check /> : <BellPlus />}{following ? c.following : c.follow}{following && <BellRing />}</Button>}
          </div>
          <dl className="grid grid-cols-3 divide-x divide-border border-y border-border py-4 text-center rtl:divide-x-reverse">
            {[
              { Icon: Gamepad2, value: (data.total + publishedCatalog.length).toLocaleString(locale), label: c.creations },
              { Icon: Eye, value: profile.total_views === null ? "—" : profile.total_views.toLocaleString(locale), label: c.views },
              { Icon: Trophy, value: profile.top5_weeks.toLocaleString(locale), label: c.awards },
            ].map(({ Icon, value, label }) => <div key={label} className="min-w-0 px-1"><Icon className="mx-auto mb-2 h-4 w-4 text-primary" /><dd className="text-xl font-bold">{value}</dd><dt className="mt-1 break-words text-[11px] text-muted-foreground">{label}</dt></div>)}
          </dl>
          <section className="py-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Trophy className="h-4 w-4 text-sun" />{c.achievements}</h3>
            {tier > 0 ? <div className="inline-flex items-center gap-2 rounded-lg border border-sun/40 bg-sun/10 px-3 py-2 text-sm text-sun"><AwardIcon className="h-5 w-5" />{award}</div> : <p className="text-xs text-muted-foreground">{c.noAwards}</p>}
            <CreatorBadges creatorId={creatorId} className="mt-3" />
          </section>
          <section className="border-t border-border pt-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold"><Gamepad2 className="h-4 w-4 text-accent" />{c.portfolio}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.projects.map((g) => <article key={g.id} className="min-w-0 rounded-lg border border-border bg-card p-3">
                <div className="mb-2 flex aspect-[16/10] items-center justify-center overflow-hidden rounded-md border border-primary/20 bg-secondary/60">{g.image ? <img src={g.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover object-top" /> : <Gamepad2 className="h-9 w-9 text-accent" />}</div>
                <p className="text-[11px] text-muted-foreground">{arcade[g.category] ?? g.category}</p>
                <h4 className="mt-1 break-words text-base tracking-normal">{g.name}</h4>
                {g.tagline && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{g.tagline}</p>}
                <span className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">{g.remix_locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}{g.remix_locked ? c.protected : c.open}</span>
                {g.publish_slug && <Button asChild size="sm" className="mt-3 w-full"><a href={`/p/${g.publish_slug}`}><Play />{c.play}</a></Button>}
              </article>)}
              {page === 0 && catalog.map((g) => <article key={g.id} className="min-w-0 rounded-lg border border-border bg-card p-3">
                <div className="creator-banner mb-2 flex h-20 items-center justify-center rounded-md border border-primary/20"><img src={cravioLogo} alt="Cravio" className="h-12 w-12 object-contain" /></div>
                <p className="text-[11px] text-muted-foreground">{arcade[g.category]}</p><h4 className="mt-1 break-words text-base tracking-normal">{g.name}</h4>
                <span className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">{g.flagship ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}{g.flagship ? c.protected : c.open}</span>
                <Button size="sm" className="mt-3 w-full" disabled={!g.flagship} onClick={() => { onClose(); onPlay(g); }}><Play />{g.flagship ? c.play : c.upcoming}</Button>
              </article>)}
            </div>
            {data.total === 0 && catalog.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{c.noCreations}</p>}
            {data.total > 12 && <div className="mt-4 flex justify-center gap-2"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>←</Button><span className="self-center text-xs">{page + 1} / {Math.ceil(data.total / 12)}</span><Button variant="outline" disabled={(page + 1) * 12 >= data.total} onClick={() => setPage(page + 1)}>→</Button></div>}
          </section>
        </>}
      </div>
    </DialogContent>
  </Dialog>;
}