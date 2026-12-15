import { useRef, useState, type RefObject } from "react";
import {
  Pause,
  Play,
  Scissors,
  ArrowLeftToLine,
  ArrowRightToLine,
  Film,
  AudioLines,
} from "lucide-react";
import { readVideoState, timecode } from "@/lib/studios";
import { usePreviewState, sendPreviewCommand } from "./bridge";
import { fill, type StudioCopy } from "./studio-copy";

const SCENE_COLORS = [
  "bg-fuchsia-500/70",
  "bg-violet-500/70",
  "bg-cyan-500/70",
  "bg-amber-500/70",
  "bg-emerald-500/70",
  "bg-rose-500/70",
];

/** A video editor strip under the preview: timecode, playhead, scenes, audio, and edit shortcuts. */
export function VideoTimeline({
  iframeRef,
  resetOn,
  copy,
  onSeed,
}: {
  iframeRef: RefObject<HTMLIFrameElement | null>;
  resetOn: unknown;
  copy: StudioCopy;
  onSeed: (text: string) => void;
}) {
  const state = usePreviewState(iframeRef, "__cravioVideo", readVideoState, resetOn);
  const trackRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);

  const duration = state?.duration ?? 0;
  const t = drag ?? state?.t ?? 0;
  const pct = duration > 0 ? (t / duration) * 100 : 0;
  const scenes = state?.scenes.length
    ? state.scenes
    : duration > 0
      ? [{ name: fill(copy.scene, { n: 1 }), start: 0, end: duration }]
      : [];
  const sceneIndex = Math.max(
    0,
    scenes.findIndex((s) => t >= s.start && t < s.end),
  );
  const scene = scenes[sceneIndex];
  const sceneName = scene ? scene.name || fill(copy.scene, { n: sceneIndex + 1 }) : "";
  const ready = !!state;

  function timeAt(clientX: number): number {
    const el = trackRef.current;
    if (!el || duration <= 0) return 0;
    const r = el.getBoundingClientRect();
    return Math.min(duration, Math.max(0, ((clientX - r.left) / r.width) * duration));
  }
  function seek(at: number) {
    sendPreviewCommand(iframeRef, { type: "seek", t: at });
  }
  const edit = (template: string) =>
    onSeed(`${fill(template, { scene: sceneName, time: timecode(t) })}. `);

  const btn =
    "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40";

  return (
    <section
      aria-label={copy.timeline}
      className="rounded-2xl border border-white/10 bg-[#0e0919]/80 p-3 text-white shadow-[0_0_24px_rgba(168,85,247,0.15)]"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!ready}
          onClick={() => sendPreviewCommand(iframeRef, { type: state?.playing ? "pause" : "play" })}
          aria-label={state?.playing ? copy.pause : copy.play}
          className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 shadow-[0_0_16px_rgba(217,70,239,0.5)] transition hover:scale-105 disabled:opacity-40"
        >
          {state?.playing ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 translate-x-px" />
          )}
        </button>
        <span
          className="rounded-md bg-black/40 px-2 py-1 font-mono text-sm tabular-nums text-purple-100"
          dir="ltr"
        >
          {timecode(t)} / {timecode(duration)}
        </span>
        <div className="ms-auto flex flex-wrap gap-1.5">
          <button
            type="button"
            className={btn}
            disabled={!ready}
            onClick={() => edit(copy.splitPrompt)}
          >
            <Scissors className="h-3.5 w-3.5" /> {copy.split}
          </button>
          <button
            type="button"
            className={btn}
            disabled={!ready}
            onClick={() => edit(copy.trimStartPrompt)}
          >
            <ArrowLeftToLine className="h-3.5 w-3.5" /> {copy.trimStart}
          </button>
          <button
            type="button"
            className={btn}
            disabled={!ready}
            onClick={() => edit(copy.trimEndPrompt)}
          >
            <ArrowRightToLine className="h-3.5 w-3.5" /> {copy.trimEnd}
          </button>
        </div>
      </div>

      {ready ? (
        // Time runs left to right in every language, like any video editor.
        <div dir="ltr" className="grid grid-cols-[1.75rem_1fr] gap-x-2 gap-y-1.5">
          <Film className="h-4 w-4 self-center text-white/50" aria-label={copy.scenes} />
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label={copy.timeline}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration * 10) / 10}
            aria-valuenow={Math.round(t * 10) / 10}
            aria-valuetext={timecode(t)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 1 : 0.1 * Math.max(1, duration / 10);
              if (e.key === "ArrowRight") seek(Math.min(duration, t + step));
              else if (e.key === "ArrowLeft") seek(Math.max(0, t - step));
              else if (e.key === " ")
                sendPreviewCommand(iframeRef, { type: state?.playing ? "pause" : "play" });
              else return;
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const at = timeAt(e.clientX);
              setDrag(at);
              seek(at);
            }}
            onPointerMove={(e) => {
              if (drag === null) return;
              const at = timeAt(e.clientX);
              setDrag(at);
              seek(at);
            }}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            className="relative row-span-2 h-[4.25rem] cursor-pointer touch-none select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <div className="absolute inset-x-0 top-0 flex h-8 gap-px overflow-hidden rounded-md bg-white/5">
              {scenes.map((s, i) => (
                <div
                  key={`${s.start}-${i}`}
                  className={`absolute top-0 h-full rounded-[5px] border border-white/20 px-1.5 text-[11px] font-semibold leading-8 text-white ${SCENE_COLORS[i % SCENE_COLORS.length]} ${i === sceneIndex ? "ring-2 ring-white/80" : ""}`}
                  style={{
                    left: `${(s.start / duration) * 100}%`,
                    width: `${((s.end - s.start) / duration) * 100}%`,
                  }}
                  title={s.name}
                >
                  <span className="block truncate" dir="auto">
                    {s.name || fill(copy.scene, { n: i + 1 })}
                  </span>
                </div>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex h-7 items-center overflow-hidden rounded-md bg-white/5 px-1">
              {state.hasAudio ? (
                <div className="flex h-full w-full items-center gap-[2px]" aria-hidden>
                  {Array.from({ length: 64 }, (_, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-full bg-cyan-400/60"
                      style={{
                        height: `${25 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 70}%`,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-white/35">{copy.noAudio}</span>
              )}
            </div>
            <div
              className="pointer-events-none absolute -top-1 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
              style={{ left: `${pct}%` }}
            >
              <span className="absolute -left-[5px] -top-1 h-3 w-3 rotate-45 rounded-[2px] bg-white" />
            </div>
          </div>
          <AudioLines className="h-4 w-4 self-center text-white/50" aria-label={copy.audio} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-white/15 bg-white/[0.03] p-3 text-xs leading-relaxed text-white/55">
          {copy.videoWaiting}
        </p>
      )}
    </section>
  );
}
