import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, BellPlus, BellRing, Check, Crown, Eye, Flame, Gamepad2, Loader2, Lock, Play, ShieldCheck, Trophy, Unlock, Users, X } from "lucide-react";
import { toast } from "sonner";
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
import { catalogShotUrl } from "@/lib/arcade-art";
import { CommunityArt, GameArt } from "@/components/arcade/GameArt";
import { ProjectCardMenu } from "@/components/ProjectCardMenu";
import { DeepSpecsSheet } from "@/components/prestige/Prestige";
import cravioLogo from "@/assets/cravio-logo.png";

/** A stable hue for a creation without a catalog colour. */
const hueOf = (id: string) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);

/** The Arcade creator sheet: hero, follow, three stats, trophies and a screenshot portfolio. */
export function CreatorProfileCard({ creatorId, onClose, onPlay }: { creatorId: string; onClose: () => void; onPlay: (game: ArcadeGame) => void }) {
  const { lang, dir, locale } = useI18n();
  const c = CREATOR_COPY[lang];
  const arcade = ARCADE_COPY[lang];
  const [page, setPage] = useState(0);
  const [specsId, setSpecsId] = useState<string | null>(null);
  const profileFn = useServerFn(getCreatorProfile);
  const qc = useQueryClient();
  const { data: viewerId = null, isPending: accountLoading } = useCreatorAccount();
  const profileQuery = useQuery({ queryKey: ["creator-profile", creatorId, page], queryFn: () => profileFn({ data: { creatorId, page } }) });
  const { data: following = false, isPending: followLoading } = useQuery({
    queryKey: ["creator-follow", viewerId, creatorId],
    enabled: canFollow(viewerId, creatorId),
    queryFn: async () => {
      if (!viewerId) return false;
      const { data, error } = await supabase.from("creator_follows").select("creator_id").eq("follower_id", viewerId).eq("creator_id", creatorId).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  const follow = useMutation({
    mutationFn: async () => {
      if (!viewerId || !canFollow(viewerId, creatorId)) throw new Error(c.followError);
      const result = following
        ? await supabase.from("creator_follows").delete().eq("follower_id", viewerId).eq("creator_id", creatorId)
        : await supabase.from("creator_follows").insert({ follower_id: viewerId, creator_id: creatorId });
      if (result.error) throw result.error;
      return !following;
    },
    onSuccess: (next) => {
      qc.setQueryData(["creator-follow", viewerId, creatorId], next);
      void qc.invalidateQueries({ queryKey: ["creator-profile", creatorId] });
      toast.success(next ? c.followed : c.unfollowed);
    },
    onError: () => toast.error(c.followError),
  });

  const data = profileQuery.data;
  const profile = data?.profile;
  const catalog = ARCADE_GAMES.filter((g) => catalogCreatorId(g) === creatorId);
  const publishedCatalog = catalog.filter((g) => g.flagship);
  const tier = achievementTier(profile?.top5_weeks ?? 0, profile?.top5_streak ?? 0);
  const AwardIcon = tier === 3 ? Crown : tier === 2 ? Flame : Trophy;
  const award = tier === 3 ? c.badge3 : tier === 2 ? c.badge2 : c.badge1;
  const fmt = (n: number) => n.toLocaleString(locale);

  // Views are shown when counted; otherwise the card shows followers, so no stat reads as an empty "—".
  const stats = profile && data
    ? [
        { Icon: Gamepad2, value: fmt(data.total + publishedCatalog.length), label: c.creations },
        profile.total_views === null
          ? { Icon: Users, value: fmt(data.followers), label: c.followers }
          : { Icon: Eye, value: fmt(profile.total_views), label: c.views },
        { Icon: Trophy, value: fmt(profile.top5_weeks), label: c.awards },
      ]
    : [];

  const followButton = !profile ? null : viewerId === creatorId ? (
    <span className="rounded-full border border-foreground/10 bg-foreground/[0.04] px-3 py-1.5 text-xs text-muted-foreground">{c.own}</span>
  ) : !viewerId ? (
    <Button asChild size="sm" variant="outline" disabled={accountLoading} className="rounded-full">
      <Link to="/auth"><BellPlus />{c.signIn}</Link>
    </Button>
  ) : (
    <Button
      size="sm"
      variant={following ? "outline" : "default"}
      aria-pressed={following}
      title={following ? c.unfollow : c.follow}
      onClick={() => follow.mutate()}
      disabled={follow.isPending || followLoading}
      className={`rounded-full ${following ? "border-accent/50 text-accent" : "on-accent bg-gradient-to-r from-violet-500 to-cyan-500 text-white shadow-[0_0_18px_-4px_rgba(139,92,246,.8)]"}`}
    >
      {follow.isPending ? <Loader2 className="motion-safe:animate-spin" /> : following ? <Check /> : <BellPlus />}
      {following ? c.following : c.follow}
      {following && <BellRing />}
    </Button>
  );

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          className="fixed inset-x-0 bottom-0 z-[81] flex max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl border border-foreground/10 bg-popover/95 text-foreground shadow-[0_-20px_60px_-20px_rgba(124,58,237,.45)] outline-none backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[86dvh] sm:w-full sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
        >
          {/* Hero: banner with the close button at the end; the avatar sits at the start, below it. */}
          <div className="relative shrink-0">
            <div className="creator-banner h-24 sm:h-28" aria-hidden>
              <div className="h-full w-full bg-gradient-to-b from-transparent to-popover/90" />
            </div>
            <Dialog.Close
              aria-label={c.close}
              className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-foreground/15 bg-background/70 text-foreground/80 backdrop-blur-xl transition hover:bg-background hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
            <div className="-mt-10 flex items-end gap-3 px-5 sm:px-7">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-popover bg-gradient-to-br from-violet-500/30 to-cyan-400/30 text-2xl font-bold shadow-[0_8px_30px_-8px_rgba(124,58,237,.7)] ring-1 ring-primary/40">
                {profile?.verified ? <img src={cravioLogo} alt="Cravio" className="h-14 w-14 object-contain" /> : <span>{creatorInitials(profile?.display_name ?? "")}</span>}
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">{c.profile}</p>
                <Dialog.Title className="truncate font-display text-xl font-extrabold leading-tight sm:text-2xl">{profile?.display_name ?? c.loading}</Dialog.Title>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 px-5 sm:px-7">
              {profile?.verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent"><ShieldCheck className="h-3 w-3" />{c.verified}</span>
              )}
              {profile?.flagship_creator && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300"><Crown className="h-3 w-3" />{c.official}</span>
              )}
              <Link
                to="/creator/$creatorId"
                params={{ creatorId }}
                onClick={onClose}
                className="inline-flex items-center gap-0.5 rounded-full border border-foreground/12 bg-foreground/[0.04] px-2 py-0.5 text-[11px] font-semibold text-foreground/80 transition hover:border-primary/50 hover:text-foreground"
              >
                {communityCopy(lang).viewProfile}
                <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" />
              </Link>
            </div>
            <Dialog.Description className="sr-only">{c.portfolio}</Dialog.Description>
          </div>

          <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 pt-4 sm:px-7">
            {profileQuery.isPending ? (
              <div role="status" className="flex justify-center gap-2 py-12 text-muted-foreground"><Loader2 className="h-5 w-5 motion-safe:animate-spin" />{c.loading}</div>
            ) : profileQuery.isError ? (
              <div role="alert" className="py-8 text-center"><p>{c.error}</p><Button variant="outline" className="mt-4" onClick={() => void profileQuery.refetch()}>{c.retry}</Button></div>
            ) : profile && data && (
              <>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-4 w-4 text-accent" /><strong className="text-foreground">{fmt(data.followers)}</strong>{c.followers}</span>
                  {followButton}
                </div>

                <dl className="grid grid-cols-3 gap-2">
                  {stats.map(({ Icon, value, label }) => (
                    <div key={label} className="min-w-0 rounded-2xl border border-foreground/10 bg-foreground/[0.04] px-2 py-3 text-center backdrop-blur-xl">
                      <Icon className="mx-auto mb-1 h-4 w-4 text-primary" aria-hidden />
                      <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
                      <dt className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-muted-foreground">{label}</dt>
                    </div>
                  ))}
                </dl>

                <section className="mt-4 flex flex-wrap items-center gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Trophy className="h-4 w-4 text-amber-500" />{c.achievements}</h3>
                  {tier > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300"><AwardIcon className="h-4 w-4" />{award}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">· {c.noAwards}</span>
                  )}
                  <CreatorBadges creatorId={creatorId} className="w-full empty:hidden" />
                </section>

                <section className="mt-5 border-t border-foreground/10 pt-4">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Gamepad2 className="h-4 w-4 text-accent" />{c.portfolio}</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {data.projects.map((g) => (
                      <PortfolioCard
                        key={g.id}
                        art={{ id: g.id, name: g.name, hue: hueOf(g.id) }}
                        image={g.image}
                        slug={g.publish_slug}
                        community
                        category={arcade[g.category as keyof typeof arcade] ?? g.category}
                        locked={g.remix_locked}
                        lockLabel={g.remix_locked ? c.protected : c.open}
                        href={g.publish_slug ? `/p/${g.publish_slug}` : undefined}
                        playLabel={c.play}
                        menu={
                          <ProjectCardMenu
                            project={{ id: g.id, name: g.name, is_published: true, publish_slug: g.publish_slug }}
                            ownerId={creatorId}
                            displayName={g.name}
                            onSpecs={() => setSpecsId(g.id)}
                            triggerClassName="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/10 hover:text-foreground data-[state=open]:text-foreground"
                          />
                        }
                      />
                    ))}
                    {page === 0 &&
                      catalog.map((g) => (
                        <PortfolioCard
                          key={g.id}
                          art={g}
                          image={catalogShotUrl(g.id)}
                          category={arcade[g.category]}
                          locked={!!g.flagship}
                          lockLabel={g.flagship ? c.protected : c.open}
                          onPlay={g.flagship ? () => { onClose(); onPlay(g); } : undefined}
                          playLabel={g.flagship ? c.play : c.upcoming}
                        />
                      ))}
                  </div>
                  {data.total === 0 && catalog.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{c.noCreations}</p>}
                  {data.total > 12 && (
                    <div className="mt-4 flex justify-center gap-2">
                      <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{dir === "rtl" ? "→" : "←"}</Button>
                      <span className="self-center text-xs tabular-nums">{page + 1} / {Math.ceil(data.total / 12)}</span>
                      <Button variant="outline" disabled={(page + 1) * 12 >= data.total} onClick={() => setPage(page + 1)}>{dir === "rtl" ? "←" : "→"}</Button>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
      <DeepSpecsSheet id={specsId} onClose={() => setSpecsId(null)} onCreator={() => setSpecsId(null)} />
    </Dialog.Root>
  );
}

function PortfolioCard({
  art, image, slug, community, category, locked, lockLabel, href, onPlay, playLabel, menu,
}: {
  slug?: string | null;
  /** A community creation: shown exactly as on its Arcade card. */
  community?: boolean;
  menu?: ReactNode;
  art: { id: string; name: string; hue: number };
  image?: string | null;
  category: string;
  locked: boolean;
  lockLabel: string;
  href?: string;
  onPlay?: () => void;
  playLabel: string;
}) {
  const playable = !!href || !!onPlay;
  const shot = (
    <span className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-[#0e0919]">
      {community ? (
        <CommunityArt id={art.id} name={art.name} image={image} slug={slug} className="transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <GameArt game={art} image={image} className="transition-transform duration-500 group-hover:scale-105" />
      )}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
      {playable && (
        <span className="on-accent absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_0_14px_-2px_rgba(139,92,246,.8)]">
          <Play className="h-3 w-3 fill-white" />{playLabel}
        </span>
      )}
      {!playable && <span className="on-accent absolute bottom-2 end-2 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white" style={{ background: "rgb(8 4 18 / .72)" }}>{playLabel}</span>}
    </span>
  );
  return (
    <article className="group min-w-0 rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-2 transition hover:border-primary/40 hover:shadow-[0_0_24px_-8px_rgba(139,92,246,.6)]">
      {href ? <a href={href} aria-label={`${playLabel}: ${art.name}`}>{shot}</a> : onPlay ? <button type="button" onClick={onPlay} aria-label={`${playLabel}: ${art.name}`} className="block w-full text-start">{shot}</button> : shot}
      <div className="px-1 pb-0.5 pt-2">
        <div className="flex items-center gap-1">
          <h4 className="min-w-0 flex-1 truncate text-sm font-semibold">{art.name}</h4>
          {menu}
        </div>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
          <span className="truncate">{category}</span>
          <span aria-hidden>·</span>
          {locked ? <Lock className="h-3 w-3 shrink-0" /> : <Unlock className="h-3 w-3 shrink-0" />}
          <span className="truncate">{lockLabel}</span>
        </p>
      </div>
    </article>
  );
}
