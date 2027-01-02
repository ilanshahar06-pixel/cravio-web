import { catalogShotUrl, communityHue } from "@/lib/arcade-art";
import { FadeRow } from "@/components/ui/fade-row";
import { useSeason } from "@/hooks/useSeason";
import { Snowfall } from "@/components/seasonal/Decor";
import { FeaturedPicksShelf } from "@/components/collections/Collections";
import { normalizeChallengeCode } from "@/lib/arcade/score-challenge";
import { ArcadeSocialPanel } from "@/components/arcade/ArcadeSocialPanel";
import { FLAGSHIP_SCORE_ID, SCORE_COPY, readScores, type ScoreBook } from "@/lib/arcade/personal-scores";
import { fill } from "@/lib/teaser";
import { ReportDialog } from "@/components/ReportDialog";
import { REPORT_COPY } from "@/lib/reports";
import { filterCommunity } from "@/lib/arcade/all-games";
import { WeeklyChallengeBanner } from "@/components/arcade/WeeklyChallengeBanner";
import { MARKET_COPY } from "@/lib/marketplace/rules";
import { SMART_SEARCH_COPY, SMART_TAGS, clearSearchHistory, matchesTag, pushSearchHistory, readSearchHistory, trendingIds, type SmartTag } from "@/lib/arcade/smart-search";
import { ProjectCardMenu } from "@/components/ProjectCardMenu";
import { CommunityArt, GameArt } from "@/components/arcade/GameArt";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listPublishedGames } from "@/lib/projects.functions";
import {
  Search,
  Crown,
  Flame,
  Trophy,
  Flag,
  Play,
  Repeat2,
  MoreHorizontal,
  Clock,
  Code2,
  User,
  CalendarCheck,
  TrendingUp,
  Star,
  History,
  Store,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { SHELF_COPY, buildShelves, findShelf, itemKey, parseArcadeView, searchActive, shelfPreview, viewParam, type ArcadeView, type Shelf, type ShelfId, type ShelfItem } from "@/lib/arcade/shelves";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { CreatorNotifications } from "@/components/CreatorNotifications";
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
  // ?play=<id> opens a game straight away; ?challenge=<code> plays a friend's score challenge.
  // ?view=<shelf|challenge|hall> opens a sub-screen inside the Arcade.
  validateSearch: (s: Record<string, unknown>): { play?: string; challenge?: string; view?: string } => {
    const code = normalizeChallengeCode(s.challenge);
    const view = parseArcadeView(s.view);
    return {
      ...(view ? { view: viewParam(view) } : {}),
      ...(typeof s.play === "string" && /^[A-Za-z0-9:_-]{1,80}$/.test(s.play) ? { play: s.play } : {}),
      ...(code ? { challenge: code } : {}),
    };
  },
  component: ArcadePage,
});

const CATS: (ArcadeCategory | "all" | "favorites")[] = ["all", "favorites", ...ARCADE_CATEGORIES];

function Cover({ game, big, podium }: { game: ArcadeGame; big?: boolean; podium?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-[#0e0919] ${big && !podium ? "aspect-[16/9]" : "aspect-[4/3]"}`}
    >
      <GameArt game={game} image={catalogShotUrl(game.id)} />
      {/* A fixed dark scrim keeps the name readable before the picture loads, if it fails, and in light mode. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
      <span
        dir="auto"
        className={`absolute bottom-3 start-3 end-3 font-display font-bold text-white drop-shadow ${big && podium ? "text-2xl" : big ? "text-3xl sm:text-4xl" : "text-lg"}`}
      >
        {game.name}
      </span>
    </div>
  );
}

/** A small cover for list rows: same artwork as Cover, without the title. */
function Thumb({ game }: { game: ArcadeGame }) {
  return (
    <div aria-hidden className="relative aspect-square overflow-hidden rounded-xl bg-[#0e0919]">
      <GameArt game={game} image={catalogShotUrl(game.id)} />
    </div>
  );
}


/** A stable hue for a community creation's cover, from its id (shared with the creator page). */
const hueOf = communityHue;

/** One place on the podium: a pinned showcase, a live-ranked creation or a catalog game filling an empty spot. */
type PodiumItem = {
  key: string;
  name: string;
  creator: string;
  onCreator: () => void;
  hue: number;
  href?: string;
  /** A community creation's public address, to show the creation itself when it has no picture. */
  slug?: string | null;
  game?: ArcadeGame;
  /** A community creation's cover or screenshot. */
  image?: string | null;
  specsId?: string;
  pinned?: boolean;
  locked?: boolean;
  growth: number | null;
  velocity?: number;
  plays?: number;
  likes?: number;
};

function ArcadePage() {
  const { lang, locale, dir } = useI18n();
  const holiday = useSeason();
  const c = ARCADE_COPY[lang];
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<SmartTag | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [searchFocus, setSearchFocus] = useState(false);
  // Tags, categories and recent searches stay out of sight until search or Filters is opened.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const sh = SHELF_COPY[lang] ?? SHELF_COPY.en;
  useEffect(() => setHistory(readSearchHistory(typeof window === "undefined" ? null : window.localStorage)), []);
  const remember = (term: string) => setHistory(pushSearchHistory(term, window.localStorage));
  const ss = SMART_SEARCH_COPY[lang] ?? SMART_SEARCH_COPY.en;
  const trending = useMemo(() => trendingIds(ARCADE_GAMES), []);
  const [cat, setCat] = useState<ArcadeCategory | "all" | "favorites">("all");
  const [details, setDetails] = useState<ArcadeGame | null>(null);
  const [reportGame, setReportGame] = useState<string | null>(null);
  const [soon, setSoon] = useState<ArcadeGame | null>(null);
  const navigate = useNavigate();
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<ArcadeGame | null>(null);
  // Personal bests on this device, re-read whenever a game closes.
  const [scoreBook, setScoreBook] = useState<ScoreBook>({});
  useEffect(() => {
    if (!playing) setScoreBook(readScores(window.localStorage));
  }, [playing]);
  const sc = SCORE_COPY[lang] ?? SCORE_COPY.en;
  const bestOf = (g: ArcadeGame) => scoreBook[g.flagship ? FLAGSHIP_SCORE_ID : g.id]?.best ?? 0;
  const play = (g: ArcadeGame) => {
    setSoon(null);
    if (g.flagship) void navigate({ to: "/arcade/flagship" });
    else setPlaying(g);
  };
  // A challenge link opens its game once; closing the game drops the search so it stays closed.
  const search = Route.useSearch();
  const [challenge, setChallenge] = useState<string | null>(null);
  useEffect(() => {
    if (!search.play) return;
    const g = ARCADE_GAMES.find((x) => x.id === search.play);
    if (g?.flagship) {
      void navigate({ to: "/arcade/flagship", search: search.challenge ? { challenge: search.challenge } : {}, replace: true });
      return;
    }
    if (g) {
      setChallenge(search.challenge ?? null);
      setPlaying(g);
    }
    void navigate({ to: "/arcade", search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.play]);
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
  const { data: community = [], isPending: communityLoading } = useQuery({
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
    () => (favorites ? filterGames(ARCADE_GAMES, q, "all").filter((g) => likes.mine.has(gameKey(g.id))) : filterGames(ARCADE_GAMES, q, cat))
      .filter((g) => matchesTag(g, tag, trending)),
    [q, cat, favorites, likes.mine, tag, trending],
  );
  // Every published community creation sits in "All games" too, under the same search and pills.
  const communityList = useMemo(
    () => filterCommunity(community, q, cat, (id) => likes.mine.has(projectKey(id)), featuredIds)
      .filter((g) => matchesTag({ id: g.id, category: g.category, publishedAt: (g as { published_at?: string | null }).published_at ?? null }, tag, trending)),
    [community, q, cat, likes.mine, featuredIds, tag, trending],
  );
  const shelves = useMemo(
    () => buildShelves({
      games: ARCADE_GAMES,
      community,
      featuredIds,
      likedGames: new Set(ARCADE_GAMES.filter((g) => likes.mine.has(gameKey(g.id))).map((g) => g.id)),
      likedCommunity: new Set(community.filter((g) => likes.mine.has(projectKey(g.id))).map((g) => g.id)),
    }),
    [community, featuredIds, likes.mine],
  );
  const view = parseArcadeView(search.view);
  const openView = (v: ArcadeView) => {
    window.scrollTo({ top: 0 });
    void navigate({ to: "/arcade", search: (prev) => ({ ...prev, view: viewParam(v) }) });
  };
  const closeView = () => void navigate({ to: "/arcade", search: (prev) => ({ ...prev, view: undefined }) });
  const searching = searchActive(q, tag, cat);
  const shelfTitle = (id: ShelfId) => (id === "featured" ? sh.featured : id === "community" ? sh.community : id === "favorites" ? lc.favorites : c[id.slice(4)]!);
  const date = (d: string) => new Date(d).toLocaleDateString(locale);
  const badge = (g: ArcadeGame) =>
    g.weeksInTop5 >= 3
      ? { icon: Crown, label: c.badge3 }
      : g.weeksInTop5 === 2
        ? { icon: Flame, label: c.badge2 }
        : g.weeksInTop5 === 1
          ? { icon: Trophy, label: c.badge1 }
          : null;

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
        image: community.find((x) => x.id === pinned.id)?.thumbnail_url ?? null,
        href: `/p/${pinned.publish_slug}`,
        slug: pinned.publish_slug,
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
        image: community.find((x) => x.id === e.id)?.thumbnail_url ?? null,
        href: e.slug ? `/p/${e.slug}` : undefined,
        slug: e.slug,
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
        // Catalog games have no measured growth: nothing is shown rather than an invented figure.
        growth: null,
      });
    }
    return out;
  }, [pinned, hall, top, community]);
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
      <a href={it.href} className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#0e0919]">
        <CommunityArt
          id={it.specsId ?? it.key}
          name={it.name}
          image={it.image}
          slug={it.slug}
          caption={
            <>
              <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
              <span
                dir="auto"
                className={`absolute bottom-3 start-3 end-3 font-display font-bold text-white drop-shadow ${big ? "text-2xl" : "text-lg"}`}
              >
                {it.name}
              </span>
            </>
          }
        />
      </a>
    );

  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const More = dir === "rtl" ? ChevronLeft : ChevronRight;

  // A quiet card: the picture, the name, one Play button, a small heart and "•••" for everything else.
  const quietCard = (it: ShelfItem<(typeof community)[number]>) => {
    if (it.kind === "game") {
      const g = it.game;
      return (
        <article className="min-w-0 space-y-2.5">
          <button type="button" onClick={() => play(g)} aria-label={`${c.play}: ${g.name}`}
            className="group/art relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-foreground/10 bg-[#0e0919]">
            <GameArt game={g} image={catalogShotUrl(g.id)} className="transition-transform duration-500 group-hover/art:scale-[1.03]" />
          </button>
          <p className="truncate px-0.5 font-semibold" dir="auto">{g.name}</p>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => play(g)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
              <Play className="h-3.5 w-3.5 fill-current" /> {c.play}
            </button>
            {heart(gameKey(g.id))}
            <button type="button" onClick={() => setDetails(g)} aria-label={c.details} title={c.details}
              className="ms-auto grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </article>
      );
    }
    const g = it.item;
    return (
      <article className="min-w-0 space-y-2.5">
        <a href={`/p/${g.publish_slug}`} aria-label={`${c.play}: ${g.name}`}
          className="group/art relative block aspect-[16/10] overflow-hidden rounded-2xl border border-foreground/10 bg-[#0e0919]">
          <CommunityArt id={g.id} name={g.name} image={g.thumbnail_url} slug={g.teaser ? null : g.publish_slug} className="transition-transform duration-500 group-hover/art:scale-[1.03]" />
        </a>
        <p className="truncate px-0.5 font-semibold" dir="auto">{g.name}</p>
        <div className="flex items-center gap-1.5">
          <a href={`/p/${g.publish_slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            <Play className="h-3.5 w-3.5 fill-current" /> {c.play}
          </a>
          {heart(projectKey(g.id))}
          <span className="ms-auto">
            <ProjectCardMenu
              project={{ id: g.id, name: g.name, is_published: true, publish_slug: g.publish_slug }}
              ownerId={g.owner_id}
              displayName={g.name}
              onSpecs={() => setSpecsId(g.id)}
              triggerClassName="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground data-[state=open]:text-foreground"
            />
          </span>
        </div>
      </article>
    );
  };

  /** A shelf on the main screen: a short title, "View all", and 2–3 cards (a gentle swipe on phones). */
  const shelfRow = (shelf: Shelf<(typeof community)[number]>) => (
    <section aria-label={shelfTitle(shelf.id)} className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h2 className="min-w-0 truncate font-display text-lg font-bold sm:text-xl">{shelfTitle(shelf.id)}</h2>
        {shelf.items.length > 0 && (
          <button type="button" onClick={() => openView({ kind: "shelf", id: shelf.id })}
            className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
            {sh.viewAll} <More className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
        {shelfPreview(shelf).map((it) => (
          <div key={itemKey(it)} className="w-[44%] shrink-0 snap-start sm:w-auto">
            {quietCard(it)}
          </div>
        ))}
      </div>
    </section>
  );

  // While community creations load: quiet placeholder cards with the same shape as quietCard.
  const skeletonCard = (i: number) => (
    <div key={`sk-${i}`} aria-hidden className="min-w-0 space-y-2.5">
      <div className="aspect-[16/10] w-full rounded-2xl border border-foreground/10 bg-foreground/[0.07] motion-safe:animate-pulse" />
      <div className="h-[1.5rem] py-1"><div className="h-4 w-3/4 rounded-full bg-foreground/[0.08] motion-safe:animate-pulse" /></div>
      <div className="flex items-center gap-1.5">
        <div className="h-[2rem] w-20 rounded-full bg-foreground/[0.08] motion-safe:animate-pulse" />
        <div className="h-8 w-8 rounded-full bg-foreground/[0.06] motion-safe:animate-pulse" />
      </div>
    </div>
  );
  const loadingNote = <span className="sr-only" role="status">{sh.loading}</span>;
  const skeletonShelf = (
    <section aria-busy="true" aria-label={sh.community} className="space-y-4">
      {loadingNote}
      <h2 className="min-w-0 truncate font-display text-lg font-bold sm:text-xl">{sh.community}</h2>
      <div className="scrollbar-none -mx-4 flex gap-4 overflow-x-hidden px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:px-0">
        {[0, 1, 2].map((i) => <div key={i} className="w-[44%] shrink-0 sm:w-auto">{skeletonCard(i)}</div>)}
      </div>
    </section>
  );

  const backBar = (title: string) => (
    <div className="space-y-3">
      <button type="button" onClick={closeView} className="inline-flex items-center gap-1.5 rounded-full px-1 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
        <Back className="h-4 w-4" /> {sh.backToArcade}
      </button>
      <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
    </div>
  );

  const hallSection = (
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
                        <div aria-hidden className="relative aspect-square overflow-hidden rounded-xl">
                          <CommunityArt id={it.specsId ?? it.key} name={it.name} image={it.image} slug={it.slug} small />
                        </div>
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
  );

  const grid = "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3";
  const openShelf = view?.kind === "shelf" ? findShelf(shelves, view.id) : null;

  return (
    <div className="min-h-screen pb-28">
      <header className="relative mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        {/* Winter: soft snow over the title row only. */}
        {holiday.winter && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 overflow-hidden"><Snowfall /></div>}
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 truncate font-display text-2xl font-bold sm:text-3xl">{c.title}</h1>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/marketplace" aria-label={MARKET_COPY[lang].title} title={MARKET_COPY[lang].title}
              className="cravio-chip glass inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-2 text-sm font-semibold hover:bg-foreground/10">
              <Store className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />
              <span className="hidden sm:inline">{MARKET_COPY[lang].title}</span>
            </Link>
            <CreatorNotifications />
          </div>
        </div>
        <div className="relative">
          <div className="glass flex items-center gap-2 rounded-full py-1.5 pe-1.5 ps-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => { setSearchFocus(true); setFiltersOpen(true); }}
              onBlur={() => {
                setSearchFocus(false);
                remember(q);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") remember(q);
                if (e.key === "Escape") { setQ(""); setFiltersOpen(false); }
              }}
              placeholder={c.search}
              aria-label={c.search}
              className="min-w-0 flex-1 bg-transparent py-1 text-base outline-hidden sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {searching && (
              <button type="button" onClick={() => { setQ(""); setTag(null); setCat("all"); }} aria-label={sh.clear} title={sh.clear}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} aria-label={sh.filters} title={sh.filters}
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition ${filtersOpen || tag || cat !== "all" ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-foreground/10 hover:text-foreground"}`}>
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
          {searchFocus && !q && history.length > 0 && (
            <div className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-foreground/10 bg-popover p-2 text-popover-foreground shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between px-2 pb-1 text-[11px] font-semibold text-muted-foreground">
                <span>{ss.recent}</span>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setHistory(clearSearchHistory(window.localStorage))} className="hover:text-foreground">
                  {ss.clear}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {history.map((h) => (
                  <button key={h} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ(h)}
                    className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-foreground/5 px-3 py-1 text-xs hover:bg-foreground/10">
                    <History className="h-3 w-3 opacity-60" /> {h}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {filtersOpen && (
          <div className="space-y-2.5">
            <FadeRow role="group" aria-label={ss.tags} className="-mx-1 flex gap-1.5 px-1">
              {SMART_TAGS.map((tg) => (
                <button key={tg} type="button" aria-pressed={tag === tg} onClick={() => setTag((cur) => (cur === tg ? null : tg))}
                  className={`cravio-chip shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${tag === tg ? "border-primary/50 bg-primary/15 text-foreground" : "border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground"}`}>
                  {ss.names[tg]}
                </button>
              ))}
            </FadeRow>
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
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 pt-2 sm:px-6">
        {searching ? (
          // Typing or a filter: clean results in place of the shelves.
          <section aria-label={sh.results} className="space-y-5">
            <h2 className="font-display text-lg font-bold text-muted-foreground">{sh.results}</h2>
            {list.length === 0 && communityList.length === 0 && !communityLoading ? (
              <p className="py-10 text-center text-muted-foreground">{favorites ? lc.noFavorites : c.empty}</p>
            ) : (
              <div className={grid} aria-busy={communityLoading || undefined}>
                {communityLoading && loadingNote}
                {communityList.map((g) => <Fragment key={`p:${g.id}`}>{quietCard({ kind: "community", item: g })}</Fragment>)}
                {list.map((g) => <Fragment key={`g:${g.id}`}>{quietCard({ kind: "game", game: g })}</Fragment>)}
                {communityLoading && [0, 1, 2].map(skeletonCard)}
              </div>
            )}
          </section>
        ) : view?.kind === "hall" ? (
          <div className="space-y-6">
            {backBar(sh.hall)}
            {hallSection}
          </div>
        ) : view?.kind === "challenge" ? (
          <div className="space-y-6">
            {backBar(sh.weekly)}
            <WeeklyChallengeBanner />
          </div>
        ) : view?.kind === "shelf" ? (
          <div className="space-y-6">
            {backBar(shelfTitle(view.id))}
            {openShelf || communityLoading ? (
              <div className={grid} aria-busy={communityLoading || undefined}>
                {communityLoading && loadingNote}
                {openShelf?.items.map((it) => <Fragment key={itemKey(it)}>{quietCard(it)}</Fragment>)}
                {communityLoading && [0, 1, 2, 3, 4, 5].map(skeletonCard)}
              </div>
            ) : (
              <p className="py-10 text-center text-muted-foreground">{view.id === "favorites" ? lc.noFavorites : c.empty}</p>
            )}
          </div>
        ) : (
          <>
            {shelves.filter((sv) => sv.id === "featured").map((sv) => <Fragment key={sv.id}>{shelfRow(sv)}</Fragment>)}
            {/* Community creations second, right after the week's picks (placeholders while they load). */}
            {communityLoading ? skeletonShelf : shelves.filter((sv) => sv.id === "community").map((sv) => <Fragment key={sv.id}>{shelfRow(sv)}</Fragment>)}
            {/* Staff-curated collections, only when there are real ones (it renders nothing otherwise). */}
            <FeaturedPicksShelf />
            {shelves.filter((sv) => sv.id.startsWith("cat:") || sv.id === "favorites").map((sv) => <Fragment key={sv.id}>{shelfRow(sv)}</Fragment>)}
            <section aria-label={sh.challenges} className="space-y-4">
              <h2 className="font-display text-lg font-bold sm:text-xl">{sh.challenges}</h2>
              <div className="grid grid-cols-2 gap-4 sm:gap-6">
                <button type="button" onClick={() => openView({ kind: "challenge" })}
                  className="glass flex min-w-0 flex-col items-start gap-2 rounded-2xl p-4 text-start transition hover:bg-foreground/5 sm:p-5">
                  <CalendarCheck className="h-5 w-5 text-primary" />
                  <span className="font-display font-bold">{sh.weekly}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{sh.weeklySub}</span>
                </button>
                <button type="button" onClick={() => openView({ kind: "hall" })}
                  className="glass flex min-w-0 flex-col items-start gap-2 rounded-2xl p-4 text-start transition hover:bg-foreground/5 sm:p-5">
                  <Crown className="h-5 w-5 text-yellow-500 dark:text-yellow-300" />
                  <span className="font-display font-bold">{sh.hall}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{p.hallSub}</span>
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      <Dialog open={!!details} onOpenChange={(o) => !o && setDetails(null)}>
        <DialogContent className="glass">
          {details && (
            <>
              <DialogTitle className="font-display">{details.name}</DialogTitle>
              <DialogDescription>{c[details.category]}</DialogDescription>
              {(() => {
                const b = badge(details);
                const best = bestOf(details);
                if (!details.flagship && !b && best <= 0) return null;
                return (
                  <div className="flex flex-wrap gap-2 text-xs">
                    {details.flagship && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-semibold text-primary"><Star className="h-3.5 w-3.5" /> {c.flagship}</span>
                    )}
                    {!details.flagship && b && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-semibold text-primary"><b.icon className="h-3.5 w-3.5" /> {b.label}</span>
                    )}
                    {best > 0 && (
                      <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-200">
                        🏆 <span dir="auto" className="truncate">{fill(sc.beat, { n: best.toLocaleString(locale) })}</span>
                      </span>
                    )}
                  </div>
                );
              })()}
              <dl className="grid gap-3 text-sm">
                {[
                  [Code2, c.lines, details.lines.toLocaleString(locale)],
                  [User, c.builder, details.creator],
                  [Clock, c.built, date(details.builtAt)],
                  [CalendarCheck, c.published, date(details.publishedAt)],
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
              <ArcadeSocialPanel gameKey={details.flagship ? FLAGSHIP_SCORE_ID : details.id} />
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
              <button
                type="button"
                onClick={() => {
                  setReportGame(details.id);
                  setDetails(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-destructive"
              >
                <Flag className="h-3.5 w-3.5" /> {REPORT_COPY[lang].title}
              </button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <ReportDialog open={!!reportGame} onClose={() => setReportGame(null)} targetType="arcade" targetId={reportGame ?? ""} />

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
          onClose={() => {
            setPlaying(null);
            setChallenge(null);
          }}
          onRemix={remix}
          remixing={remixMut.isPending}
          challenge={challenge}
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
