import { useEffect, useRef, useState } from "react";
import { Code2, Crown, Gauge, Play, Repeat2, RotateCcw, User, X, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { ARCADE_COPY, difficultyLabel, type ArcadeGame } from "@/lib/arcade-catalog";
import {
  PLAYER_Y,
  TEASER_SPRITE,
  autopilot,
  newTeaser,
  stepTeaser,
  timeLeft,
  type TeaserSprite,
  type TeaserState,
} from "@/lib/arcade/teaser";

const hsl = (h: number, l = 60, a = 1) => `hsla(${h % 360}, 95%, ${l}%, ${a})`;

function drawSprite(g: CanvasRenderingContext2D, kind: TeaserSprite, x: number, y: number, s: number, hue: number, t: number) {
  g.save();
  g.translate(x, y);
  g.shadowColor = hsl(hue, 65);
  g.shadowBlur = s * 0.9;
  g.fillStyle = hsl(hue, 70);
  g.strokeStyle = "rgba(255,255,255,.9)";
  g.lineWidth = Math.max(1.5, s * 0.08);
  g.beginPath();
  switch (kind) {
    case "ship":
    case "blade":
      g.moveTo(0, -s);
      g.lineTo(s * 0.8, s * 0.7);
      g.lineTo(0, s * 0.35);
      g.lineTo(-s * 0.8, s * 0.7);
      g.closePath();
      g.fill();
      g.stroke();
      // Engine flame.
      g.fillStyle = hsl(hue + 160, 60, 0.6 + Math.sin(t * 30) * 0.3);
      g.beginPath();
      g.moveTo(-s * 0.22, s * 0.5);
      g.lineTo(0, s * (1 + Math.abs(Math.sin(t * 20)) * 0.5));
      g.lineTo(s * 0.22, s * 0.5);
      g.fill();
      if (kind === "blade") {
        g.strokeStyle = hsl(hue + 180, 70);
        g.beginPath();
        g.arc(0, 0, s * 1.3, -Math.PI * 0.9 + Math.sin(t * 6), -Math.PI * 0.3 + Math.sin(t * 6));
        g.stroke();
      }
      break;
    case "car":
      g.roundRect(-s * 0.55, -s * 0.9, s * 1.1, s * 1.8, s * 0.3);
      g.fill();
      g.stroke();
      g.fillStyle = "rgba(10,6,20,.8)";
      g.fillRect(-s * 0.38, -s * 0.45, s * 0.76, s * 0.45);
      break;
    case "paddle":
      g.roundRect(-s * 1.2, -s * 0.22, s * 2.4, s * 0.44, s * 0.22);
      g.fill();
      g.stroke();
      break;
    case "block":
      g.rotate(Math.sin(t * 2) * 0.15);
      g.roundRect(-s * 0.6, -s * 0.6, s * 1.2, s * 1.2, s * 0.18);
      g.fill();
      g.stroke();
      break;
    case "runner":
      g.translate(0, -Math.abs(Math.sin(t * 8)) * s * 0.5);
      g.rotate(t * 4);
      g.fillRect(-s * 0.5, -s * 0.5, s, s);
      g.strokeRect(-s * 0.5, -s * 0.5, s, s);
      break;
    case "tower":
      g.fillRect(-s * 0.7, -s * 0.3, s * 1.4, s * 0.9);
      g.strokeRect(-s * 0.7, -s * 0.3, s * 1.4, s * 0.9);
      g.fillRect(-s * 0.12, -s * 1.1, s * 0.24, s * 0.9);
      break;
    case "note":
      g.arc(-s * 0.2, s * 0.35, s * 0.42, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillRect(s * 0.12, -s * 0.95, s * 0.14, s * 1.3);
      break;
  }
  g.restore();
}

/** One frame: synthwave sky, sun, moving grid, the category's flavour, the items and the player. */
function draw(g: CanvasRenderingContext2D, w: number, h: number, st: TeaserState, game: ArcadeGame, time: number) {
  const hue = game.hue;
  const horizon = h * 0.46;
  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#07040f");
  sky.addColorStop(1, hsl(hue, 18, 1));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  // Stars.
  g.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 40; i++) {
    const sx = (((i * 7919) % 1000) / 1000) * w;
    const fall = time * (game.category === "space" ? 40 : 3);
    const sy = ((((i * 104729) % 1000) / 1000) * horizon + fall) % horizon;
    g.fillRect(sx, sy, 1.5, 1.5);
  }

  // Sun with stripes.
  const r = Math.min(w, h) * 0.16;
  const sun = g.createLinearGradient(0, horizon - r, 0, horizon);
  sun.addColorStop(0, hsl(hue + 40, 65));
  sun.addColorStop(1, hsl(hue - 20, 55));
  g.save();
  g.beginPath();
  g.arc(w / 2, horizon, r, Math.PI, 0);
  g.clip();
  g.fillStyle = sun;
  g.shadowColor = hsl(hue, 60);
  g.shadowBlur = 40;
  g.fillRect(w / 2 - r, horizon - r, r * 2, r);
  g.fillStyle = "#07040f";
  for (let i = 0; i < 5; i++) g.fillRect(w / 2 - r, horizon - r * 0.45 + i * r * 0.1, r * 2, r * 0.03 + i * 0.6);
  g.restore();

  // Rhythm games get an equalizer on the horizon.
  if (game.category === "rhythm") {
    for (let i = 0; i < 24; i++) {
      const bh = (0.3 + 0.7 * Math.abs(Math.sin(time * 4 + i * 0.7))) * h * 0.12;
      g.fillStyle = hsl(hue + i * 6, 60, 0.55);
      g.fillRect((i / 24) * w + 2, horizon - bh, w / 24 - 4, bh);
    }
  }

  // Ground and perspective grid.
  g.fillStyle = "#0a0614";
  g.fillRect(0, horizon, w, h - horizon);
  g.strokeStyle = hsl(hue, 60, 0.55);
  g.lineWidth = 1;
  g.shadowColor = hsl(hue, 60);
  g.shadowBlur = 6;
  for (let i = -12; i <= 12; i++) {
    g.beginPath();
    g.moveTo(w / 2 + i * w * 0.02, horizon);
    g.lineTo(w / 2 + i * w * 0.16, h);
    g.stroke();
  }
  const scroll = (time * (game.category === "racing" ? 1.6 : 0.6)) % 1;
  for (let i = 0; i < 12; i++) {
    const p = (i + scroll) / 12;
    const y = horizon + (h - horizon) * p * p;
    g.globalAlpha = p;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.shadowBlur = 0;
  if (game.category === "racing") {
    g.fillStyle = "rgba(255,255,255,.5)";
    for (let i = 0; i < 6; i++) {
      const p = ((i + scroll * 2) % 6) / 6;
      const y = horizon + (h - horizon) * p * p;
      g.fillRect(w / 2 - 1.5 - p * 3, y, 3 + p * 6, 6 + p * 18);
    }
  }

  // Lights to catch and red to dodge.
  const s = Math.max(8, Math.min(w, h) * 0.035);
  for (const it of st.items) {
    const x = it.x * w;
    const y = it.y * h;
    g.save();
    if (it.kind === "orb") {
      g.shadowColor = hsl(hue + 150, 65);
      g.shadowBlur = 16;
      g.fillStyle = hsl(hue + 150, 70);
      g.beginPath();
      g.arc(x, y, s * 0.45, 0, Math.PI * 2);
      g.fill();
    } else {
      g.shadowColor = "#ff2a55";
      g.shadowBlur = 16;
      g.fillStyle = "#ff2a55";
      g.translate(x, y);
      g.rotate(time * 3);
      g.fillRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
    }
    g.restore();
  }

  drawSprite(g, TEASER_SPRITE[game.category], st.x * w, PLAYER_Y * h, s * 1.1, hue, time);

  if (st.flash && st.t - st.flash.at < 0.18) {
    g.fillStyle = st.flash.kind === "orb" ? "rgba(120,255,240,.10)" : "rgba(255,40,80,.18)";
    g.fillRect(0, 0, w, h);
  }
}

/** The looping canvas: runs by itself (trailer) or under the player's control (teaser). */
function TrailerCanvas({
  game,
  playing,
  run,
  onEnd,
  onTick,
}: {
  game: ArcadeGame;
  playing: boolean;
  run: number;
  onEnd: (s: TeaserState) => void;
  onTick: (s: TeaserState) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const tickRef = useRef(onTick);
  tickRef.current = onTick;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let st = newTeaser(game.difficulty, game.hue * 31 + run);
    let dir: -1 | 0 | 1 = 0;
    let target: number | undefined;
    const keys = new Set<string>();
    const onKey = (e: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(e.key)) return;
      e.preventDefault();
      if (e.type === "keydown") keys.add(e.key.toLowerCase());
      else keys.delete(e.key.toLowerCase());
      const l = keys.has("arrowleft") || keys.has("a");
      const r = keys.has("arrowright") || keys.has("d");
      dir = l === r ? 0 : l ? -1 : 1;
      target = undefined;
    };
    const onPointer = (e: PointerEvent) => {
      if (e.type === "pointermove" && e.pointerType === "mouse" && e.buttons === 0 && !playing) return;
      const box = canvas.getBoundingClientRect();
      target = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
      dir = 0;
    };
    if (playing) {
      window.addEventListener("keydown", onKey);
      window.addEventListener("keyup", onKey);
      canvas.addEventListener("pointerdown", onPointer);
      canvas.addEventListener("pointermove", onPointer);
    }
    let raf = 0;
    let last = performance.now();
    let lastTick = 0;
    const frame = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      stepTeaser(st, dt, playing ? (dir ? { dir } : { to: target }) : { to: autopilot(st) });
      if (st.over) {
        if (playing) {
          draw(g, w, h, st, game, now / 1000);
          endRef.current(st);
          return;
        }
        st = newTeaser(game.difficulty, st.seed);
      }
      draw(g, w, h, st, game, now / 1000);
      if (playing && now - lastTick > 120) {
        lastTick = now;
        tickRef.current({ ...st });
      }
      if (!reduce || playing) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
    };
  }, [game, playing, run]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-hidden />;
}

/** The trailer sheet of an arcade game: a looping preview, teaser stats, a playable teaser and remix. */
export function GameTrailer({
  game,
  onClose,
  onRemix,
  onCreator,
}: {
  game: ArcadeGame | null;
  onClose: () => void;
  onRemix: (g: ArcadeGame) => void;
  onCreator: (g: ArcadeGame) => void;
}) {
  const { lang, locale, dir } = useI18n();
  const c = ARCADE_COPY[lang] ?? ARCADE_COPY.en;
  const [mode, setMode] = useState<"trailer" | "play" | "over">("trailer");
  const [run, setRun] = useState(0);
  const [hud, setHud] = useState<TeaserState | null>(null);
  useEffect(() => {
    setMode("trailer");
    setHud(null);
  }, [game?.id]);
  if (!game) return null;
  const start = () => {
    setHud(null);
    setRun((n) => n + 1);
    setMode("play");
  };
  const stats: [typeof Zap, string, React.ReactNode][] = [
    [Zap, c.maxCombo!, <bdi key="m" dir="ltr">x{game.maxCombo}</bdi>],
    [
      Gauge,
      c.difficulty!,
      <span key="d" className="flex items-center gap-1.5">
        <span className="flex gap-0.5" aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`h-2.5 w-1.5 rounded-sm ${n <= game.difficulty ? "bg-gradient-to-t from-purple-500 to-cyan-300 shadow-[0_0_6px_rgba(34,211,238,.7)]" : "bg-white/15"}`} />
          ))}
        </span>
        {difficultyLabel(game, lang)}
      </span>,
    ],
    [Code2, c.estLines!, <bdi key="l" dir="ltr">~{game.lines.toLocaleString(locale)}</bdi>],
    [
      game.flagship ? Crown : User,
      c.creatorBadge!,
      <button key="c" type="button" onClick={() => onCreator(game)} className="max-w-full truncate text-cyan-200 underline-offset-2 hover:underline">
        {game.creator}
      </button>,
    ],
  ];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        dir={dir}
        className="max-h-[94dvh] w-[min(96vw,44rem)] max-w-none gap-0 overflow-y-auto border-white/10 bg-[#0c0816]/95 p-0 shadow-[0_30px_80px_rgba(0,0,0,.6),0_0_50px_rgba(124,58,237,.25)] backdrop-blur-2xl [&>button]:hidden"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-t-lg bg-black">
          <TrailerCanvas
            game={game}
            playing={mode === "play"}
            run={run}
            onTick={setHud}
            onEnd={(s) => {
              setHud({ ...s });
              setMode("over");
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center gap-2 p-3 pe-14">
            <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-cyan-200 backdrop-blur">
              {mode === "trailer" ? `▶ ${c.trailer}` : `${c.score} ${hud?.score ?? 0}`}
            </span>
            {mode !== "trailer" && (
              <span className="flex gap-2 text-[11px] font-bold text-white">
                <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 backdrop-blur">
                  {c.combo} x{hud?.combo ?? 0}
                </span>
                <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 backdrop-blur">
                  {c.time} {hud ? timeLeft(hud) : 30}
                </span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="absolute end-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/50 text-white/80 backdrop-blur hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
          {mode === "play" && !hud && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs font-semibold text-white/80 drop-shadow">{c.teaserHint}</p>
          )}
          {mode === "over" && hud && (
            <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-sm">
              <div className="text-center">
                <div className="font-display text-2xl font-bold text-white">{c.teaserOver}</div>
                <div className="mt-1 text-sm text-white/75">
                  {c.score} {hud.score} · {c.maxCombo} x{hud.maxCombo}
                </div>
                <button
                  type="button"
                  onClick={start}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <RotateCcw className="h-4 w-4" /> {c.playAgain}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <div>
            <DialogTitle className="font-display text-2xl font-bold text-white">{game.name}</DialogTitle>
            <DialogDescription className="text-sm text-purple-200/80">
              {c[game.category]} · {c[`genre_${game.category}`]}
            </DialogDescription>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map(([Icon, label, value]) => (
              <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                <dt className="flex items-center gap-1.5 text-[11px] text-white/50">
                  <Icon className="h-3.5 w-3.5 text-cyan-300" aria-hidden /> {label}
                </dt>
                <dd className="mt-1 truncate text-sm font-bold text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={start}
              disabled={mode === "play"}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 text-sm font-bold text-white shadow-[0_0_22px_rgba(124,58,237,.45)] transition hover:shadow-[0_0_30px_rgba(34,211,238,.5)] disabled:opacity-60"
            >
              <Play className="h-4 w-4" /> {c.playTeaser}
            </button>
            <button
              type="button"
              onClick={() => onRemix(game)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white transition hover:border-purple-400/50 hover:bg-white/10"
            >
              <Repeat2 className="h-4 w-4" /> {c.remixStudio}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
