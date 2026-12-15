import { useEffect, useRef, useState, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Plus, Presentation, RotateCcw, Timer } from "lucide-react";
import { readSlidesState } from "@/lib/studios";
import { usePreviewState, sendPreviewCommand } from "./bridge";
import { fill, type StudioCopy } from "./studio-copy";

const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** A slide deck strip under the preview: filmstrip, prev/next, present mode, timer and speaker notes. */
export function SlidesFilmstrip({
  iframeRef,
  resetOn,
  copy,
  dir,
  onSeed,
}: {
  iframeRef: RefObject<HTMLIFrameElement | null>;
  resetOn: unknown;
  copy: StudioCopy;
  dir: "rtl" | "ltr";
  onSeed: (text: string) => void;
}) {
  const state = usePreviewState(iframeRef, "__cravioSlides", readSlidesState, resetOn);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  // Keep the current slide in view in the strip.
  useEffect(() => {
    if (!state) return;
    stripRef.current
      ?.querySelector<HTMLElement>(`[data-slide="${state.index}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [state?.index, state]);

  const go = (index: number) => {
    if (!state) return;
    sendPreviewCommand(iframeRef, {
      type: "go",
      index: Math.min(state.count - 1, Math.max(0, index)),
    });
  };
  function present() {
    const el = iframeRef.current;
    if (!el) return;
    setRunning(true);
    void el.requestFullscreen?.().catch(() => {});
    el.focus();
  }

  const Back = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Forward = dir === "rtl" ? ChevronLeft : ChevronRight;
  const btn =
    "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40";

  return (
    <section
      aria-label={copy.slides}
      className="rounded-2xl border border-white/10 bg-[#0e0919]/80 p-3 text-white shadow-[0_0_24px_rgba(168,85,247,0.15)]"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={btn}
          disabled={!state || state.index === 0}
          onClick={() => state && go(state.index - 1)}
          aria-label={copy.prev}
        >
          <Back className="h-4 w-4" />
        </button>
        <span className="min-w-[6.5rem] text-center text-xs font-semibold text-white/70">
          {state ? fill(copy.slideOf, { i: state.index + 1, n: state.count }) : copy.slides}
        </span>
        <button
          type="button"
          className={btn}
          disabled={!state || state.index >= state.count - 1}
          onClick={() => state && go(state.index + 1)}
          aria-label={copy.next}
        >
          <Forward className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={present}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1.5 text-xs font-bold text-white shadow-[0_0_14px_rgba(217,70,239,0.45)] transition hover:opacity-95"
        >
          <Presentation className="h-3.5 w-3.5" /> {copy.present}
        </button>
        <div className="ms-auto flex items-center gap-1.5">
          <button
            type="button"
            className={btn}
            onClick={() => setRunning((r) => !r)}
            aria-pressed={running}
            aria-label={copy.timer}
          >
            <Timer className={`h-3.5 w-3.5 ${running ? "text-fuchsia-300" : ""}`} />
            <span className="font-mono tabular-nums" dir="ltr">
              {clock(seconds)}
            </span>
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => {
              setSeconds(0);
              setRunning(false);
            }}
            aria-label={copy.reset}
            title={copy.reset}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {state ? (
        <>
          <div ref={stripRef} className="flex gap-2 overflow-x-auto pb-2">
            {Array.from({ length: state.count }, (_, i) => (
              <button
                key={i}
                type="button"
                data-slide={i}
                aria-current={i === state.index ? "true" : undefined}
                onClick={() => go(i)}
                className={`flex aspect-video w-32 shrink-0 flex-col justify-between rounded-lg border p-2 text-start transition ${i === state.index ? "border-purple-400 bg-purple-500/20 shadow-[0_0_16px_rgba(168,85,247,0.45)]" : "border-white/10 bg-white/[0.04] hover:border-white/25"}`}
              >
                <span className="text-[10px] font-bold text-white/50">{i + 1}</span>
                <span
                  className="line-clamp-2 text-[11px] font-semibold leading-tight text-white/90"
                  dir="auto"
                >
                  {state.titles[i] || "—"}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSeed(fill(copy.addSlidePrompt, { n: state.index + 1 }))}
              className="flex aspect-video w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 text-[11px] text-white/60 transition hover:border-purple-400/60 hover:text-white"
            >
              <Plus className="h-4 w-4" /> {copy.addSlide}
            </button>
          </div>
          <div className="mt-1 rounded-lg bg-black/30 p-2.5">
            <div className="mb-1 text-[11px] font-bold text-white/50">{copy.notes}</div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/85" dir="auto">
              {state.notes[state.index] || copy.noNotes}
            </p>
          </div>
        </>
      ) : (
        <p className="rounded-lg border border-dashed border-white/15 bg-white/[0.03] p-3 text-xs leading-relaxed text-white/55">
          {copy.slidesWaiting}
        </p>
      )}
    </section>
  );
}
