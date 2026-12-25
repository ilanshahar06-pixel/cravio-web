import { useEffect, useRef, useState, type RefObject } from "react";
import { Download, Loader2, Share2, Video } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { canRecordTeaser, pickVideoMime, TEASER_COPY, TEASER_SECONDS, teaserFileName } from "@/lib/teaser-recorder";
import { GlassSheet } from "@/components/GlassSheet";

type CropTargetLike = { fromElement: (el: Element) => Promise<unknown> };

/**
 * The 10-second teaser (Pro): records this tab, cropped to the preview where the browser can
 * (Region Capture), with MediaRecorder. Everything stays on the device.
 */
export function TeaserRecorderDialog({ open, onClose, lang, dir, name, target }: {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  dir: "rtl" | "ltr";
  name: string;
  target: RefObject<HTMLElement | null>;
}) {
  const c = TEASER_COPY[lang] ?? TEASER_COPY.en;
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [left, setLeft] = useState(TEASER_SECONDS);
  const [clip, setClip] = useState<{ url: string; file: File } | null>(null);
  const [supported, setSupported] = useState(true);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setSupported(canRecordTeaser({ mediaDevices: navigator.mediaDevices, MediaRecorder: (window as { MediaRecorder?: unknown }).MediaRecorder }));
  }, []);
  // Stop the capture and free the clip when the window closes.
  useEffect(() => {
    if (open) return;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setState("idle");
    setClip((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return null;
    });
  }, [open]);

  async function record() {
    const mime = pickVideoMime((t) => MediaRecorder.isTypeSupported(t));
    if (!mime) return setSupported(false);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
        // Offer this tab first (Chrome); other browsers ignore these.
        preferCurrentTab: true,
        selfBrowserSurface: "include",
      } as DisplayMediaStreamOptions);
    } catch {
      const { toast } = await import("sonner");
      toast(c.denied);
      return;
    }
    streamRef.current = stream;
    const [track] = stream.getVideoTracks();
    // Crop to the preview where Region Capture exists; otherwise the whole tab is recorded.
    const CropTarget = (window as { CropTarget?: CropTargetLike }).CropTarget;
    const cropTo = (track as MediaStreamTrack & { cropTo?: (t: unknown) => Promise<void> }).cropTo;
    if (CropTarget && cropTo && target.current) {
      try {
        await cropTo.call(track, await CropTarget.fromElement(target.current));
      } catch {
        /* whole tab */
      }
    }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const type = mime.split(";")[0]!;
      const blob = new Blob(chunks, { type });
      const file = new File([blob], teaserFileName(name, mime), { type });
      setClip({ url: URL.createObjectURL(blob), file });
      setState("done");
    };
    track?.addEventListener("ended", () => rec.state === "recording" && rec.stop());
    setLeft(TEASER_SECONDS);
    // The window and its dimmed backdrop step aside first, so the clip shows only the creation.
    setState("recording");
    await new Promise((r) => setTimeout(r, 350));
    rec.start(250);
    const started = Date.now();
    const tick = setInterval(() => {
      const s = TEASER_SECONDS - Math.floor((Date.now() - started) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 0 || rec.state !== "recording") {
        clearInterval(tick);
        if (rec.state === "recording") rec.stop();
      }
    }, 200);
  }

  const share = async () => {
    if (!clip) return;
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [clip.file] })) await nav.share({ files: [clip.file], title: name }).catch(() => {});
  };

  return (
    <>
    {open && state === "recording" && (
      <div role="status" className="pointer-events-none fixed inset-x-0 top-2 z-[120] flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-black/80 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> {c.recording.replace("{s}", String(left))}
        </span>
      </div>
    )}
    <GlassSheet open={open && state !== "recording"} onClose={onClose} dir={dir} title={c.title} icon={<Video className="h-5 w-5 text-pink-300" />} closeLabel="close">
      <p className="text-sm text-white/65">{supported ? c.sub : c.unsupported}</p>
      {clip && <video src={clip.url} controls playsInline className="aspect-video w-full rounded-2xl border border-white/10 bg-black" />}
      {supported && state !== "done" && <p className="text-xs text-white/45">{c.hint}</p>}
      {supported && (
        <div className="flex flex-wrap gap-2">
          {state === "done" && clip ? (
            <>
              <a href={clip.url} download={clip.file.name} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold">
                <Download className="h-4 w-4" /> {c.download}
              </a>
              {typeof navigator !== "undefined" && "share" in navigator && (
                <button type="button" onClick={() => void share()} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
                  <Share2 className="h-4 w-4" /> {c.share}
                </button>
              )}
              <button type="button" onClick={() => void record()} className="w-full rounded-full px-4 py-2 text-sm font-semibold text-white/70 hover:text-white">{c.again}</button>
            </>
          ) : (
            <button type="button" disabled={state === "recording"} onClick={() => void record()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2.5 text-sm font-bold shadow-[0_0_18px_rgba(236,72,153,.45)] disabled:opacity-80">
              {state === "recording" ? <><Loader2 className="h-4 w-4 animate-spin" /> {c.recording.replace("{s}", String(left))}</> : <><span className="h-2.5 w-2.5 rounded-full bg-white" /> {c.start}</>}
            </button>
          )}
        </div>
      )}
    </GlassSheet>
    </>
  );
}
