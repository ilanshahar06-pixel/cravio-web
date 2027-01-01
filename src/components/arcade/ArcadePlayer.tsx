import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Maximize, Minimize, Repeat2, Trophy, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ARCADE_COPY, type ArcadeGame } from "@/lib/arcade-catalog";
import { arcadeGameHtml } from "@/lib/arcade/games";
import { withStorage } from "@/lib/creation-storage";
import { withMuteHook } from "@/lib/share-page";
import { readUiPrefs } from "@/lib/ui-prefs";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { SCORE_COPY, readLiveScoreMessage, readScoreMessage, readScores, recordFor, saveAttempt, saveLiveBest } from "@/lib/arcade/personal-scores";
import { fill } from "@/lib/teaser";
import { fireworks } from "@/lib/fireworks";
import { useServerFn } from "@tanstack/react-start";
import { useCreatorAccount } from "@/lib/creator-account";
import { submitGameScore } from "@/lib/arcade/social.functions";
import { startGameRun } from "@/lib/arcade/game-runs.functions";
import { ChallengeBanner, ChallengeFriendButton } from "./ScoreChallenge";

/** Plays an Arcade game full screen, right on the page (the game runs in a sandboxed frame). */
export function ArcadePlayer({
  game,
  onClose,
  onRemix,
  remixing,
  challenge = null,
}: {
  game: ArcadeGame;
  onClose: () => void;
  onRemix: (g: ArcadeGame) => void;
  remixing?: boolean;
  /** A friend's challenge code (from /c/<code>): each score is checked against theirs. */
  challenge?: string | null;
}) {
  const { lang, dir } = useI18n();
  const c = ARCADE_COPY[lang] ?? ARCADE_COPY.en;
  const html = useMemo(() => arcadeGameHtml(game, lang), [game, lang]);
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const store = useCreationStorage(frame, `arcade:${game.id}`, game.id);
  const [full, setFull] = useState(false);
  const sc = SCORE_COPY[lang] ?? SCORE_COPY.en;
  // Personal best on this device (read after hydration) and a short celebration on a new one.
  const [best, setBest] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  // The latest score this session, and a counter so the same score twice still counts as a new run.
  const [last, setLast] = useState<{ score: number; run: number; gameRunId: string | null }>({ score: 0, run: 0, gameRunId: null });
  const { data: viewerId } = useCreatorAccount();
  const submitFn = useServerFn(submitGameScore);
  const startFn = useServerFn(startGameRun);
  const startRef = useRef(startFn);
  startRef.current = startFn;
  const gameRunRef = useRef<string | null>(null);
  const submitRef = useRef<((score: number, runId: string) => void) | null>(null);
  submitRef.current = viewerId ? (score, runId) => void submitFn({ data: { game: game.id, score, runId } }).catch(() => {}) : null;
  // The best when the current run started: a run that beats it celebrates once at its end, even
  // though the new best was already saved mid-run.
  const runStartBest = useRef<number | null>(null);
  useEffect(() => {
    setBest(recordFor(readScores(window.localStorage), game.id).best);
    runStartBest.current = null;
  }, [game.id]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      // Only the game's own frame may report a score.
      if (!frame.current || e.source !== frame.current.contentWindow || e.origin !== "null") return;
      if ((e.data as { type?: unknown })?.type === "cravio:run-start") {
        gameRunRef.current = null;
        void startRef.current({ data: { game: game.id } }).then((r) => { gameRunRef.current = r.runId; }).catch(() => {});
        return;
      }
      const live = readLiveScoreMessage(e.data);
      if (live !== null) {
        // A best broken mid-run is saved right away (only when it beats the stored best).
        const before = recordFor(readScores(window.localStorage), game.id).best;
        if (runStartBest.current === null) runStartBest.current = before;
        const w = saveLiveBest(window.localStorage, game.id, live);
        if (w.saved) setBest(w.best);
        return;
      }
      const score = readScoreMessage(e.data);
      if (score === null) return;
      const startBest = runStartBest.current;
      runStartBest.current = null;
      const r = saveAttempt(window.localStorage, game.id, score);
      const gameRunId = gameRunRef.current;
      gameRunRef.current = null;
      // Top Scores (signed in): a failure never interrupts the game.
      if (score > 0 && gameRunId) submitRef.current?.(score, gameRunId);
      setBest(r.record.best);
      setLast((p) => ({ score, run: p.run + 1, gameRunId }));
      if (r.newBest || (startBest !== null && score > 0 && score > startBest)) {
        setCelebrate(true);
        fireworks(4, 1800);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [game.id]);
  useEffect(() => {
    if (!celebrate) return;
    const t = window.setTimeout(() => setCelebrate(false), 3500);
    return () => window.clearTimeout(t);
  }, [celebrate]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.fullscreenElement && onClose();
    const fs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void root.current?.requestFullscreen?.().catch(() => {});
  };
  const btn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white";
  return createPortal(
    // Like /p: the bar sits above the game (safe area included) and the game starts below it, so
    // the bar never covers a game's score or buttons.
    <div ref={root} dir={dir} role="dialog" aria-label={game.name} className="fixed inset-0 z-[90] flex flex-col bg-[#07040f]">
      <div
        className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#0b0716]/95 px-2 pb-1.5 shadow-[0_10px_30px_-18px_rgba(168,85,247,.6)] backdrop-blur-2xl"
        style={{ paddingTop: "max(0.375rem, env(safe-area-inset-top))" }}
      >
        <span dir="auto" className="min-w-0 truncate ps-1 font-display text-sm font-bold text-white">{game.name}</span>
        {best > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-white/80" aria-live="polite">
            <Trophy size={12} className="text-amber-300" /> <span dir="auto" className="max-sm:hidden">{fill(sc.beat, { n: best.toLocaleString("en-US") })}</span>
            <span dir="ltr" className="sm:hidden">{best.toLocaleString("en-US")}</span>
          </span>
        )}
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onRemix(game)}
            disabled={remixing}
            aria-label={c.remix}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-3 text-xs font-bold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,.9)] disabled:opacity-60"
          >
            {remixing ? <Loader2 size={14} className="animate-spin" /> : <Repeat2 size={14} />}
            <span className="max-sm:hidden">{c.remix}</span>
          </button>
          <button type="button" onClick={toggleFull} className={btn} aria-label="Fullscreen">
            {full ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
          <button type="button" onClick={onClose} className={btn} aria-label={c.close}>
            <X size={17} />
          </button>
        </div>
      </div>
      {challenge && (
        <div className="flex shrink-0 justify-center bg-[#0b0716]/95 px-3 py-1.5">
          <ChallengeBanner code={challenge} score={last.run ? last.score : null} runId={last.run} gameRunId={last.gameRunId} />
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        <iframe
          ref={frame}
          title={game.name}
          srcDoc={store.ready ? withMuteHook(withStorage(html, `arcade:${game.id}`, store.seed)) : undefined}
          sandbox="allow-scripts"
          allow="autoplay; fullscreen; gamepad"
          onLoad={() => {
            // Settings → "Mute arcade sounds": the game starts silent.
            if (readUiPrefs().arcadeMute) frame.current?.contentWindow?.postMessage({ type: "cravio:mute", muted: true }, "*");
            frame.current?.focus();
          }}
          className="block h-full w-full border-0"
        />
        {celebrate && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-10 flex justify-center px-3" aria-live="polite">
            <p className="animate-in zoom-in-90 fade-in inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-4 py-2 text-sm font-black text-white shadow-[0_0_30px_rgba(251,191,36,.6)]">
              <Trophy size={16} /> {sc.newBest}
            </p>
          </div>
        )}
        {last.score > 0 && (
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-3" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
            <ChallengeFriendButton game={{ kind: "arcade", id: game.id }} gameName={game.name} score={last.score} gameRunId={last.gameRunId} />
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
