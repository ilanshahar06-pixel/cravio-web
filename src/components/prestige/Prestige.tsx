import { useEffect, useState } from "react";
import { FeedbackButton } from "@/components/feedback/CreatorFeedback";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  CalendarCheck,
  Clock,
  Code2,
  Crown,
  Heart,
  Loader2,
  Medal,
  Repeat2,
  TrendingUp,
  Trophy,
  User,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { remixPublished } from "@/lib/projects.functions";
import { prestigeCopy } from "@/lib/prestige/copy";
import { countdown, type BadgeId } from "@/lib/prestige/hall";
import {
  getCreationSpecs,
  getCreatorBadges,
  getLikes,
  getMyLike,
  toggleLike,
} from "@/lib/prestige/prestige.functions";

/** Live countdown to the Sunday 00:00 UTC coronation. */
export function ResetCountdown({ resetAt }: { resetAt: number }) {
  const { lang } = useI18n();
  const p = prestigeCopy(lang);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const { d, h, m } = countdown(resetAt - now);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/40 bg-yellow-300/10 px-3 py-1 text-xs font-semibold text-yellow-200 shadow-[0_0_14px_rgba(250,204,21,.2)]"
      title={p.resetNote}
    >
      <Clock className="h-3.5 w-3.5" />
      <span suppressHydrationWarning>{p.resetIn(d, h, m)}</span>
    </span>
  );
}

/** Last week's crowned #1. */
export function ChampionBanner({
  champion,
  onCreator,
}: {
  champion: {
    slug: string | null;
    name: string;
    ownerId: string;
    creator: string;
    velocity: number;
  };
  onCreator: (id: string) => void;
}) {
  const { lang, locale } = useI18n();
  const p = prestigeCopy(lang);
  return (
    <div className="hall-champion relative flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl border border-yellow-300/50 px-4 py-3">
      <Crown className="h-6 w-6 shrink-0 text-yellow-300 drop-shadow-[0_0_10px_rgba(250,204,21,.8)]" />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-yellow-200/80">
          {p.champion}
        </div>
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          {champion.slug ? (
            <a
              href={`/p/${champion.slug}`}
              className="truncate font-display text-lg font-bold text-foreground hover:underline"
            >
              {champion.name}
            </a>
          ) : (
            <span className="truncate font-display text-lg font-bold">{champion.name}</span>
          )}
          <button
            onClick={() => onCreator(champion.ownerId)}
            className="truncate text-xs text-primary hover:underline"
          >
            {champion.creator}
          </button>
        </div>
      </div>
      <span className="shrink-0 text-xs text-yellow-100/80">
        ⚡ {champion.velocity.toLocaleString(locale)} {p.velocity}
      </span>
    </div>
  );
}

export function BadgeChips({ badges, className = "" }: { badges: BadgeId[]; className?: string }) {
  const { lang } = useI18n();
  const p = prestigeCopy(lang);
  if (!badges.length) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`} aria-label={p.badgesTitle}>
      {badges.map((b) => (
        <span
          key={b}
          className={`prestige-badge prestige-badge-${b} inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold`}
          title={p.badges[b]}
        >
          {p.badges[b]}
        </span>
      ))}
    </div>
  );
}

/** A creator's permanent streak badges (nothing renders until they earn one). */
export function CreatorBadges({ creatorId, className }: { creatorId: string; className?: string }) {
  const fn = useServerFn(getCreatorBadges);
  const { data } = useQuery({
    queryKey: ["creator-badges", creatorId],
    queryFn: () => fn({ data: { creatorId } }),
    // Catalog creators have no account id; only real accounts earn badges.
    enabled: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(creatorId),
    staleTime: 60_000,
  });
  return <BadgeChips badges={data?.badges ?? []} className={className} />;
}

/** Like button for a published creation; hidden before the migration. */
export function LikeButton({ slug }: { slug: string }) {
  const { lang, locale } = useI18n();
  const p = prestigeCopy(lang);
  const qc = useQueryClient();
  const { data: viewerId = null } = useCreatorAccount();
  const likesFn = useServerFn(getLikes);
  const mineFn = useServerFn(getMyLike);
  const toggleFn = useServerFn(toggleLike);
  const { data: likes } = useQuery({
    queryKey: ["likes", slug],
    queryFn: () => likesFn({ data: { slug } }),
  });
  const { data: mine } = useQuery({
    queryKey: ["my-like", slug, viewerId],
    queryFn: () => mineFn({ data: { slug } }),
    enabled: !!viewerId,
  });
  const toggle = useMutation({
    mutationFn: () => toggleFn({ data: { slug } }),
    onSuccess: (r) => {
      qc.setQueryData(["likes", slug], { count: r.count });
      qc.setQueryData(["my-like", slug, viewerId], { liked: r.liked });
      if (r.liked && typeof navigator !== "undefined") navigator.vibrate?.(12);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!likes) return null;
  const liked = !!mine?.liked;
  const cls = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
    liked
      ? "border-pink-400/60 bg-pink-500/15 text-pink-200 shadow-[0_0_14px_rgba(236,72,153,.35)]"
      : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
  }`;
  const label = (
    <>
      <Heart className={`h-3.5 w-3.5 ${liked ? "fill-pink-400 text-pink-400" : ""}`} />
      {likes.count.toLocaleString(locale)}
    </>
  );
  if (!viewerId) {
    return (
      <Link to="/auth" className={cls} title={p.likeSignIn} aria-label={p.likeSignIn}>
        {label}
      </Link>
    );
  }
  return (
    <button
      onClick={() => toggle.mutate()}
      disabled={toggle.isPending}
      aria-pressed={liked}
      aria-label={liked ? p.liked : p.like}
      title={liked ? p.liked : p.like}
      className={cls}
    >
      {label}
    </button>
  );
}

/** The ••• Deep Specs sheet for a published community creation. */
export function DeepSpecsSheet({
  id,
  onClose,
  onCreator,
}: {
  id: string | null;
  onClose: () => void;
  onCreator: (creatorId: string) => void;
}) {
  const { lang, locale } = useI18n();
  const p = prestigeCopy(lang);
  const navigate = useNavigate();
  const specsFn = useServerFn(getCreationSpecs);
  const remixFn = useServerFn(remixPublished);
  const { data: viewerId = null } = useCreatorAccount();
  const { data: s, isPending } = useQuery({
    queryKey: ["creation-specs", id],
    queryFn: () => specsFn({ data: { id: id! } }),
    enabled: !!id,
  });
  const remix = useMutation({
    mutationFn: () => remixFn({ data: { slug: s!.slug! } }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e: Error) => toast.error(e.message),
  });
  const when = (d: string | null) =>
    d ? new Date(d).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) : "—";
  const rows: [typeof Code2, string, React.ReactNode][] = s
    ? [
        [Code2, p.lines(s.lines.toLocaleString(locale)), null],
        [
          User,
          p.creator,
          <button
            key="c"
            onClick={() => {
              onClose();
              onCreator(s.creatorId);
            }}
            className="truncate text-primary hover:underline"
          >
            {s.creator} · {p.viewProfile}
          </button>,
        ],
        [Clock, p.created, when(s.createdAt)],
        [CalendarCheck, p.published, when(s.publishedAt)],
        [
          TrendingUp,
          p.growth,
          s.growth === null ? p.newEntry : `${s.growth >= 0 ? "+" : ""}${s.growth}%`,
        ],
        [Medal, p.peakRank, s.peakRank ? `#${s.peakRank}` : "—"],
        [Trophy, p.weeksTop5, s.weeksTop5.toLocaleString(locale)],
      ]
    : [];
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="specs-sheet glass max-w-md">
        <DialogTitle className="font-display text-xl">{s?.name ?? p.specs}</DialogTitle>
        <DialogDescription>{p.specs}</DialogDescription>
        {isPending ? (
          <div className="grid place-items-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !s ? (
          <p className="py-6 text-center text-sm text-muted-foreground">—</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-cyan-300/30 bg-cyan-400/5 px-3 py-2">
                <div className="font-display text-lg font-bold text-cyan-200">
                  {s.plays.toLocaleString(locale)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {p.plays} · {p.thisWeek}
                </div>
              </div>
              <div className="rounded-xl border border-pink-300/30 bg-pink-400/5 px-3 py-2">
                <div className="font-display text-lg font-bold text-pink-200">
                  {s.likes.toLocaleString(locale)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {p.likes} · {p.thisWeek}
                </div>
              </div>
            </div>
            <dl className="grid gap-2 text-sm">
              {rows.map(([Icon, label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <Icon className="h-4 w-4 text-primary" />
                  <dt
                    className={value === null ? "font-semibold" : "truncate text-muted-foreground"}
                  >
                    {label}
                  </dt>
                  <dd className="min-w-0 truncate font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {s.slug && (
              <FeedbackButton
                target={{ kind: "publish", slug: s.slug }}
                creatorId={s.creatorId}
                className="justify-center rounded-full border border-border px-4 py-2 text-foreground hover:bg-secondary"
              />
            )}
            {s.remixLocked ? (
              <div
                role="note"
                className="flex items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/50"
                title={p.protectedTip}
              >
                🔒 {p.protectedTip}
              </div>
            ) : !viewerId ? (
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 font-semibold text-white"
              >
                <Repeat2 className="h-4 w-4" />
                {p.remix}
              </Link>
            ) : (
              <button
                onClick={() => remix.mutate()}
                disabled={remix.isPending || !s.slug}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 font-semibold text-white shadow-[0_0_22px_-6px_rgba(168,85,247,.95)] disabled:opacity-60"
              >
                {remix.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Repeat2 className="h-4 w-4" />
                )}
                {remix.isPending ? p.remixing : p.remix}
              </button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
