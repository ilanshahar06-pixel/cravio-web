import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Loader2, Play, Plus, Swords, ThumbsUp, Timer } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { CHALLENGE_COPY, challengeErrorCode, challengeErrorText, countdownParts, CHALLENGE_THEMES, type ChallengeTheme } from "@/lib/challenges/rules";
import { getMyChallengeState, getWeeklyChallenge, setChallengeVote, submitChallengeEntry } from "@/lib/challenges/challenges.functions";
import { GlassSheet } from "@/components/GlassSheet";

function useCountdown(endsAt: string | undefined) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return endsAt && now !== null ? countdownParts(Date.parse(endsAt) - now) : null;
}

/** The Arcade's Weekly Challenge: theme, Sunday-reset countdown, entries, votes and the crown. */
export function WeeklyChallengeBanner() {
  const { lang, dir } = useI18n();
  const c = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const qc = useQueryClient();
  const getFn = useServerFn(getWeeklyChallenge);
  const mineFn = useServerFn(getMyChallengeState);
  const voteFn = useServerFn(setChallengeVote);
  const submitFn = useServerFn(submitChallengeEntry);
  // null until known: no sign-in link flashes by for a signed-in person.
  const [session, setSession] = useState<boolean | null>(null);
  const signedIn = session === true;
  const [picker, setPicker] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(!!data.session));
  }, []);
  const { data, isLoading } = useQuery({ queryKey: ["weekly-challenge"], queryFn: () => getFn(), staleTime: 30_000 });
  const mine = useQuery({ queryKey: ["my-challenge"], queryFn: () => mineFn(), enabled: signedIn, staleTime: 30_000 });
  const left = useCountdown(data?.endsAt);
  // At the weekly reset, fetch the new week's challenge (the old one's votes are closed).
  const over = !!left && left.d + left.h + left.m + left.s === 0;
  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => {
      void qc.invalidateQueries({ queryKey: ["weekly-challenge"] });
      void qc.invalidateQueries({ queryKey: ["my-challenge"] });
    }, 1500);
    return () => clearTimeout(t);
  }, [over, data?.endsAt, qc]);
  const errorText = (e: unknown) => challengeErrorText(challengeErrorCode(e instanceof Error ? e.message : ""), c);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["weekly-challenge"] });
    void qc.invalidateQueries({ queryKey: ["my-challenge"] });
  };
  const vote = useMutation({
    mutationFn: (v: { entryId: string; on: boolean }) => voteFn({ data: v }),
    onSuccess: refresh,
    onError: (e) => toast.error(errorText(e)),
  });
  const submit = useMutation({
    mutationFn: (projectId: string) => submitFn({ data: { projectId } }),
    onSuccess: () => {
      toast.success(c.submitted);
      setPicker(false);
      refresh();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const theme = (CHALLENGE_THEMES as readonly string[]).includes(data?.theme ?? "") ? (data!.theme as ChallengeTheme) : "neon";
  const title = data?.title || c.themes[theme].title;
  const brief = data?.brief || c.themes[theme].brief;
  const voted = new Set(mine.data?.votedEntryIds ?? []);
  const entries = data?.entries ?? [];
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section aria-label={c.label} className="glass relative overflow-hidden rounded-3xl p-4 sm:p-5">
      <div className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full bg-fuchsia-500/20 blur-3xl" aria-hidden />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" /> {c.label}
          </p>
          <h2 className="mt-2 font-display text-xl font-bold">{title}</h2>
          <p className="text-sm text-muted-foreground">{brief}</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-foreground/10 bg-foreground/5 px-3 py-2" aria-live="off">
          <Timer className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />
          <span className="text-xs text-muted-foreground">{c.endsIn}</span>
          <span className="font-mono text-sm font-bold tabular-nums" dir="ltr">
            {left ? `${left.d}d ${pad(left.h)}:${pad(left.m)}:${pad(left.s)}` : "—"}
          </span>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {entries.length} {c.entries}
          {data?.ready && !data.votingOpen && entries.length > 0 && <> · {c.votingClosed}</>}
        </p>
        {signedIn ? (
          <button type="button" onClick={() => setPicker(true)} disabled={!data?.ready}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-[0_0_18px_rgba(217,70,239,.4)] disabled:opacity-50">
            <Plus className="h-4 w-4" /> {c.submit}
          </button>
        ) : session === null ? (
          <span aria-hidden className="h-9 w-24 animate-pulse rounded-full bg-foreground/10" />
        ) : (
          <Link to="/auth" className="rounded-full border border-foreground/15 px-4 py-2 text-sm font-semibold hover:bg-foreground/10">{c.signIn}</Link>
        )}
      </div>

      {isLoading ? (
        <div className="relative mt-4 grid gap-2 sm:grid-cols-2" role="status" aria-label={c.loading}>
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-2xl bg-foreground/[0.06]" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="relative mt-4 rounded-2xl border border-dashed border-foreground/15 p-5 text-center">
          <p className="text-sm text-muted-foreground">{data && !data.ready ? c.notReady : c.empty}</p>
          <Link to="/" className="mt-2 inline-block text-sm font-semibold text-purple-600 hover:underline dark:text-purple-300">{c.emptyCta} {dir === "rtl" ? "←" : "→"}</Link>
        </div>
      ) : (
        <ol className="relative mt-4 grid gap-2 sm:grid-cols-2">
          {entries.slice(0, 8).map((e, i) => {
            const champ = data?.championId === e.id;
            const mineEntry = mine.data?.userId === e.creatorId;
            const on = voted.has(e.id);
            return (
              <li key={e.id} className={`flex items-center gap-3 rounded-2xl border p-2.5 ${champ ? "border-yellow-400/60 bg-yellow-400/10 shadow-[0_0_18px_rgba(250,204,21,.2)]" : "border-foreground/10 bg-foreground/5"}`}>
                <span className="w-5 shrink-0 text-center text-sm font-black text-muted-foreground">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                    {e.name}
                    {champ && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold text-black">
                        <Crown className="h-3 w-3" /> {c.champion}
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{e.creatorName}</p>
                </div>
                {e.slug && (
                  <Link to="/p/$publishSlug" params={{ publishSlug: e.slug }} aria-label={e.name} className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-foreground/10">
                    <Play className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={!signedIn || mineEntry || !data?.votingOpen || over || vote.isPending}
                  title={mineEntry ? c.errors.self : !data?.votingOpen ? c.votingClosed : undefined}
                  onClick={() => vote.mutate({ entryId: e.id, on: !on })}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition disabled:opacity-50 ${on ? "bg-cyan-500/20 text-cyan-700 ring-1 ring-cyan-400/60 dark:text-cyan-200" : "bg-foreground/10 hover:bg-foreground/15"}`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> {e.votes}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <GlassSheet open={picker} onClose={() => setPicker(false)} dir={dir} title={c.submit} icon={<Swords className="h-5 w-5 text-fuchsia-300" />} closeLabel="close">
        <p className="text-sm text-white/65">{c.pick}</p>
        {mine.isLoading ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin" />
        ) : (mine.data?.published ?? []).length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-center text-sm text-white/60">{c.pickEmpty}</p>
        ) : (
          <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
            {mine.data!.published.map((p) => {
              const entered = entries.some((e) => e.projectId === p.id);
              return (
                <li key={p.id}>
                  <button type="button" disabled={entered || submit.isPending} onClick={() => submit.mutate(p.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-start text-sm font-semibold hover:bg-white/10 disabled:opacity-50">
                    <span className="truncate">{p.name}</span>
                    {submit.isPending && submit.variables === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : entered ? <span className="text-xs text-white/50">✓</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </GlassSheet>
    </section>
  );
}
