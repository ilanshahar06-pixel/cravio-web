import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listPublishedGames } from "@/lib/projects.functions";
import {
  Search,
  Crown,
  Flame,
  Trophy,
  Play,
  Repeat2,
  MoreHorizontal,
  Clock,
  Code2,
  User,
  CalendarCheck,
  TrendingUp,
  Star,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { SuperAdminButton } from "@/components/admin/SuperAdminDrawer";
import { getShowcasePin, listFeaturedIds } from "@/lib/community/community.functions";
import { communityCopy } from "@/lib/community/copy";
import { catalogCreatorId } from "@/lib/creator-rules";
import { GameTrailer } from "@/components/arcade/GameTrailer";
import { TeaserBadge } from "@/components/teaser/TeaserView";
import { ArcadePlayer } from "@/components/arcade/ArcadePlayer";
import { remixArcadeGame } from "@/lib/arcade/arcade.functions";
import { useCreatorAccount } from "@/lib/creator-account";
import { toast } from "sonner";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { saveHomeSeed } from "@/lib/home-seed";
import { HeartButton } from "@/components/arcade/HeartButton";
import { useLikes } from "@/components/arcade/useLikes";
import { gameKey, likesCopy, projectKey, type LikeKey } from "@/lib/likes/likes";
import {
  ARCADE_CATEGORIES,
  ARCADE_COPY,
  ARCADE_GAMES,
  remixPromptFor,
  filterGames,
  weeklyTop5,
  type ArcadeCategory,
  type ArcadeGame,
} from "@/lib/arcade-catalog";
import { getHallOfFame } from "@/lib/prestige/prestige.functions";
import { prestigeCopy } from "@/lib/prestige/copy";
import { nextReset } from "@/lib/prestige/hall";
import { ChampionBanner, DeepSpecsSheet, ResetCountdown } from "@/components/prestige/Prestige";

export const Route = createFileRoute("/arcade")({
  head: () => ({
    meta: [
      { title: "Cravio Arcade · Games & Creators" },
      {
        name: "description",
        content: "Play Cravio games, explore creator portfolios and follow new releases.",
      },
      { property: "og:title", content: "Cravio Arcade · Games & Creators" },
      {
        property: "og:description",
        content: "Discover games and the creators behind them in Cravio Arcade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ArcadePage,
});

const CATS: (ArcadeCategory | "all" | "favorites")[] = ["all", "favorites", ...ARCADE_CATEGORIES];

function Cover({ game, big, podium }: { game: ArcadeGame; big?: boolean; podium?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl ${big && !podium ? "aspect-[16/9]" : "aspect-[4/3]"}`}
      style={{
        background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${game.hue} / 0.8), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(game.hue + 60) % 360} / 0.7), transparent 55%), oklch(0.16 0.04 ${game.hue})`,
      }}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <span
        className={`absolute bottom-3 start-3 end-3 font-display font-bold text-foreground drop-shadow ${big && podium ? "text-2xl" : big ? "text-3xl sm:text-4xl" : "text-lg"}`}
      >
        {game.name}
      </span>
    </div>
  );
}

/** A small cover for list rows: same artwork as Cover, without the title. */
function Thumb({ game }: { game: ArcadeGame }) {
  return (
    <div
      aria-hidden
      className="relative aspect-square overflow-hidden rounded-xl"
      style={{
        background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${game.hue} / 0.8), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(game.hue + 60) % 360} / 0.7), transparent 55%), oklch(0.16 0.04 ${game.hue})`,
      }}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      />
      <span className="absolute inset-0 grid place-items-center font-display text-2xl font-bold text-foreground/90 drop-shadow">
        {game.name.charAt(0)}
      </span>
    </div>
  );
}

/** A stable hue for a community creation's cover, from its id. */
function hueOf(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** One place on the podium: a pinned showcase, a live-ranked creation or a catalog game filling an empty spot. */
type PodiumItem = {
  key: string;
  name: string;
  creator: string;
  onCreator: () => void;
  hue: number;
  href?: string;
  game?: ArcadeGame;
  specsId?: string;
  pinned?: boolean;
  locked?: boolean;
  growth: number | null;
  velocity?: number;
  plays?: number;
  likes?: number;
};

function ArcadePage() {
  const { lang, locale, t } = useI18n();
  const c = ARCADE_COPY[lang];
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ArcadeCategory | "all" | "favorites">("all");
  const [details, setDetails] = useState<ArcadeGame | null>(null);
  const [soon, setSoon] = useState<ArcadeGame | null>(null);
  const navigate = useNavigate();
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const CreatorName = ({ game }: { game: ArcadeGame }) => (
    <Button
      variant="link"
      size="sm"
      className="h-auto min-w-0 max-w-full truncate p-0 text-xs"
      onClick={() => setCreatorId(catalogCreatorId(game))}
    >
      {game.creator}
    </Button>
  );
  const [playing, setPlaying] = useState<ArcadeGame | null>(null);
  const play = (g: ArcadeGame) => {
    setSoon(null);
    if (g.flagship) void navigate({ to: "/arcade/flagship" });
    else setPlaying(g);
  };
  // "Remix": the game's full code becomes a new creation in the builder, ready to play and edit.
  const { data: viewerId = null } = useCreatorAccount();
  const remixFn = useServerFn(remixArcadeGame);
  const remixMut = useMutation({
    mutationFn: (g: ArcadeGame) => remixFn({ data: { id: g.id, lang } }),
    onSuccess: (row) => void navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e: Error) => toast.error(e.message),
  });
  const remix = (g: ArcadeGame) => {
    if (!viewerId) {
      // Signed out: keep a prompt for a game like this one, so it waits on the home page after sign-in.
      saveHomeSeed(remixPromptFor(g, lang));
      void navigate({ to: "/auth" });
      return;
    }
    remixMut.mutate(g);
  };
  const pubFn = useServerFn(listPublishedGames);
  const { data: community = [] } = useQuery({
    queryKey: ["published-games"],
    queryFn: () => pubFn(),
  });
  const top = useMemo(() => weeklyTop5(ARCADE_GAMES), []);
  const pinFn = useServerFn(getShowcasePin);
  const { data: pinned = null } = useQuery({ queryKey: ["showcase-pin"], queryFn: () => pinFn() });
  const featFn = useServerFn(listFeaturedIds);
  const { data: featuredIds = [] } = useQuery({
    queryKey: ["featured-ids"],
    queryFn: () => featFn(),
  });
  const cc = communityCopy(lang);
  const p = prestigeCopy(lang);
  const hallFn = useServerFn(getHallOfFame);
  const { data: hall = null } = useQuery({
    queryKey: ["hall-of-fame"],
    queryFn: () => hallFn(),
    refetchInterval: 120_000,
  });
  const [specsId, setSpecsId] = useState<string | null>(null);
  // Featured creations come first in the community list.
  const communitySorted = useMemo(() => {
    const f = new Set(featuredIds);
    return [...community].sort((a, b) => Number(f.has(b.id)) - Number(f.has(a.id)));
  }, [community, featuredIds]);
  // Hearts: every card on the page, counted on the server; the viewer's own also kept on the device.
  const likeKeys = useMemo(
    () => [...ARCADE_GAMES.map((g) => gameKey(g.id)), ...community.map((g) => projectKey(g.id)), ...(hall?.entries ?? []).map((e) => projectKey(e.id)), ...(pinned ? [projectKey(pinned.id)] : [])],
    [community, hall, pinned],
  );
  const likes = useLikes(likeKeys, viewerId);
  const lc = likesCopy(lang);
  const heart = (k: LikeKey) => (
    <HeartButton key={k} on={likes.mine.has(k)} count={likes.counts[k]} onToggle={() => likes.toggle(k)} label={likes.mine.has(k) ? lc.unlike : lc.like} />
  );
  const favorites = cat === "favorites";
  const list = useMemo(
    () => (favorites ? filterGames(ARCADE_GAMES, q, "all").filter((g) => likes.mine.has(gameKey(g.id))) : filterGames(ARCADE_GAMES, q, cat)),
    [q, cat, favorites, likes.mine],
  );
  const date = (d: string) => new Date(d).toLocaleDateString(locale);
  const badge = (g: ArcadeGame) =>
    g.weeksInTop5 >= 3
      ? { icon: Crown, label: c.badge3 }
      : g.weeksInTop5 === 2
        ? { icon: Flame, label: c.badge2 }
        : g.weeksInTop5 === 1
          ? { icon: Trophy, label: c.badge1 }
          : null;

  const Actions = ({ g }: { g: ArcadeGame }) => (
    <div className="flex items-center gap-2">
      <button
        onClick={() => play(g)}
        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground neon"
      >
        <Play className="h-4 w-4" />
        {c.play}
      </button>
      <button
        onClick={() => remix(g)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm"
      >
        <Repeat2 className="h-4 w-4" />
        {c.remix}
      </button>
      {heart(gameKey(g.id))}
      <button
        onClick={() => setDetails(g)}
        aria-label={c.details}
        className="ms-auto rounded-full border border-border p-1.5"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
    </div>
  );

  // The podium: an owner-pinned showcase takes #1, then the live weekly ranking by velocity,
  // then catalog games fill any place still empty.
  const podium = useMemo(() => {
    const out: PodiumItem[] = [];
    if (pinned) {
      out.push({
        key: `pin-${pinned.id}`,
        name: pinned.name,
        creator: pinned.creator_name,
        onCreator: () => setCreatorId(pinned.owner_id),
        hue: hueOf(pinned.id),
        href: `/p/${pinned.publish_slug}`,
        specsId: pinned.id,
        pinned: true,
        locked: pinned.remix_locked,
        growth: null,
      });
    }
    for (const e of hall?.entries ?? []) {
      if (out.length >= 5) break;
      if (pinned && e.id === pinned.id) continue;
      out.push({
        key: e.id,
        name: e.name,
        creator: e.creator,
        onCreator: () => setCreatorId(e.ownerId),
        hue: hueOf(e.id),
        href: e.slug ? `/p/${e.slug}` : undefined,
        specsId: e.id,
        locked: e.remixLocked,
        growth: e.growth,
        velocity: e.velocity,
        plays: e.plays,
        likes: e.likes,
      });
    }
    for (const g of top) {
      if (out.length >= 5) break;
      out.push({
        key: g.id,
        name: g.name,
        creator: g.creator,
        onCreator: () => setCreatorId(catalogCreatorId(g)),
        hue: g.hue,
        game: g,
        growth: g.flagship ? null : g.weeklyGrowth,
      });
    }
    return out;
  }, [pinned, hall, top]);
  const resetAt = hall?.resetAt ?? nextReset();

  const PodiumActions = ({ it }: { it: PodiumItem }) => (
    <div className="flex items-center gap-2">
      {it.href ? (
        <a
          href={it.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground neon"
        >
          <Play className="h-4 w-4" />
          {c.play}
        </a>
      ) : it.game ? (
        <button
          onClick={() => play(it.game!)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground neon"
        >
          <Play className="h-4 w-4" />
          {c.play}
        </button>
      ) : null}
      {it.locked ? (
        <span className="text-xs text-muted-foreground" title={cc.protectedTip}>
          🔒
        </span>
      ) : (
        <button
          onClick={() => (it.specsId ? setSpecsId(it.specsId) : it.game && setSoon(it.game))}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm"
        >
          <Repeat2 className="h-4 w-4" />
          {c.remix}
        </button>
      )}
      <button
        onClick={() => (it.specsId ? setSpecsId(it.specsId) : it.game && setDetails(it.game))}
        aria-label={p.specs}
        title={p.specs}
        className="ms-auto rounded-full border border-border p-1.5"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
    </div>
  );

  const Stats = ({ it }: { it: PodiumItem }) => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {it.velocity !== undefined && (
        <span className="font-semibold text-yellow-200" title={p.velocity}>
          ⚡ {it.velocity.toLocaleString(locale)}
        </span>
      )}
      {it.plays !== undefined && (
        <span className="text-cyan-200/90">
          <Play className="me-0.5 inline h-3 w-3" />
          {it.plays.toLocaleString(locale)}
        </span>
      )}
      {it.specsId ? heart(projectKey(it.specsId)) : it.game ? heart(gameKey(it.game.id)) : null}
      {it.pinned ? (
        <span className="inline-flex items-center gap-1 font-semibold text-yellow-300">
          <Crown className="h-3.5 w-3.5" />
          {cc.pinnedBadge}
        </span>
      ) : it.growth !== null ? (
        <span className="inline-flex items-center gap-1 font-semibold text-primary">
          <TrendingUp className="h-3.5 w-3.5" />
          {it.growth >= 0 ? "+" : ""}
          {it.growth}% {c.week}
        </span>
      ) : it.velocity !== undefined ? (
        <span className="font-semibold text-primary">{p.newEntry}</span>
      ) : null}
    </div>
  );

  const Art = ({ it, big }: { it: PodiumItem; big?: boolean }) =>
    it.game ? (
      <Cover game={it.game} big={big} podium />
    ) : (
      <a
        href={it.href}
        className="relative block aspect-[4/3] overflow-hidden rounded-xl"
        style={{
          background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${it.hue} / 0.8), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(it.hue + 60) % 360} / 0.7), transparent 55%), oklch(0.16 0.04 ${it.hue})`,
        }}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <span
          className={`absolute bottom-3 start-3 end-3 font-display font-bold text-foreground drop-shadow ${big ? "text-2xl" : "text-lg"}`}
        >
          {it.name}
        </span>
      </a>
    );

  return (
    <div className="min-h-screen pb-28">
      <header className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:flex sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-tight sm:truncate sm:text-4xl">
            {c.title}
          </h1>
          <p className="text-sm text-muted-foreground sm:truncate">{c.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <SuperAdminButton />
          <CreatorNotifications />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        <section className="hall-of-fame relative space-y-4 overflow-hidden rounded-3xl border border-yellow-300/25 p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="flex min-w-0 items-center gap-2 font-display text-xl font-bold sm:text-2xl">
                <Crown className="h-6 w-6 shrink-0 text-yellow-300 drop-shadow-[0_0_10px_rgba(250,204,21,.8)]" />
                <span className="hall-title">{c.top5}</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                {p.hallSub} · {c.reset}
              </p>
            </div>
            <ResetCountdown resetAt={resetAt} />
          </div>
          {hall?.champion && <ChampionBanner champion={hall.champion} onCreator={setCreatorId} />}
          {podium.length > 0 && (
            <ol className="podium grid gap-4 pt-5 lg:grid-cols-6 lg:items-end lg:pt-7">
              {podium.slice(0, 3).map((it, i) => (
                <li
                  key={it.key}
                  className={`podium-step podium-${i + 1} relative space-y-3 rounded-2xl p-3 sm:p-4 lg:col-span-2 ${i === 0 ? "lg:order-2 lg:-translate-y-4" : i === 1 ? "lg:order-1" : "lg:order-3"}`}
                >
                  {i === 0 && (
                    <Crown
                      aria-hidden
                      className="podium-crown absolute -top-5 left-1/2 h-9 w-9 -translate-x-1/2 text-yellow-300"
                    />
                  )}
                  <div className="relative">
                    <Art it={it} big={i === 0} />
                    <span className="podium-rank absolute top-3 start-3 rounded-full px-3 py-1 font-display text-sm font-bold">
                      #{i + 1}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-1.5 text-xs text-primary">
                    <Star className="h-3.5 w-3.5 shrink-0" />
                    {it.game?.flagship ? <span className="shrink-0">{c.flagship} ·</span> : null}
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto min-w-0 max-w-full truncate p-0 text-xs"
                      onClick={it.onCreator}
                    >
                      {it.creator}
                    </Button>
                  </div>
                  {!it.game && (
                    <div className="truncate font-display text-lg font-bold">{it.name}</div>
                  )}
                  <Stats it={it} />
                  <PodiumActions it={it} />
                </li>
              ))}
              {podium.slice(3).map((it, i) => (
                <li
                  key={it.key}
                  className="podium-step glass grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 lg:order-4 lg:col-span-3 lg:self-stretch"
                >
                  <div className="relative w-20 shrink-0 sm:w-24">
                    {it.game ? (
                      <Thumb game={it.game} />
                    ) : (
                      <div
                        aria-hidden
                        className="aspect-square rounded-xl"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${it.hue} / 0.8), transparent 60%), oklch(0.16 0.04 ${it.hue})`,
                        }}
                      />
                    )}
                    <span className="absolute -top-1.5 -start-1.5 rounded-full bg-background/90 px-2 py-0.5 font-display text-sm font-bold text-primary shadow">
                      #{i + 4}
                    </span>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="truncate font-semibold">{it.name}</div>
                    <div className="flex min-w-0 items-center gap-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto min-w-0 max-w-full truncate p-0 text-xs"
                        onClick={it.onCreator}
                      >
                        {it.creator}
                      </Button>
                    </div>
                    <Stats it={it} />
                    <PodiumActions it={it} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {community.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold">{t("חדש בקהילה")}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {communitySorted.filter((g) => !favorites || likes.mine.has(projectKey(g.id))).map((g) => (
                <article
                  key={g.id}
                  className={`relative min-w-0 rounded-2xl border bg-card/70 p-4 backdrop-blur-xl ${featuredIds.includes(g.id) ? "border-yellow-300/60 shadow-[0_0_22px_rgba(250,204,21,.22)]" : "border-purple/40"}`}
                >
                  {g.teaser && <TeaserBadge className="absolute -top-2.5 start-3 z-10" />}
                  {featuredIds.includes(g.id) && (
                    <span className="absolute -top-2 end-3 z-10 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-bold text-black">
                      <Star className="h-3 w-3 fill-black" />
                      {cc.featured}
                    </span>
                  )}
                  {!g.thumbnail_url && (
                    <a
                      href={`/p/${g.publish_slug}`}
                      tabIndex={-1}
                      aria-hidden
                      className="mb-3 grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border border-white/10"
                      style={{ background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${hueOf(g.id)} / 0.75), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(hueOf(g.id) + 60) % 360} / 0.65), transparent 55%), oklch(0.16 0.04 ${hueOf(g.id)})` }}
                    >
                      <span className="font-display text-4xl font-bold text-white/90 drop-shadow">{g.name.charAt(0)}</span>
                    </a>
                  )}
                  {g.thumbnail_url && (
                    <a
                      href={`/p/${g.publish_slug}`}
                      className="mb-3 block aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-[#0e0919]"
                      tabIndex={-1}
                      aria-hidden
                    >
                      <img
                        src={g.thumbnail_url}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.parentElement!.style.display = "none";
                        }}
                        className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-105"
                      />
                    </a>
                  )}
                  <div className="text-xs text-purple">
                    {(c as Record<string, string>)[g.category] ?? g.category}
                  </div>
                  <div className="truncate font-display text-lg">{g.name}</div>
                  {g.tagline && (
                    <div className="line-clamp-2 text-sm text-muted-foreground">{g.tagline}</div>
                  )}
                  <Button
                    variant="link"
                    size="sm"
                    className="mt-2 h-auto max-w-full truncate p-0"
                    onClick={() => setCreatorId(g.owner_id)}
                  >
                    {g.creator_name}
                  </Button>
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <Button asChild size="sm">
                      <a href={`/p/${g.publish_slug}`}>
                        <Play />
                        {c.play}
                      </a>
                    </Button>
                    {heart(projectKey(g.id))}
                    {g.remix_locked && (
                      <span className="text-muted-foreground" title={cc.protectedTip}>
                        🔒 {cc.protectedGame}
                      </span>
                    )}
                    <button
                      onClick={() => setSpecsId(g.id)}
                      aria-label={p.specs}
                      title={p.specs}
                      className="ms-auto rounded-full border border-border p-1.5"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">{c.allGames}</h2>
          <label className="glass flex items-center gap-2 rounded-full px-4 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={c.search}
              aria-label={c.search}
              className="min-w-0 flex-1 bg-transparent outline-hidden"
            />
          </label>
          <div className="scrollbar-none -mx-1 overflow-x-auto px-1 pb-1">
            <SlidingPill
              label={c.allGames!}
              value={cat}
              onChange={setCat}
              className="w-max"
              options={CATS.map((k) => ({
                id: k,
                label: k === "all" ? c.all! : k === "favorites" ? lc.favorites : c[k]!,
              }))}
            />
          </div>
          {list.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">{favorites ? lc.noFavorites : c.empty}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => {
                const b = badge(g);
                return (
                  <article key={g.id} className="glass space-y-3 rounded-2xl p-3">
                    <Cover game={g} />
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex min-w-0 items-center gap-1">
                        <span className="shrink-0">{c[g.category]} ·</span>
                        <CreatorName game={g} />
                      </span>
                      {g.flagship ? (
                        <Star className="h-4 w-4 text-primary" />
                      ) : (
                        b && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-primary">
                            <b.icon className="h-3.5 w-3.5" />
                            {b.label}
                          </span>
                        )
                      )}
                    </div>
                    <Actions g={g} />
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Dialog open={!!details} onOpenChange={(o) => !o && setDetails(null)}>
        <DialogContent className="glass">
          {details && (
            <>
              <DialogTitle className="font-display">{details.name}</DialogTitle>
              <DialogDescription>{c[details.category]}</DialogDescription>
              <dl className="grid gap-3 text-sm">
                {[
                  [Code2, c.lines, details.lines.toLocaleString(locale)],
                  [User, c.builder, details.creator],
                  [Clock, c.built, date(details.builtAt)],
                  [CalendarCheck, c.published, date(details.publishedAt)],
                  [TrendingUp, c.growth, details.flagship ? "—" : `+${details.weeklyGrowth}%`],
                  [Trophy, c.weeks, details.flagship ? "∞" : String(details.weeksInTop5)],
                ].map(([Icon, label, value]) => {
                  const I = Icon as typeof Code2;
                  return (
                    <div
                      key={label as string}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border px-3 py-2"
                    >
                      <I className="h-4 w-4 text-primary" />
                      <dt className="truncate text-muted-foreground">{label as string}</dt>
                      <dd className="font-semibold">
                        {I === User ? (
                          <Button
                            variant="link"
                            size="sm"
                            className="h-auto p-0"
                            onClick={() => {
                              setDetails(null);
                              setCreatorId(catalogCreatorId(details));
                            }}
                          >
                            {value as string}
                          </Button>
                        ) : (
                          (value as string)
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <button
                onClick={() => {
                  setDetails(null);
                  remix(details);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground neon"
              >
                <Repeat2 className="h-4 w-4" />
                {c.remix}
              </button>
            </>
          )}
        </DialogContent>
      </Dialog>

      <DeepSpecsSheet id={specsId} onClose={() => setSpecsId(null)} onCreator={setCreatorId} />
      {creatorId && (
        <CreatorProfileCard
          key={creatorId}
          creatorId={creatorId}
          onClose={() => setCreatorId(null)}
          onPlay={play}
        />
      )}
      {playing && (
        <ArcadePlayer
          game={playing}
          onClose={() => setPlaying(null)}
          onRemix={remix}
          remixing={remixMut.isPending}
        />
      )}
      <GameTrailer
        game={soon}
        onClose={() => setSoon(null)}
        onRemix={remix}
        onCreator={(g) => {
          setSoon(null);
          setCreatorId(catalogCreatorId(g));
        }}
      />
    </div>
  );
}
