// "Challenge a friend": the button on a game's result (creates a /c/<code> link and shares it) and
// the banner shown while playing someone's challenge (score to beat, then who won and by how much).
import { SITE_ORIGIN } from "@/lib/share-page";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Swords, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { CHALLENGE_COPY, challengePath, compareChallenge, type ChallengeGame, type ChallengeResult } from "@/lib/arcade/score-challenge";
import { createScoreChallenge, getScoreChallenge, submitChallengeAttempt } from "@/lib/arcade/score-challenge.functions";

const nf = (n: number) => n.toLocaleString("en-US");

function useSignedIn(): boolean | null {
  const { data: viewer, isPending } = useCreatorAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !mounted || isPending ? null : !!viewer;
}

export function ChallengeFriendButton({ game, gameName, score, gameRunId, className = "" }: { game: ChallengeGame; gameName: string; score: number; gameRunId: string | null; className?: string }) {
  const { lang, t } = useI18n();
  const c = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const signedIn = useSignedIn();
  const navigate = useNavigate();
  const createFn = useServerFn(createScoreChallenge);
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (signedIn === false) {
      toast(c.signIn);
      void navigate({ to: "/auth" });
      return;
    }
    if (!gameRunId) return;
    setBusy(true);
    try {
      const r = await createFn({ data: { game, runId: gameRunId } });
      if (!r.ok) {
        toast(r.reason === "migration" ? c.comingSoon : c.failed);
        return;
      }
      const url = `${SITE_ORIGIN}${challengePath(r.code)}`;
      const text = c.shareText.replace("{score}", nf(score)).replace("{game}", gameName);
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: c.title, text, url });
          return;
        } catch (e) {
          if ((e as Error)?.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success(c.copied);
      } catch {
        toast(url);
      }
    } catch {
      toast.error(c.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void go()}
      disabled={true}
      title={t("שיאים ציבוריים ואתגרי חבר מושהים זמנית עד לאימות משחק. השיא האישי נשמר במכשיר.")}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-amber-500 px-4 py-2 text-sm font-bold text-white on-accent shadow-[0_0_20px_-4px_rgba(232,121,249,.8)] transition hover:opacity-95 disabled:opacity-60 ${className}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />} {busy ? c.creating : c.button}
    </button>
  );
}

/**
 * While playing a challenge: "Dana challenges you · beat 1,234", then after each score who won and
 * by how much. Signed-in players' scores are recorded on the challenge.
 */
export function ChallengeBanner({ code, score, runId, gameRunId }: { code: string; score: number | null; runId: number; gameRunId: string | null }) {
  const { lang, t } = useI18n();
  const c = CHALLENGE_COPY[lang] ?? CHALLENGE_COPY.en;
  const signedIn = useSignedIn();
  const getFn = useServerFn(getScoreChallenge);
  const submitFn = useServerFn(submitChallengeAttempt);
  const q = useQuery({ queryKey: ["score-challenge", code], queryFn: () => getFn({ data: { code } }), retry: false, staleTime: 60_000 });
  const [outcome, setOutcome] = useState<{ text: string; result: ChallengeResult | null } | null>(null);
  const handled = useRef(0);
  const ch = q.data && q.data.ready && q.data.found ? q.data : null;

  useEffect(() => {
    if (!ch || score === null || runId === 0 || handled.current === runId || signedIn === null) return;
    handled.current = runId;
    const local = compareChallenge(score, ch.targetScore);
    const say = (r: { result: ChallengeResult; margin: number }) =>
      setOutcome({ result: r.result, text: r.result === "win" ? c.youWon.replace("{n}", nf(r.margin)) : r.result === "loss" ? c.youLost.replace("{n}", nf(r.margin)) : c.youTied });
    if (ch.expired) {
      setOutcome({ text: c.expired, result: null });
      return;
    }
    if (!signedIn || !gameRunId) {
      say(local);
      if (!signedIn) setOutcome((o) => (o ? { ...o, text: `${o.text} ${c.signInToRecord}` } : o));
      return;
    }
    void submitFn({ data: { code, runId: gameRunId } })
      .then((r) => {
        if (r.ok) say(r);
        else if (r.reason === "own") setOutcome({ text: c.ownChallenge, result: null });
        else say(local);
      })
      .catch(() => say(local));
  }, [ch, score, runId, signedIn, code, c, submitFn]);

  if (!ch) return <p role="status" className="text-xs text-muted-foreground">{t("שיאים ציבוריים ואתגרי חבר מושהים זמנית עד לאימות משחק. השיא האישי נשמר במכשיר.")}</p>;
  const tone = outcome?.result === "win" ? "from-emerald-500 to-cyan-500" : outcome?.result === "loss" ? "from-rose-500 to-fuchsia-600" : "from-violet-600 to-indigo-600";
  return (
    <p
      role="status"
      aria-live="polite"
      className={`inline-flex max-w-[92vw] items-center gap-2 rounded-full bg-gradient-to-r ${tone} px-4 py-1.5 text-xs font-bold text-white on-accent shadow-[0_0_24px_-6px_rgba(139,92,246,.9)] sm:text-sm`}
    >
      {outcome?.result === "win" ? <Trophy className="h-4 w-4 shrink-0" /> : <Swords className="h-4 w-4 shrink-0" />}
      <span className="min-w-0 truncate" dir="auto">
        {outcome ? outcome.text : `${c.challenges.replace("{name}", ch.creatorName)} · ${c.toBeat}: ${nf(ch.targetScore)}`}
      </span>
    </p>
  );
}

