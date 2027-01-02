import { useCallback, useEffect, useRef, useState } from "react";
import { ChallengeBanner, ChallengeFriendButton } from "@/components/arcade/ScoreChallenge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Bomb,
  Heart,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { flagCopy } from "@/lib/games/flagship-copy";
import { NeonAudio } from "@/lib/games/flagship-audio";
import { drawWorld } from "@/lib/games/flagship-render";
import { flagshipLeaderboard, submitFlagshipScore } from "@/lib/games/flagship.functions";
import { fireworks } from "@/lib/fireworks";
import { FLAGSHIP_SCORE_ID, SCORE_COPY, adoptLegacyBest, saveAttempt } from "@/lib/arcade/personal-scores";
import { startGameRun } from "@/lib/arcade/game-runs.functions";
import { fill } from "@/lib/teaser";
import {
  FIELD_H,
  FIELD_W,
  LEVEL_COUNT,
  MAX_HEARTS,
  createWorld,
  levelPlan,
  levelProgress,
  nextLevel,
  step,
  type Input,
  type World,
} from "@/lib/games/flagship-neon-strike";

type Screen = "intro" | "play" | "paused" | "clear" | "over" | "win";
type Hud = {
  score: number;
  hearts: number;
  bombs: number;
  combo: number;
  level: number;
  name: string;
  progress: number;
  boss: { shield: number; hull: number; stage: number } | null;
  power: number;
  shield: boolean;
};

const BEST_KEY = "cravio:nsc:best";
const CRT_KEY = "cravio:nsc:crt";
const MUTE_KEY = "cravio:nsc:muted";

function readLocal(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function hudOf(w: World): Hud {
  const boss = w.boss ? w.enemies.find((e) => e.kind === "mothership") : undefined;
  return {
    score: w.score,
    hearts: w.player.hearts,
    bombs: w.player.bombs,
    combo: w.combo,
    level: w.plan.n,
    name: w.plan.name,
    progress: levelProgress(w),
    boss:
      w.boss && boss
        ? {
            shield: w.boss.shield / w.boss.shieldMax,
            hull: Math.max(0, boss.hp) / boss.max,
            stage: w.boss.stage,
          }
        : null,
    power: w.player.power,
    shield: w.player.shield > 0,
  };
}

/** Neon Cyber Strike, full screen: canvas game, HUD, overlays and the cloud leaderboard. */
export function FlagshipGame({ onClose, challenge = null }: { onClose: () => void; challenge?: string | null }) {
  const { lang, dir, locale, t } = useI18n();
  const c = flagCopy(lang);
  const sc = SCORE_COPY[lang] ?? SCORE_COPY.en;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World>(createWorld(0));
  const audioRef = useRef<NeonAudio | null>(null);
  const inputRef = useRef<Input>({ target: null, dx: 0, dy: 0, bomb: false });
  const keys = useRef(new Set<string>());
  const armedAt = useRef(0);
  const [screen, setScreen] = useState<Screen>("intro");
  const screenRef = useRef<Screen>("intro");
  screenRef.current = screen;
  const [hud, setHud] = useState<Hud>(() => hudOf(worldRef.current));
  const [armed, setArmed] = useState(false);
  const [banner, setBanner] = useState<{
    text: string;
    tone: "warn" | "good" | "info";
    id: number;
  } | null>(null);
  const [crt, setCrt] = useState(true);
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);
  const [touch, setTouch] = useState(false);
  const [result, setResult] = useState<{ newBest: boolean; cloud: string | null } | null>(null);

  useEffect(() => {
    setCrt(readLocal(CRT_KEY, "1") === "1");
    setMuted(readLocal(MUTE_KEY, "0") === "1");
    // The score book keeps the best and the last 10 runs; an older single best is taken in once.
    setBest(adoptLegacyBest(window.localStorage, FLAGSHIP_SCORE_ID, Number(readLocal(BEST_KEY, "0")) || 0).best);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    audioRef.current = new NeonAudio();
    return () => audioRef.current?.close();
  }, []);
  useEffect(() => {
    audioRef.current?.setMuted(muted);
    writeLocal(MUTE_KEY, muted ? "1" : "0");
  }, [muted]);
  useEffect(() => writeLocal(CRT_KEY, crt ? "1" : "0"), [crt]);

  const qc = useQueryClient();
  const boardFn = useServerFn(flagshipLeaderboard);
  const board = useQuery({
    queryKey: ["flagship-board"],
    queryFn: () => boardFn(),
    staleTime: 30_000,
  });
  const submitFn = useServerFn(submitFlagshipScore);
  const startFn = useServerFn(startGameRun);
  const gameRunRef = useRef<string | null>(null);
  const submit = useMutation({
    mutationFn: (d: { runId: string; score: number; level: number }) => submitFn({ data: d }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["flagship-board"] }),
  });

  const say = useCallback((text: string, tone: "warn" | "good" | "info" = "info") => {
    const id = Date.now() + Math.random();
    setBanner({ text, tone, id });
    setTimeout(() => setBanner((b) => (b?.id === id ? null : b)), 2200);
  }, []);

  // Fit the 480×800 field inside the screen, sharp on high-density displays.
  const fit = useCallback(() => {
    const cv = canvasRef.current;
    const box = boxRef.current;
    if (!cv || !box) return;
    const scale = Math.min(box.clientWidth / FIELD_W, box.clientHeight / FIELD_H);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = `${Math.floor(FIELD_W * scale)}px`;
    cv.style.height = `${Math.floor(FIELD_H * scale)}px`;
    cv.width = Math.floor(FIELD_W * scale * dpr);
    cv.height = Math.floor(FIELD_H * scale * dpr);
    const ctx = cv.getContext("2d");
    ctx?.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (ctx) drawWorld(ctx, worldRef.current);
  }, []);
  useEffect(() => {
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  // The last finished run, for "Challenge a friend" and a friend's challenge.
  const [run, setRun] = useState<{ score: number; n: number; gameRunId: string | null }>({ score: 0, n: 0, gameRunId: null });
  const endRun = useCallback(
    async (w: World, won: boolean) => {
      const score = w.score;
      const run = saveAttempt(window.localStorage, FLAGSHIP_SCORE_ID, score);
      const newBest = run.newBest;
      if (newBest) {
        writeLocal(BEST_KEY, String(score));
        setBest(score);
        fireworks(5, 2200);
      }
      setResult({ newBest, cloud: null });
      const gameRunId = gameRunRef.current;
      gameRunRef.current = null;
      setRun((p) => ({ score, n: p.n + 1, gameRunId }));
      setScreen(won ? "win" : "over");
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setResult({ newBest, cloud: c.signIn });
        return;
      }
      if (!gameRunId) {
        setResult({ newBest, cloud: c.notReady });
        return;
      }
      try {
        const r = await submit.mutateAsync({
          runId: gameRunId,
          score,
          level: w.plan.n,
        });
        setResult({
          newBest,
          cloud: r.ok
            ? r.improved
              ? c.saved
              : null
            : r.reason === "not_ready"
              ? c.notReady
              : null,
        });
      } catch {
        setResult({ newBest, cloud: null });
      }
    },
    [c, submit],
  );

  // The game loop runs while playing.
  const live = useRef({ c, say, endRun });
  live.current = { c, say, endRun };
  useEffect(() => {
    if (screen !== "play") return;
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let raf = 0;
    let last = performance.now();
    let hudCd = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const w = worldRef.current;
      const k = keys.current;
      const inp = inputRef.current;
      inp.dx =
        (k.has("ArrowRight") || k.has("d") || k.has("D") ? 1 : 0) -
        (k.has("ArrowLeft") || k.has("a") || k.has("A") ? 1 : 0);
      inp.dy =
        (k.has("ArrowDown") || k.has("s") || k.has("S") ? 1 : 0) -
        (k.has("ArrowUp") || k.has("w") || k.has("W") ? 1 : 0);
      if (inp.dx || inp.dy) inp.target = null;
      step(w, dt, inp);
      inp.bomb = false;
      audioRef.current?.play(w.events);
      const { c, say } = live.current;
      for (const e of w.events) {
        if (e === "siren") say(w.boss && w.boss.stage > 1 ? c.newShield : c.boss, "warn");
        else if (e === "shieldDown") say(c.shieldDown, "good");
        else if (e === "ambush") say(c.ambush, "warn");
      }
      if (w.lastCrate && w.lastCrate !== "ambush") say(c.crate[w.lastCrate], "good");
      drawWorld(ctx, w);
      hudCd -= dt;
      if (hudCd <= 0 || w.events.length) {
        hudCd = 0.1;
        setHud(hudOf(w));
      }
      if (w.phase === "clear") {
        setHud(hudOf(w));
        setScreen("clear");
        return;
      }
      if (w.phase === "over" || w.phase === "win") {
        setHud(hudOf(w));
        // Let the explosion play out for a moment.
        const until = performance.now() + 1100;
        const tail = (t: number) => {
          step(w, (t - last) / 1000, inputRef.current);
          last = t;
          drawWorld(ctx, w);
          if (t < until) raf = requestAnimationFrame(tail);
          else void live.current.endRun(w, w.phase === "win");
        };
        raf = requestAnimationFrame(tail);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onHide = () => {
      if (document.hidden) setScreen("paused");
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [screen]);

  const pressBomb = useCallback(() => {
    if (screenRef.current !== "play" || worldRef.current.player.bombs <= 0) return;
    const now = performance.now();
    // A second press within 2 s fires, so the 3 EMPs aren't wasted by a stray tap.
    if (now - armedAt.current < 2000) {
      armedAt.current = 0;
      setArmed(false);
      inputRef.current.bomb = true;
    } else {
      armedAt.current = now;
      setArmed(true);
      setTimeout(() => {
        if (performance.now() - armedAt.current >= 1990) setArmed(false);
      }, 2000);
    }
  }, []);

  const begin = useCallback((fresh: boolean) => {
    audioRef.current?.unlock();
    if (fresh) {
      worldRef.current = createWorld(0);
      gameRunRef.current = null;
      void startFn({ data: { game: FLAGSHIP_SCORE_ID } }).then((r) => { gameRunRef.current = r.runId; }).catch(() => {});
      setResult(null);
    }
    setHud(hudOf(worldRef.current));
    setScreen("play");
  }, [startFn]);

  const goNext = useCallback(() => {
    audioRef.current?.unlock();
    worldRef.current = nextLevel(worldRef.current);
    setHud(hudOf(worldRef.current));
    setScreen("play");
  }, []);

  // Keyboard.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " || e.key.startsWith("Arrow")) e.preventDefault();
      if (e.key === "Escape") {
        if (screenRef.current === "play") setScreen("paused");
        else if (screenRef.current === "intro") onClose();
        return;
      }
      if (e.key === "p" || e.key === "P") {
        if (screenRef.current === "play") setScreen("paused");
        else if (screenRef.current === "paused") begin(false);
        return;
      }
      if (e.key === " " && !e.repeat) {
        if (screenRef.current === "play") pressBomb();
        return;
      }
      keys.current.add(e.key);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [begin, onClose, pressBomb]);

  // Pointer / touch steering: the ship follows the finger, kept a little above it.
  const steer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screenRef.current !== "play") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * FIELD_W;
    const y = ((e.clientY - r.top) / r.height) * FIELD_H - (e.pointerType === "touch" ? 70 : 0);
    inputRef.current.target = { x, y };
  };

  const rows = board.data?.rows ?? [];
  const fmt = (n: number) => n.toLocaleString(locale);

  const Board = (
    <div className="mt-4 text-start">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-200">
        <Trophy className="h-4 w-4" aria-hidden /> {c.leaderboard}
      </div>
      {board.data && !board.data.ready ? (
        <p className="text-xs text-white/50">{t("שיאים ציבוריים ואתגרי חבר מושהים זמנית עד לאימות משחק. השיא האישי נשמר במכשיר.")}</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-white/50">{c.empty}</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {rows.map((r, i) => (
            <li key={r.user_id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1">
              <span
                className={`w-6 text-center font-bold ${i === 0 ? "text-amber-300" : i < 3 ? "text-cyan-300" : "text-white/50"}`}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{r.display_name}</span>
              <span className="text-xs text-white/50">
                {c.level} {r.level}
              </span>
              <span className="w-20 text-end font-mono tabular-nums text-cyan-200" dir="ltr">
                {fmt(r.score)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#05020c] text-white" dir={dir}>
      {/* Top HUD */}
      <div className="relative z-20 flex items-center gap-2 px-3 pb-1 pt-[max(.5rem,env(safe-area-inset-top))]">
        <div className="flex gap-0.5" aria-label={`${hud.hearts}/${MAX_HEARTS}`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <Heart
              key={i}
              className={`h-6 w-6 ${i < hud.hearts ? "fill-fuchsia-500 text-fuchsia-400 drop-shadow-[0_0_6px_#d946ef]" : "text-white/20"}`}
              aria-hidden
            />
          ))}
        </div>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-xs font-bold tracking-wide text-white/80">
            {c.level} {hud.level}/{LEVEL_COUNT} · {hud.name}
          </div>
          <div
            className="mx-auto mt-1 h-1.5 max-w-[14rem] overflow-hidden rounded-full bg-white/10"
            dir="ltr"
          >
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-[width]"
              style={{ width: `${hud.progress * 100}%` }}
            />
          </div>
        </div>
        <div className="text-end" dir="ltr">
          <div className="font-mono text-lg font-bold tabular-nums text-cyan-200 drop-shadow-[0_0_6px_#22d3ee]">
            {fmt(hud.score)}
          </div>
          {hud.combo > 1 && (
            <div className="text-[10px] font-bold text-amber-300">
              {c.combo} ×{hud.combo}
            </div>
          )}
        </div>
        <button
          onClick={() => setMuted((m) => !m)}
          aria-label={c.sound}
          aria-pressed={!muted}
          className="rounded-full border border-white/15 p-1.5 text-white/80 hover:bg-white/10"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setCrt((v) => !v)}
          aria-label={c.crt}
          aria-pressed={crt}
          className={`rounded-full border p-1.5 hover:bg-white/10 ${crt ? "border-cyan-300/60 text-cyan-200" : "border-white/15 text-white/60"}`}
        >
          <Monitor className="h-4 w-4" />
        </button>
        {screen === "play" && (
          <button
            onClick={() => setScreen("paused")}
            aria-label={c.pause}
            className="rounded-full border border-white/15 p-1.5 text-white/80 hover:bg-white/10"
          >
            <Pause className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={onClose}
          aria-label={c.close}
          className="rounded-full border border-white/15 p-1.5 text-white/80 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Boss bars */}
      {hud.boss && screen === "play" && (
        <div className="relative z-20 mx-auto w-full max-w-sm px-4" dir="ltr">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
              style={{ width: `${hud.boss.shield * 100}%` }}
            />
          </div>
          <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-fuchsia-500"
              style={{ width: `${hud.boss.hull * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Field */}
      <div
        ref={boxRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
      >
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="block touch-none select-none rounded-md"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              steer(e);
            }}
            onPointerMove={steer}
          />
          {crt && (
            <div
              className="crt-overlay pointer-events-none absolute inset-0 rounded-md"
              aria-hidden
            />
          )}
          {banner && (
            <div
              key={banner.id}
              role="status"
              className={`pointer-events-none absolute inset-x-4 top-[18%] animate-in fade-in zoom-in-95 text-center font-display text-xl font-black tracking-wide drop-shadow-[0_0_10px_currentColor] ${banner.tone === "warn" ? "text-rose-400" : banner.tone === "good" ? "text-cyan-300" : "text-white"}`}
            >
              {banner.text}
            </div>
          )}
        </div>

        {/* EMP button */}
        {screen === "play" && (
          <button
            onClick={pressBomb}
            disabled={hud.bombs === 0}
            aria-label={`EMP ${hud.bombs}`}
            className={`absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] end-5 z-20 flex items-center gap-2 rounded-full border-2 px-4 py-3 font-bold backdrop-blur disabled:opacity-35 ${armed ? "animate-pulse border-rose-400 bg-rose-500/30 text-rose-100" : "border-cyan-300/70 bg-[#0e0919]/70 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,.45)]"}`}
          >
            <Zap className="h-5 w-5" aria-hidden />
            <span className="flex items-center gap-0.5" dir="ltr">
              {Array.from({ length: hud.bombs }, (_, i) => (
                <Bomb key={i} className="h-3.5 w-3.5" aria-hidden />
              ))}
            </span>
            {armed && <span className="text-xs">{c.bombArm}</span>}
          </button>
        )}

        {/* Overlays */}
        {screen !== "play" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#05020c]/75 p-5 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-purple-500/40 bg-[#0e0919]/90 p-6 text-center shadow-[0_0_40px_rgba(168,85,247,.35)]">
              {screen === "intro" && (
                <>
                  <h1
                    className="bg-gradient-to-r from-fuchsia-400 via-purple-300 to-cyan-300 bg-clip-text font-display text-3xl font-black text-transparent"
                    dir="ltr"
                  >
                    NEON CYBER STRIKE
                  </h1>
                  {challenge && (
                    <div className="mt-2 flex justify-center">
                      <ChallengeBanner code={challenge} score={null} runId={0} gameRunId={null} />
                    </div>
                  )}
                  <p className="mt-2 text-sm text-white/70">{c.tagline}</p>
                  <p className="mt-2 text-xs text-white/45">{c.enemies}</p>
                  <p className="mt-3 text-xs text-cyan-200/80">
                    {touch ? c.hintTouch : c.hintKeys}
                  </p>
                  {best > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                      🏆 <span dir="auto">{fill(sc.beat, { n: fmt(best) })}</span>
                    </p>
                  )}
                  <button
                    onClick={() => begin(true)}
                    className="time-restore-glow mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-7 py-3 font-bold"
                  >
                    <Play className="h-4 w-4" aria-hidden /> {c.start}
                  </button>
                  {Board}
                </>
              )}
              {screen === "paused" && (
                <>
                  <h2 className="font-display text-2xl font-bold">{c.pause}</h2>
                  <button
                    onClick={() => begin(false)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-2.5 font-bold"
                  >
                    <Play className="h-4 w-4" aria-hidden /> {c.resume}
                  </button>
                </>
              )}
              {screen === "clear" && (
                <>
                  <h2 className="font-display text-2xl font-bold text-cyan-200">{c.clear}</h2>
                  <p className="mt-1 text-sm text-white/60" dir="ltr">
                    {fmt(hud.score)}
                  </p>
                  <p className="mt-3 text-sm text-white/80">
                    {c.level} {hud.level + 1}:{" "}
                    <span dir="ltr">
                      {hud.level < LEVEL_COUNT ? levelPlan(hud.level + 1).name : ""}
                    </span>
                  </p>
                  <button
                    onClick={goNext}
                    className="time-restore-glow mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-2.5 font-bold"
                  >
                    <Play className="h-4 w-4" aria-hidden /> {c.next}
                  </button>
                </>
              )}
              {(screen === "over" || screen === "win") && (
                <>
                  <h2
                    className={`font-display text-3xl font-black ${screen === "win" ? "text-cyan-200" : "text-rose-300"}`}
                  >
                    {screen === "win" ? c.win : c.over}
                  </h2>
                  <p className="mt-2 font-mono text-2xl font-bold text-white" dir="ltr">
                    {fmt(hud.score)}
                  </p>
                  <p className="text-xs text-white/50">
                    {c.level} {hud.level} · {c.best}: <span dir="ltr">{fmt(best)}</span>
                  </p>
                  {result?.newBest && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-3 py-1 text-sm font-black text-white shadow-[0_0_24px_rgba(251,191,36,.55)]">
                      🏆 {sc.newBest}
                    </p>
                  )}
                  {result?.cloud && <p className="mt-1 text-xs text-cyan-200/80">{result.cloud}</p>}
                  {challenge && (
                    <div className="mt-3 flex justify-center">
                      <ChallengeBanner code={challenge} score={run.n ? run.score : null} runId={run.n} gameRunId={run.gameRunId} />
                    </div>
                  )}
                  {run.score > 0 && (
                    <div className="mt-3 flex justify-center">
                      <ChallengeFriendButton game={{ kind: "arcade", id: FLAGSHIP_SCORE_ID }} gameName="Neon Cyber Strike" score={run.score} gameRunId={run.gameRunId} />
                    </div>
                  )}
                  <button
                    onClick={() => begin(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-2.5 font-bold"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden /> {c.again}
                  </button>
                  {Board}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
