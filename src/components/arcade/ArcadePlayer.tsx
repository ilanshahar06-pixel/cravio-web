import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Maximize, Minimize, Repeat2, Trophy, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ARCADE_COPY, type ArcadeGame } from "@/lib/arcade-catalog";
import { arcadeGameHtml } from "@/lib/arcade/games";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { SCORE_COPY, readScoreMessage, readScores, recordFor, saveAttempt } from "@/lib/arcade/personal-scores";
import { fill } from "@/lib/teaser";
import { fireworks } from "@/lib/fireworks";
import { useServerFn } from "@tanstack/react-start";
import { useCreatorAccount } from "@/lib/creator-account";
import { submitGameScore } from "@/lib/arcade/social.functions";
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
  const [last, setLast] = useState<{ score: number; run: number }>({ score: 0, run: 0 });
  const { data: viewerId } = useCreatorAccount();
  const submitFn = useServerFn(submitGameScore);
  const submitRef = useRef<((score: number) => void) | null>(null);
  submitRef.current = viewerId ? (score) => void submitFn({ data: { game: game.id, score } }).catch(() => {}) : null;
  useEffect(() => {
    setBest(recordFor(readScores(window.localStorage), game.id).best);
  }, [game.id]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      // Only the game's own frame may report a score.
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const score = readScoreMessage(e.data);
      if (score === null) return;
      const r = saveAttempt(window.localStorage, game.id, score);
      // Top Scores (signed in): a failure never interrupts the game.
      if (score > 0) submitRef.current?.(score);
      setBest(r.record.best);
      setLast((p) => ({ score, run: p.run + 1 }));
      if (r.newBest) {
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
    <div ref={root} dir={dir} role="dialog" aria-label={game.name} className="fixed inset-0 z-[90] bg-[#07040f]">
      <iframe
        ref={frame}
        title={game.name}
        srcDoc={store.ready ? withStorage(html, `arcade:${game.id}`, store.seed) : undefined}
        sandbox="allow-scripts"
        allow="autoplay; fullscreen; gamepad"
        onLoad={() => frame.current?.focus()}
        className="absolute inset-0 h-full w-full border-0"
      />
      <div className="pointer-events-none absolute inset-x-0 top-14 z-10 flex flex-col items-center gap-2 px-3" aria-live="polite">
        {challenge && <ChallengeBanner code={challenge} score={last.run ? last.score : null} runId={last.run} />}
        {celebrate ? (
          <p className="animate-in zoom-in-90 fade-in inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-4 py-2 text-sm font-black text-white shadow-[0_0_30px_rgba(251,191,36,.6)]">
            <Trophy size={16} /> {sc.newBest}
          </p>
        ) : best > 0 ? (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0b0716]/70 px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur-xl">
            <Trophy size={12} className="text-amber-300" /> <span dir="auto">{fill(sc.beat, { n: best.toLocaleString("en-US") })}</span>
          </p>
        ) : null}
      </div>
      {last.score > 0 && (
        <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-3" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
          <ChallengeFriendButton game={{ kind: "arcade", id: game.id }} gameName={game.name} score={last.score} />
        </div>
      )}
      <div
        className="absolute end-2 top-2 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0716]/70 p-1 sm:ps-3 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl"
        style={{ marginTop: "env(safe-area-inset-top)" }}
      >
        <span className="max-w-[40vw] truncate pe-1 font-display text-sm font-bold text-white max-sm:hidden">{game.name}</span>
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
    </div>,
    document.body,
  );
}
