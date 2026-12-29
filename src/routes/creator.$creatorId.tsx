import { createFileRoute, Link } from "@tanstack/react-router";
import { CreatorCollections } from "@/components/collections/Collections";
import { CreatorBadges } from "@/components/prestige/Prestige";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BellPlus,
  BellRing,
  Check,
  Crown,
  Eye,
  Flame,
  Gamepad2,
  Link2,
  Loader2,
  Lock,
  Pencil,
  Play,
  ShieldCheck,
  Trophy,
  Unlock,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { getCreatorProfile } from "@/lib/creators.functions";
import { getCreatorBio, saveCreatorBio } from "@/lib/community/community.functions";
import { communityCopy } from "@/lib/community/copy";
import { MAX_BIO } from "@/lib/community/admin";
import { CREATOR_COPY } from "@/lib/creator-copy";
import { achievementTier, canFollow, catalogCreatorId, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { ARCADE_COPY, ARCADE_GAMES } from "@/lib/arcade-catalog";
import cravioLogo from "@/assets/cravio-logo.png";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/creator/$creatorId")({
  head: () => ({
    meta: [
      { title: "Creator · Cravio Arcade" },
      {
        name: "description",
        content: "Games and apps by a Cravio creator. Follow to get alerts for new releases.",
      },
      { property: "og:title", content: "Creator · Cravio Arcade" },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: CreatorPage,
});

function CreatorPage() {
  const { creatorId } = Route.useParams();
  const { lang, dir, locale } = useI18n();
  const c = CREATOR_COPY[lang];
  const cc = communityCopy(lang);
  const arcade = ARCADE_COPY[lang];
  const valid = UUID.test(creatorId);
  const [page, setPage] = useState(0);
  const qc = useQueryClient();
  const profileFn = useServerFn(getCreatorProfile);
  const bioFn = useServerFn(getCreatorBio);
  const saveBioFn = useServerFn(saveCreatorBio);
  const { data: viewerId = null, isPending: accountLoading } = useCreatorAccount();
  const profileQuery = useQuery({
    queryKey: ["creator-profile", creatorId, page],
    queryFn: () => profileFn({ data: { creatorId, page } }),
    enabled: valid,
  });
  const bioQuery = useQuery({
    queryKey: ["creator-bio", creatorId],
    queryFn: () => bioFn({ data: { creatorId } }),
    enabled: valid,
  });
  const { data: following = false, isPending: followLoading } = useQuery({
    queryKey: ["creator-follow", viewerId, creatorId],
    enabled: valid && canFollow(viewerId, creatorId),
    queryFn: async () => {
      if (!viewerId) return false;
      const { data, error } = await supabase
        .from("creator_follows")
        .select("creator_id")
        .eq("follower_id", viewerId)
        .eq("creator_id", creatorId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  const follow = useMutation({
    mutationFn: async () => {
      if (!viewerId || !canFollow(viewerId, creatorId)) throw new Error(c.followError);
      const result = following
        ? await supabase
            .from("creator_follows")
            .delete()
            .eq("follower_id", viewerId)
            .eq("creator_id", creatorId)
        : await supabase
            .from("creator_follows")
            .insert({ follower_id: viewerId, creator_id: creatorId });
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
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const saveBio = useMutation({
    mutationFn: (bio: string) => saveBioFn({ data: { bio } }),
    onSuccess: (r) => {
      if (r.saved) {
        toast.success(cc.bioSaved);
        void qc.invalidateQueries({ queryKey: ["creator-bio", creatorId] });
      } else toast(cc.bioNotStored);
      setBioDraft(null);
    },
    onError: () => toast.error(cc.failed),
  });

  const data = profileQuery.data;
  const profile = data?.profile;
  const own = !!viewerId && viewerId === creatorId;
  const catalog = ARCADE_GAMES.filter((g) => catalogCreatorId(g) === creatorId);
  const tier = achievementTier(profile?.top5_weeks ?? 0, profile?.top5_streak ?? 0);
  const AwardIcon = tier === 3 ? Crown : tier === 2 ? Flame : Trophy;
  const award = tier === 3 ? c.badge3 : tier === 2 ? c.badge2 : c.badge1;
  const bio = bioQuery.data?.bio ?? "";

  function copyLink() {
    void navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => toast.success(cc.linkCopied));
  }

  if (!valid || profileQuery.isError) {
    return (
      <div
        dir={dir}
        className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <Gamepad2 className="h-12 w-12 text-accent" />
        <p className="text-lg">{valid ? c.error : cc.notFound}</p>
        <div className="flex gap-2">
          {valid && (
            <button
              onClick={() => void profileQuery.refetch()}
              className="rounded-full border border-border px-4 py-2 text-sm"
            >
              {c.retry}
            </button>
          )}
          <Link
            to="/arcade"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            {cc.backToArcade}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir={dir} className="min-h-screen pb-28">
      <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6">
        <Link to="/arcade" className="text-sm text-muted-foreground hover:text-foreground">
          {cc.backToArcade}
        </Link>
      </div>

      {/* Banner */}
      <header className="creator-banner relative mx-auto mt-3 max-w-5xl overflow-hidden rounded-3xl border border-primary/40 px-5 pb-6 pt-8 neon sm:px-8">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-purple-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 start-10 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-primary/60 bg-background/80 text-3xl font-bold shadow-[0_0_30px_rgba(168,85,247,.55)]">
            {profile?.verified ? (
              <img src={cravioLogo} alt="Cravio" className="h-16 w-16 object-contain" />
            ) : (
              <span>{creatorInitials(profile?.display_name ?? "") || "C"}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-accent">{c.profile}</p>
            <h1 className="mt-1 flex flex-wrap items-center gap-2 break-words font-display text-3xl font-bold leading-tight sm:text-4xl">
              {profile?.display_name ?? (profileQuery.isPending ? c.loading : "")}
              {profile?.verified && (
                <span
                  title={c.verified}
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-300/60 bg-cyan-400/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,.5)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> {c.verified}
                </span>
              )}
              {profile?.flagship_creator && (
                <span className="inline-flex items-center gap-1 rounded-full border border-yellow-300/60 bg-yellow-400/10 px-2.5 py-0.5 text-xs font-semibold text-yellow-200">
                  <Crown className="h-3.5 w-3.5" /> {c.official}
                </span>
              )}
            </h1>
            <CreatorBadges creatorId={creatorId} className="mt-2" />

            {/* Bio */}
            {bioDraft !== null ? (
              <div className="mt-3">
                <textarea
                  autoFocus
                  value={bioDraft}
                  maxLength={MAX_BIO}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder={cc.bioPlaceholder}
                  aria-label={cc.bio}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-purple-400/50 bg-black/40 p-3 text-base outline-none focus:border-purple-300 sm:text-sm"
                />
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <button
                    onClick={() => saveBio.mutate(bioDraft)}
                    disabled={saveBio.isPending}
                    className="rounded-full bg-primary px-4 py-1.5 font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    {saveBio.isPending ? (
                      <Loader2 className="inline h-3.5 w-3.5 animate-spin" />
                    ) : (
                      cc.save
                    )}
                  </button>
                  <button
                    onClick={() => setBioDraft(null)}
                    className="rounded-full px-3 py-1.5 text-muted-foreground"
                  >
                    {cc.cancel}
                  </button>
                  <span className="ms-auto text-muted-foreground">
                    {bioDraft.length}/{MAX_BIO}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex items-start gap-2">
                {bio ? (
                  <p className="whitespace-pre-line text-sm text-foreground/85">{bio}</p>
                ) : own ? (
                  <p className="text-sm text-muted-foreground">{cc.bioPlaceholder}</p>
                ) : null}
                {own && (
                  <button
                    onClick={() => setBioDraft(bio)}
                    aria-label={cc.editBio}
                    title={cc.editBio}
                    className="shrink-0 rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {own ? null : !viewerId ? (
              <Link
                to="/auth"
                className={`inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm ${accountLoading ? "pointer-events-none opacity-60" : ""}`}
              >
                <BellPlus className="h-4 w-4" />
                {c.signIn}
              </Link>
            ) : (
              <button
                aria-pressed={following}
                onClick={() => follow.mutate()}
                disabled={follow.isPending || followLoading}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition ${following ? "border border-accent/60 text-accent" : "bg-gradient-to-r from-purple-500 to-cyan-400 text-white shadow-[0_0_20px_rgba(168,85,247,.6)]"}`}
              >
                {follow.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : following ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <BellPlus className="h-4 w-4" />
                )}
                {following ? c.following : c.follow}
                {following && <BellRing className="h-4 w-4" />}
              </button>
            )}
            <button
              onClick={copyLink}
              aria-label={cc.copyLink}
              title={cc.copyLink}
              className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
            >
              <Link2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-5xl space-y-6 px-4 sm:px-6">
        {profileQuery.isPending ? (
          <div role="status" className="flex justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {c.loading}
          </div>
        ) : (
          profile &&
          data && (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { Icon: Users, value: data.followers.toLocaleString(locale), label: c.followers },
                  {
                    Icon: Gamepad2,
                    value: (data.total + catalog.filter((g) => g.flagship).length).toLocaleString(
                      locale,
                    ),
                    label: c.creations,
                  },
                  {
                    Icon: Eye,
                    value:
                      profile.total_views === null
                        ? "—"
                        : profile.total_views.toLocaleString(locale),
                    label: c.views,
                  },
                  {
                    Icon: Trophy,
                    value: profile.top5_weeks.toLocaleString(locale),
                    label: c.awards,
                  },
                ].map(({ Icon, value, label }) => (
                  <div key={label} className="glass rounded-2xl p-4 text-center">
                    <Icon className="mx-auto mb-2 h-5 w-5 text-primary" />
                    <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                    <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
                  </div>
                ))}
              </dl>

              {tier > 0 && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-yellow-300/50 bg-yellow-400/10 px-4 py-2 text-sm font-semibold text-yellow-200 shadow-[0_0_18px_rgba(250,204,21,.3)]">
                  <AwardIcon className="h-5 w-5" />
                  {award}
                </div>
              )}

              <CreatorCollections creatorId={creatorId} own={own} />

              <section>
                <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold">
                  <Gamepad2 className="h-5 w-5 text-accent" />
                  {c.portfolio}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.projects.map((g) => (
                    <article
                      key={g.id}
                      className="creator-glass-card group relative min-w-0 overflow-hidden rounded-2xl border border-purple-400/35 bg-card/60 p-3 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:shadow-[0_0_30px_-4px_rgba(168,85,247,.55),0_0_60px_-20px_rgba(34,211,238,.5)]"
                    >
                      <a
                        href={g.publish_slug ? `/p/${g.publish_slug}` : undefined}
                        tabIndex={-1}
                        aria-hidden
                        className="relative mb-3 block aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-purple-500/25 to-cyan-400/10"
                      >
                        {g.image ? (
                          <img src={g.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        ) : (
                          <span className="grid h-full place-items-center"><Gamepad2 className="h-10 w-10 text-accent drop-shadow-[0_0_12px_rgba(34,211,238,.7)]" /></span>
                        )}
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
                      </a>
                      <p className="text-xs text-purple-300">
                        {(arcade as Record<string, string>)[g.category] ?? g.category}
                      </p>
                      <h3 className="mt-1 break-words font-display text-lg">{g.name}</h3>
                      {g.tagline && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {g.tagline}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        {g.publish_slug && (
                          <a
                            href={`/p/${g.publish_slug}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                          >
                            <Play className="h-4 w-4" />
                            {c.play}
                          </a>
                        )}
                        <span
                          className="ms-auto flex items-center gap-1 text-xs text-muted-foreground"
                          title={g.remix_locked ? cc.protectedTip : undefined}
                        >
                          {g.remix_locked ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            <Unlock className="h-3 w-3" />
                          )}
                          {g.remix_locked ? cc.protectedGame : c.open}
                        </span>
                      </div>
                    </article>
                  ))}
                  {page === 0 &&
                    catalog.map((g) => (
                      <article
                        key={g.id}
                        className="min-w-0 rounded-2xl border border-yellow-300/40 bg-card/70 p-4"
                      >
                        <div className="creator-banner mb-3 flex h-28 items-center justify-center rounded-xl border border-primary/20">
                          <img src={cravioLogo} alt="Cravio" className="h-14 w-14 object-contain" />
                        </div>
                        <p className="text-xs text-purple-300">{arcade[g.category]}</p>
                        <h3 className="mt-1 break-words font-display text-lg">{g.name}</h3>
                        {g.flagship ? (
                          <Link
                            to="/arcade/flagship"
                            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                          >
                            <Play className="h-4 w-4" />
                            {c.play}
                          </Link>
                        ) : (
                          <span className="mt-3 inline-block text-xs text-muted-foreground">
                            {c.upcoming}
                          </span>
                        )}
                      </article>
                    ))}
                </div>
                {data.total === 0 && catalog.length === 0 && (
                  <p className="py-10 text-center text-sm text-muted-foreground">{c.noCreations}</p>
                )}
                {data.total > 12 && (
                  <div className="mt-5 flex justify-center gap-2">
                    <button
                      className="rounded-full border border-border px-4 py-1.5 disabled:opacity-40"
                      disabled={page === 0}
                      onClick={() => setPage(page - 1)}
                    >
                      ←
                    </button>
                    <span className="self-center text-xs">
                      {page + 1} / {Math.ceil(data.total / 12)}
                    </span>
                    <button
                      className="rounded-full border border-border px-4 py-1.5 disabled:opacity-40"
                      disabled={(page + 1) * 12 >= data.total}
                      onClick={() => setPage(page + 1)}
                    >
                      →
                    </button>
                  </div>
                )}
              </section>
            </>
          )
        )}
      </main>
    </div>
  );
}
