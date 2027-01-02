// A friend's score challenge: the score to beat, who has tried, who won and by how much.
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Crown, Gamepad2, Swords, Trophy } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { CHALLENGE_COPY, challengePlayHref, marginText } from "@/lib/arcade/score-challenge";
import { getScoreChallenge, type ChallengeView } from "@/lib/arcade/score-challenge.functions";

const DEFAULT_TITLE = "Score challenge · Cravio Arcade";
const DEFAULT_DESCRIPTION = "A friend challenged you to beat their score on Cravio. Can you win?";

export const Route = createFileRoute("/c/$code")({
  // Loaded on the server too, so link previews show who is challenging and the score to beat.
  loader: async ({ params }): Promise<ChallengeView | null> => {
    try {
      return await getScoreChallenge({ data: { code: params.code } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData }) => {
    const ch = loaderData && loaderData.ready && loaderData.found ? loaderData : null;
    const game = ch?.game.name ?? "Cravio Arcade";
    const title = ch ? `${ch.creatorName} challenges you · ${game}` : DEFAULT_TITLE;
    const description = ch ? `Score to beat: ${ch.targetScore.toLocaleString("en-US")}. Can you win?` : DEFAULT_DESCRIPTION;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ChallengePage,
});

const nf = (n: number) => n.toLocaleString("en-US");

function ChallengePage() {
  const { lang, dir, locale, t } = useI18n();
  const c = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const view = Route.useLoaderData();
  const ch = view && view.ready && view.found ? view : null;
  const href = ch ? challengePlayHref(ch.game, ch.code) : null;

  return (
    <main dir={dir} className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-4 pb-10 pt-6 text-foreground">
      <Link to="/arcade" className="inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {c.back}
      </Link>

      {!ch ? (
        <section className="glass mt-10 rounded-3xl p-6 text-center">
          <Swords className="mx-auto h-10 w-10 text-primary" />
          <h1 className="mt-3 font-display text-xl font-bold">{c.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{!view || !view.ready ? t("שיאים ציבוריים ואתגרי חבר מושהים זמנית עד לאימות משחק. השיא האישי נשמר במכשיר.") : c.notFound}</p>
          <Link to="/arcade" className="lux-btn lux-accent mt-5 inline-flex !py-2 text-sm">
            <Gamepad2 className="h-4 w-4" /> {c.back}
          </Link>
        </section>
      ) : (
        <>
          <section className="glass mt-6 rounded-3xl p-5 text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
              <Swords className="h-3.5 w-3.5" /> {c.title}
            </p>
            <h1 className="mt-3 font-display text-2xl font-bold" dir="auto">
              {c.challenges.replace("{name}", ch.creatorName)}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground" dir="auto">
              {ch.game.name ?? c.unknownGame}
            </p>
            <p className="mt-5 text-xs uppercase tracking-wide text-muted-foreground">{c.toBeat}</p>
            <p className="font-mono text-5xl font-black text-primary" dir="ltr">
              {nf(ch.targetScore)}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {ch.expired ? c.expired : c.expires.replace("{date}", new Date(ch.expiresAt).toLocaleDateString(locale, { month: "short", day: "numeric" }))}
            </p>
            {!ch.expired && href && (
              <a href={href} className="lux-btn lux-accent mt-5 inline-flex w-full justify-center !py-3 text-base font-bold">
                <Gamepad2 className="h-5 w-5" /> {c.play}
              </a>
            )}
          </section>

          <section className="glass mt-4 rounded-3xl p-4" aria-label={c.attempts}>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <Trophy className="h-4 w-4 text-primary" /> {c.attempts}
              {ch.attemptCount > 0 && <span className="text-xs font-normal text-muted-foreground">({ch.attemptCount})</span>}
            </h2>
            {ch.attempts.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{c.noAttempts}</p>
            ) : (
              <ol className="mt-2 divide-y divide-border">
                {ch.attempts.map((a, i) => (
                  <li key={`${a.name}-${a.createdAt}-${i}`} className="flex items-center gap-3 py-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground/5 text-xs font-bold">
                      {i === 0 && a.result === "win" ? <Crown className="h-4 w-4 text-primary" /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">
                      {a.name}
                      {i === 0 && a.result === "win" && <span className="ms-2 text-xs font-normal text-primary">{c.leader}</span>}
                    </span>
                    <span className="text-end">
                      <span className="block font-mono text-sm font-bold" dir="ltr">
                        {nf(a.score)}
                      </span>
                      <span
                        className={`block text-[11px] font-semibold ${a.result === "win" ? "text-emerald-600 dark:text-emerald-400" : a.result === "loss" ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}
                      >
                        {marginText(c, a)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </main>
  );
}
