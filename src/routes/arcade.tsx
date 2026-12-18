import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listPublishedGames } from "@/lib/projects.functions";
import { Search, Crown, Flame, Trophy, Play, Repeat2, MoreHorizontal, Rocket, Clock, Code2, User, CalendarCheck, TrendingUp, Star } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { SuperAdminButton } from "@/components/admin/SuperAdminDrawer";
import { getShowcasePin, listFeaturedIds } from "@/lib/community/community.functions";
import { communityCopy } from "@/lib/community/copy";
import { catalogCreatorId } from "@/lib/creator-rules";
import { ARCADE_COPY, ARCADE_GAMES, filterGames, weeklyTop5, type ArcadeCategory, type ArcadeGame } from "@/lib/arcade-catalog";

export const Route = createFileRoute("/arcade")({
  head: () => ({ meta: [{ title: "Cravio Arcade · Games & Creators" }, { name: "description", content: "Play Cravio games, explore creator portfolios and follow new releases." }, { property: "og:title", content: "Cravio Arcade · Games & Creators" }, { property: "og:description", content: "Discover games and the creators behind them in Cravio Arcade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ArcadePage,
});

const CATS: (ArcadeCategory | "all")[] = ["all", "space", "racing", "action", "arcade", "puzzle", "versus"];

function Cover({ game, big }: { game: ArcadeGame; big?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl ${big ? "aspect-[16/9]" : "aspect-[4/3]"}`}
      style={{ background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${game.hue} / 0.8), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(game.hue + 60) % 360} / 0.7), transparent 55%), oklch(0.16 0.04 ${game.hue})` }}
    >
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
      <span className={`absolute bottom-3 start-3 font-display font-bold text-foreground drop-shadow ${big ? "text-3xl sm:text-4xl" : "text-lg"}`}>{game.name}</span>
    </div>
  );
}

/** A small cover for list rows: same artwork as Cover, without the title. */
function Thumb({ game }: { game: ArcadeGame }) {
  return (
    <div
      aria-hidden
      className="relative aspect-square overflow-hidden rounded-xl"
      style={{ background: `radial-gradient(circle at 30% 30%, oklch(0.7 0.25 ${game.hue} / 0.8), transparent 60%), radial-gradient(circle at 75% 80%, oklch(0.55 0.22 ${(game.hue + 60) % 360} / 0.7), transparent 55%), oklch(0.16 0.04 ${game.hue})` }}
    >
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
      <span className="absolute inset-0 grid place-items-center font-display text-2xl font-bold text-foreground/90 drop-shadow">{game.name.charAt(0)}</span>
    </div>
  );
}

function ArcadePage() {
  const { lang, locale, t } = useI18n();
  const c = ARCADE_COPY[lang];
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ArcadeCategory | "all">("all");
  const [details, setDetails] = useState<ArcadeGame | null>(null);
  const [soon, setSoon] = useState<ArcadeGame | null>(null);
  const navigate = useNavigate();
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const CreatorName = ({ game }: { game: ArcadeGame }) => <Button variant="link" size="sm" className="h-auto min-w-0 max-w-full truncate p-0 text-xs" onClick={() => setCreatorId(catalogCreatorId(game))}>{game.creator}</Button>;
  const play = (g: ArcadeGame) => (g.flagship ? void navigate({ to: "/arcade/flagship" }) : setSoon(g));
  const pubFn = useServerFn(listPublishedGames);
  const { data: community = [] } = useQuery({ queryKey: ["published-games"], queryFn: () => pubFn() });
  const top = useMemo(() => weeklyTop5(ARCADE_GAMES), []);
  const pinFn = useServerFn(getShowcasePin);
  const { data: pinned = null } = useQuery({ queryKey: ["showcase-pin"], queryFn: () => pinFn() });
  const featFn = useServerFn(listFeaturedIds);
  const { data: featuredIds = [] } = useQuery({ queryKey: ["featured-ids"], queryFn: () => featFn() });
  const cc = communityCopy(lang);
  // Featured creations come first in the community list.
  const communitySorted = useMemo(() => {
    const f = new Set(featuredIds);
    return [...community].sort((a, b) => Number(f.has(b.id)) - Number(f.has(a.id)));
  }, [community, featuredIds]);
  const list = useMemo(() => filterGames(ARCADE_GAMES, q, cat), [q, cat]);
  const date = (d: string) => new Date(d).toLocaleDateString(locale);
  const badge = (g: ArcadeGame) => (g.weeksInTop5 >= 3 ? { icon: Crown, label: c.badge3 } : g.weeksInTop5 === 2 ? { icon: Flame, label: c.badge2 } : g.weeksInTop5 === 1 ? { icon: Trophy, label: c.badge1 } : null);

  const Actions = ({ g }: { g: ArcadeGame }) => (
    <div className="flex items-center gap-2">
      <button onClick={() => play(g)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground neon"><Play className="h-4 w-4" />{c.play}</button>
      <button onClick={() => setSoon(g)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm"><Repeat2 className="h-4 w-4" />{c.remix}</button>
      <button onClick={() => setDetails(g)} aria-label={c.details} className="ms-auto rounded-full border border-border p-1.5"><MoreHorizontal className="h-4 w-4" /></button>
    </div>
  );

  // A creation the owner pinned takes the #1 spot; the rest of the podium moves down one place.
  const [first, ...rest] = top;
  const others = pinned ? top.slice(0, 4) : rest;

  return (
    <div className="min-h-screen pb-28">
      <header className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:flex sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-tight sm:truncate sm:text-4xl">{c.title}</h1>
          <p className="text-sm text-muted-foreground sm:truncate">{c.subtitle}</p>
        </div>
        <div className="flex items-center gap-2"><SuperAdminButton /><CreatorNotifications /></div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        <section className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex min-w-0 items-center gap-2 font-display text-xl font-bold"><Trophy className="h-5 w-5 shrink-0 text-primary" /><span>{c.top5}</span></h2>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" />{c.reset}</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            {pinned ? (
              <article className="glass neon space-y-3 rounded-2xl border border-yellow-300/50 p-4 shadow-[0_0_30px_rgba(250,204,21,.25)]">
                <a href={`/p/${pinned.publish_slug}`} className="relative block aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br from-purple-600/60 via-fuchsia-500/30 to-cyan-400/40">
                  <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(oklch(1 0 0 / .15) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .15) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
                  <span className="absolute bottom-3 start-3 font-display text-3xl font-bold text-foreground drop-shadow sm:text-4xl">{pinned.name}</span>
                  <span className="absolute top-3 start-3 rounded-full bg-background/80 px-3 py-1 text-xs font-bold text-primary backdrop-blur-sm">#1</span>
                  <span className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-3 py-1 text-xs font-bold text-black shadow-[0_0_14px_rgba(250,204,21,.7)]"><Crown className="h-3.5 w-3.5" />{cc.pinnedBadge}</span>
                </a>
                {pinned.tagline && <p className="line-clamp-2 text-sm text-muted-foreground">{pinned.tagline}</p>}
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-primary"><Star className="h-3.5 w-3.5" />{c.by} <Button variant="link" size="sm" className="h-auto min-w-0 max-w-full truncate p-0 text-xs" onClick={() => setCreatorId(pinned.owner_id)}>{pinned.creator_name}</Button></div>
                <div className="flex items-center gap-2">
                  <a href={`/p/${pinned.publish_slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground neon"><Play className="h-4 w-4" />{c.play}</a>
                  {pinned.remix_locked && <span className="ms-auto text-xs text-muted-foreground" title={cc.protectedTip}>🔒 {cc.protectedGame}</span>}
                </div>
              </article>
            ) : first && (
              <article className="glass neon space-y-3 rounded-2xl p-4">
                <div className="relative">
                  <Cover game={first} big />
                  <span className="absolute top-3 start-3 rounded-full bg-background/80 px-3 py-1 text-xs font-bold text-primary backdrop-blur-sm">#1</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-primary"><Star className="h-3.5 w-3.5" />{c.flagship} · {c.by} <CreatorName game={first} /></div>
                <Actions g={first} />
              </article>
            )}
            <div className="grid gap-3">
              {others.map((g, i) => (
                <article key={g.id} className="glass grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3">
                  <div className="relative w-20 shrink-0 sm:w-24">
                    <Thumb game={g} />
                    <span className="absolute -top-1.5 -start-1.5 rounded-full bg-background/90 px-2 py-0.5 font-display text-sm font-bold text-primary shadow">#{i + 2}</span>
                  </div>
                  <div className="min-w-0 space-y-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <span className="truncate font-semibold">{g.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary"><TrendingUp className="h-3.5 w-3.5" />+{g.weeklyGrowth}% {c.week}</span>
                    </div>
                    <CreatorName game={g} />
                    <Actions g={g} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {community.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold">{t("חדש בקהילה")}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {communitySorted.map((g) => (
                <article key={g.id} className={`relative min-w-0 rounded-2xl border bg-card/70 p-4 backdrop-blur-xl ${featuredIds.includes(g.id) ? "border-yellow-300/60 shadow-[0_0_22px_rgba(250,204,21,.22)]" : "border-purple/40"}`}>
                  {featuredIds.includes(g.id) && <span className="absolute -top-2 end-3 z-10 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-bold text-black"><Star className="h-3 w-3 fill-black" />{cc.featured}</span>}
                  {g.thumbnail_url && (
                    <a href={`/p/${g.publish_slug}`} className="mb-3 block aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-[#0e0919]" tabIndex={-1} aria-hidden>
                      <img src={g.thumbnail_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.parentElement!.style.display = "none"; }} className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-105" />
                    </a>
                  )}
                  <div className="text-xs text-purple">{(c as Record<string, string>)[g.category] ?? g.category}</div>
                  <div className="truncate font-display text-lg">{g.name}</div>
                  {g.tagline && <div className="line-clamp-2 text-sm text-muted-foreground">{g.tagline}</div>}
                  <Button variant="link" size="sm" className="mt-2 h-auto max-w-full truncate p-0" onClick={() => setCreatorId(g.owner_id)}>{g.creator_name}</Button>
                  <div className="mt-3 flex items-center gap-2 text-xs"><Button asChild size="sm"><a href={`/p/${g.publish_slug}`}><Play />{c.play}</a></Button>{g.remix_locked && <span className="ms-auto text-muted-foreground" title={cc.protectedTip}>🔒 {cc.protectedGame}</span>}</div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">{c.allGames}</h2>
          <label className="glass flex items-center gap-2 rounded-full px-4 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} aria-label={c.search} className="min-w-0 flex-1 bg-transparent outline-hidden" />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATS.map((k) => (
              <button key={k} onClick={() => setCat(k)} aria-pressed={cat === k} className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${cat === k ? "border-primary bg-primary text-primary-foreground neon" : "border-border"}`}>{c[k]}</button>
            ))}
          </div>
          {list.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">{c.empty}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => {
                const b = badge(g);
                return (
                  <article key={g.id} className="glass space-y-3 rounded-2xl p-3">
                    <Cover game={g} />
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex min-w-0 items-center gap-1"><span className="shrink-0">{c[g.category]} ·</span><CreatorName game={g} /></span>
                      {g.flagship ? <Star className="h-4 w-4 text-primary" /> : b && <span className="inline-flex shrink-0 items-center gap-1 text-primary"><b.icon className="h-3.5 w-3.5" />{b.label}</span>}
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
                    <div key={label as string} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border px-3 py-2">
                      <I className="h-4 w-4 text-primary" /><dt className="truncate text-muted-foreground">{label as string}</dt><dd className="font-semibold">{I === User ? <Button variant="link" size="sm" className="h-auto p-0" onClick={() => { setDetails(null); setCreatorId(catalogCreatorId(details)); }}>{value as string}</Button> : value as string}</dd>
                    </div>
                  );
                })}
              </dl>
              <button onClick={() => { setSoon(details); setDetails(null); }} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground neon"><Repeat2 className="h-4 w-4" />{c.remix}</button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {creatorId && <CreatorProfileCard key={creatorId} creatorId={creatorId} onClose={() => setCreatorId(null)} onPlay={play} />}
      <Dialog open={!!soon} onOpenChange={(o) => !o && setSoon(null)}>
        <DialogContent className="glass text-center">
          <Rocket className="mx-auto h-12 w-12 text-primary drop-shadow-[0_0_12px_var(--primary)]" />
          <DialogTitle className="font-display text-2xl">{c.soonTitle}</DialogTitle>
          <DialogDescription>{soon?.name} — {c.soonBody}</DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
}
