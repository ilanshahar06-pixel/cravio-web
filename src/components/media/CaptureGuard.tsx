import { useEffect, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { CAPTURE_COPY, isScreenshotKey, SHOT_COVER_MS } from "@/lib/media/capture";
import { openCreditPlans } from "@/lib/credit-plans-store";
import type { Lang } from "@/lib/i18n";

type Gdm = (opts?: DisplayMediaStreamOptions) => Promise<MediaStream>;

/**
 * Free plan only: a light watermark over the media preview, and a blur with a banner while the
 * page itself shares the screen, right after a screenshot key, or while the window is hidden or
 * another app has focus. Recorders outside the browser cannot be detected by a web page.
 */
export function CaptureGuard({ active, lang }: { active: boolean; lang: Lang }) {
  const c = CAPTURE_COPY[lang] ?? CAPTURE_COPY.en;
  const [sharing, setSharing] = useState(false);
  const [shot, setShot] = useState(false);
  const [away, setAway] = useState(false);
  const shotTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!active) return;
    // Screen sharing started from this page.
    const md = navigator.mediaDevices as (MediaDevices & { getDisplayMedia?: Gdm }) | undefined;
    const original = md?.getDisplayMedia;
    let live = 0;
    if (md && original) {
      md.getDisplayMedia = async function (opts?: DisplayMediaStreamOptions) {
        const stream = await original.call(md, opts);
        live++;
        setSharing(true);
        let ended = false;
        const end = () => {
          if (ended) return;
          ended = true;
          live = Math.max(0, live - 1);
          if (!live) setSharing(false);
        };
        stream.getTracks().forEach((t) => t.addEventListener("ended", end));
        return stream;
      };
    }
    const flashShot = () => {
      setShot(true);
      clearTimeout(shotTimer.current);
      shotTimer.current = setTimeout(() => setShot(false), SHOT_COVER_MS);
    };
    const onKey = (e: KeyboardEvent) => {
      if (isScreenshotKey(e)) flashShot();
    };
    const onVisibility = () => setAway(document.visibilityState === "hidden");
    // Focus moving into the preview iframe also blurs the window; only another app counts.
    const onBlur = () =>
      setTimeout(() => {
        if (!document.hasFocus() && document.activeElement?.tagName !== "IFRAME") setAway(true);
      }, 0);
    const onFocus = () => setAway(false);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      if (md && original) md.getDisplayMedia = original;
      clearTimeout(shotTimer.current);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      setSharing(false);
      setShot(false);
      setAway(false);
    };
  }, [active]);

  if (!active) return null;
  const covered = sharing || shot || away;
  return (
    <>
      <div
        aria-hidden
        className="capture-watermark pointer-events-none absolute inset-0 z-10 grid place-items-end overflow-hidden rounded-2xl p-3"
      >
        <span className="select-none text-[10px] font-semibold tracking-widest text-white/25">
          {c.watermark}
        </span>
      </div>
      {covered && (
        <div
          role="alert"
          className="absolute inset-0 z-40 grid place-items-center rounded-2xl bg-[#0b0814]/60 p-4 backdrop-blur-2xl"
        >
          <div className="max-w-sm space-y-3 rounded-2xl border border-purple-400/40 bg-[#120b24]/90 p-4 text-center shadow-[0_0_30px_rgba(168,85,247,.45)]">
            <ShieldAlert className="mx-auto h-8 w-8 text-purple-700 dark:text-purple-300" />
            <p dir="auto" className="text-sm font-semibold leading-relaxed text-white">
              {c.banner}
            </p>
            <button
              type="button"
              dir="auto"
              onClick={() => openCreditPlans({ mode: "plans" })}
              className="rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-1.5 text-sm font-bold text-white"
            >
              👑 {c.upgrade}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
