import { useEffect, useMemo, useState } from "react";
import { History, RotateCcw, Star, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { tmCopy } from "@/lib/time-machine/copy";
import { buildTimeline, relativeTime, tickPercent } from "@/lib/time-machine/timeline";

/**
 * Version Time Machine: a slider over every saved checkpoint with a live, read-only peek of the
 * one picked, and a glowing button to go back to it. Going back never deletes anything.
 */
export function TimeMachine({
  open,
  onClose,
  versions,
  currentCode,
  onRestore,
}: {
  open: boolean;
  onClose: () => void;
  versions: unknown;
  currentCode: string | null | undefined;
  onRestore: (versionId: string) => Promise<boolean>;
}) {
  const { lang, locale, dir } = useI18n();
  const c = tmCopy(lang);
  const [now, setNow] = useState(() => Date.now());
  const [restoring, setRestoring] = useState(false);
  const points = useMemo(
    () => buildTimeline(versions, currentCode, now),
    [versions, currentCode, now],
  );
  const [index, setIndex] = useState(points.length - 1);
  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
  }, [open]);
  useEffect(() => {
    setIndex(points.length - 1);
  }, [open, points.length]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;

  const safe = Math.min(Math.max(index, 0), points.length - 1);
  const point = points[safe];
  const past = !!point && !point.now;
  const when = (at: number) => relativeTime(at, now, locale, c.justNow);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-label={c.title}
        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-500/40 bg-[#0e0919]/95 shadow-[0_0_40px_rgba(124,58,237,.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <h3 className="flex items-center gap-2 font-display text-lg text-white">
            <History className="h-5 w-5 text-cyan-300" aria-hidden /> {c.title}
          </h3>
          <button
            onClick={onClose}
            aria-label={c.close}
            className="rounded-full border border-white/15 p-1.5 text-white/70 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {points.length < 2 || !point ? (
          <p className="flex flex-1 items-center justify-center p-8 text-center text-white/60">
            {c.empty}
          </p>
        ) : (
          <>
            <div className="relative flex-1 bg-white">
              <iframe
                key={point.id}
                title={`${c.checkpoint} ${safe + 1}`}
                srcDoc={point.code}
                sandbox="allow-scripts"
                className="absolute inset-0 h-full w-full border-0"
              />
              {past && (
                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center p-2">
                  <span className="rounded-full border border-cyan-300/50 bg-[#0e0919]/85 px-3 py-1 text-xs font-semibold text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,.35)]">
                    👁 {c.peek}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-white/10 px-4 py-3">
              <p className="text-xs text-white/50">{c.hint}</p>
              <div className="relative px-1 pt-3" dir="ltr">
                <div className="pointer-events-none absolute inset-x-1 top-[22px] h-1 rounded-full bg-gradient-to-r from-purple-600/60 via-fuchsia-500/60 to-cyan-400/70" />
                {points.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    title={p.now ? c.now : `${when(p.at)}${p.prompt ? ` · ${p.prompt}` : ""}`}
                    aria-label={p.now ? c.now : `${c.checkpoint} ${i + 1}, ${when(p.at)}`}
                    className={`absolute top-[17px] h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 transition ${
                      i === safe
                        ? "scale-125 border-white bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,.9)]"
                        : p.favorite
                          ? "border-amber-300 bg-amber-400"
                          : p.now
                            ? "border-cyan-200 bg-[#0e0919]"
                            : "border-purple-300 bg-purple-600"
                    }`}
                    style={{ left: `calc(${tickPercent(i, points.length)}% )` }}
                  />
                ))}
                <input
                  type="range"
                  min={0}
                  max={points.length - 1}
                  step={1}
                  value={safe}
                  onChange={(e) => setIndex(Number(e.target.value))}
                  aria-label={c.title}
                  aria-valuetext={point.now ? c.now : when(point.at)}
                  className="relative z-10 h-6 w-full cursor-pointer opacity-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {point.now ? c.now : `${c.checkpoint} ${safe + 1}/${points.length - 1}`}
                    {point.favorite && (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                        <Star className="h-3 w-3 fill-current" /> {c.favorite}
                      </span>
                    )}
                    <span className="text-xs font-normal text-white/50">
                      · {point.now ? c.justNow : when(point.at)}
                    </span>
                  </div>
                  {point.prompt && (
                    <div className="truncate text-xs text-white/60">{point.prompt}</div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!past || restoring}
                  onClick={async () => {
                    setRestoring(true);
                    try {
                      if (await onRestore(point.id)) onClose();
                    } finally {
                      setRestoring(false);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    past
                      ? "time-restore-glow bg-gradient-to-r from-purple-600 to-cyan-500"
                      : "bg-white/10"
                  }`}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  {restoring ? c.restoring : c.restore}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
