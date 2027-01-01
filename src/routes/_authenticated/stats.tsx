// Creator Stats: real opens, plays, likes and remixes per creation. No invented numbers: an empty
// state before anything happened, "coming soon" before the database update.
import { createFileRoute, Link } from "@tanstack/react-router";
import { CravioBolt } from "@/components/brand/CravioBolt";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, BarChart3, Eye, Gamepad2, Heart, Loader2, Repeat2 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { useI18n } from "@/lib/i18n";
import { fill } from "@/lib/teaser";
import { STATS_COPY, STATS_DAYS, type CreationStats, type StatsDays } from "@/lib/analytics/creation-stats";
import { getMyCreationStats } from "@/lib/analytics/creation-stats.functions";

export const Route = createFileRoute("/_authenticated/stats")({
  head: () => ({
    meta: [
      { title: "Stats · Cravio" },
      { name: "description", content: "Opens, plays, likes and remixes of your Cravio creations." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Stats · Cravio" },
      { property: "og:description", content: "Opens, plays, likes and remixes of your Cravio creations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StatsPage,
});

const nf = (n: number, locale: string) => n.toLocaleString(locale);

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  const w = 120;
  const h = 32;
  const step = values.length > 1 ? w / (values.length - 1) : w;
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label} className="shrink-0 text-primary rtl:-scale-x-100">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function StatsPage() {
  const { lang, dir, locale } = useI18n();
  const c = STATS_COPY[lang] ?? STATS_COPY.en;
  const [days, setDays] = useState<StatsDays>(30);
  const statsFn = useServerFn(getMyCreationStats);
  const q = useQuery({ queryKey: ["creation-stats", days], queryFn: () => statsFn({ data: { days } }), retry: false, placeholderData: (p) => p });
  const r = q.data;
  const tiles = r?.ready
    ? [
        { label: c.opens, value: r.totals.opens, Icon: Eye },
        { label: c.plays, value: r.totals.plays, Icon: Gamepad2 },
        { label: c.likes, value: r.totals.likes, Icon: Heart },
        { label: c.remixes, value: r.totals.remixes, Icon: Repeat2 },
      ]
    : [];
  const active = r?.ready ? r.creations.filter((x) => x.opens + x.plays + x.likes + x.remixes > 0 || x.isPublished) : [];

  return (
    <div dir={dir} className="min-h-[100dvh] text-foreground">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 pb-32 pt-6 sm:px-6">
        <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {c.back}
        </Link>
        <h1 className="mt-3 flex items-center gap-2 font-display text-2xl font-bold">
          <BarChart3 className="h-6 w-6 text-primary" /> {c.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{c.intro}</p>

        {/* The period choice shows only once stats are open; before that the page is just "coming soon". */}
        {r?.ready && (
        <div role="radiogroup" aria-label={c.title} className="mt-4 flex gap-1.5">
          {STATS_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={days === d}
              onClick={() => setDays(d)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${days === d ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}
            >
              {fill(c.lastDays, { n: d })}
            </button>
          ))}
          {q.isFetching && <Loader2 className="ms-1 h-4 w-4 animate-spin self-center text-muted-foreground" aria-hidden />}
        </div>
        )}

        {q.isPending ? (
          <p role="status" className="mt-6 text-sm text-muted-foreground">
            <Loader2 className="me-1 inline h-4 w-4 animate-spin" />
          </p>
        ) : !r || q.isError ? (
          <p role="status" className="glass mt-6 rounded-2xl p-4 text-sm text-muted-foreground">{c.failed}</p>
        ) : !r.ready ? (
          r.reason === "migration" ? (
            <div role="status" className="glass bolt-backdrop mx-auto mt-8 max-w-md overflow-hidden rounded-3xl p-8 text-center">
              <CravioBolt className="bolt-mark text-foreground" size="100%" />
              <BarChart3 className="mx-auto h-10 w-10 text-primary" aria-hidden />
              <p className="mt-3 font-display text-lg font-bold">{c.comingSoon}</p>
            </div>
          ) : (
            <p role="status" className="glass mt-6 rounded-2xl p-4 text-sm text-muted-foreground">{c.failed}</p>
          )
        ) : (
          <>
            <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map(({ label, value, Icon }) => (
                <div key={label} className="glass rounded-2xl p-3">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold" dir="ltr">
                    {nf(value, locale)}
                  </p>
                </div>
              ))}
            </section>

            {active.length === 0 ? (
              <div className="glass mt-5 rounded-2xl p-6 text-center">
                <p className="text-sm text-muted-foreground">{c.empty}</p>
                <Link to="/projects" className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-2 hover:underline">
                  {c.emptyCta}
                </Link>
              </div>
            ) : (
              <ul className="mt-5 space-y-2">
                {active.map((x) => (
                  <CreationRow key={x.id} x={x} c={c} locale={locale} />
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function CreationRow({ x, c, locale }: { x: CreationStats; c: (typeof STATS_COPY)["en"]; locale: string }) {
  const cells = [
    { label: c.opens, value: x.opens },
    { label: c.plays, value: x.plays },
    { label: c.likes, value: x.likes },
    { label: c.remixes, value: x.remixes },
  ];
  return (
    <li className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold" dir="auto">
          {x.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {x.isPublished && x.slug ? (
            <a href={`/p/${x.slug}`} className="text-primary underline-offset-2 hover:underline">
              {c.open}
            </a>
          ) : (
            c.draft
          )}
        </p>
      </div>
      <Sparkline values={x.series} label={c.perDay} />
      <dl className="grid grid-cols-4 gap-2 text-center sm:w-72">
        {cells.map((cell) => (
          <div key={cell.label}>
            <dt className="truncate text-[10px] text-muted-foreground">{cell.label}</dt>
            <dd className="font-mono text-sm font-bold" dir="ltr">
              {nf(cell.value, locale)}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
