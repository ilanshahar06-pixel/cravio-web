import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, ImageUp, RefreshCw, RotateCcw, ScanLine, Sparkles, X, Zap } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { GLASS_ICON_LABEL_CHIP } from "@/components/builder/glass-chip";
import { shrinkImage } from "@/components/tools/SketchScanButton";
import { SCAN_FILE, classifyPixels, scanCopy, type ScanKind } from "@/lib/scan/scan";
import { playSystemSound } from "@/lib/sound";

export type ScanResult = { attachment: { name: string; mime: string; dataUrl: string }; prompt: string; kind: ScanKind };

/** Reads a small copy of the picture to tell a paper sketch from a screenshot. */
async function detectKind(dataUrl: string): Promise<ScanKind> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = dataUrl;
  });
  const c = document.createElement("canvas");
  const s = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = Math.max(1, Math.round(img.naturalWidth * s));
  c.height = Math.max(1, Math.round(img.naturalHeight * s));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return classifyPixels(ctx.getImageData(0, 0, c.width, c.height).data, 2).kind;
}

/** The "Scan a sketch" chip; opens the scanner. */
export function ScanChip({ onScan }: { onScan: (r: ScanResult) => void }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const sc = scanCopy(lang);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title={sc.sketchHint} aria-label={sc.button}
        className={`${GLASS_ICON_LABEL_CHIP} !border-fuchsia-400/40 shadow-[0_0_14px_-4px_rgba(217,70,239,.8)]`}>
        <ScanLine className="h-4 w-4 text-fuchsia-500 dark:text-fuchsia-200" />
        <span>{sc.button}</span>
      </button>
      {open && <PaperScanSheet onClose={() => setOpen(false)} onScan={(r) => { setOpen(false); onScan(r); }} />}
    </>
  );
}

/**
 * Paper to App & Screenshot to App: the live camera (or a picture, pasted or uploaded), a laser scan
 * of the picture with what it finds, then "Build the app" hands it to the prompt bar.
 */
export function PaperScanSheet({ onClose, onScan, initial = "sketch" }: { onClose: () => void; onScan: (r: ScanResult) => void; initial?: ScanKind }) {
  const { lang, dir } = useI18n();
  const sc = scanCopy(lang);
  const [tab, setTab] = useState<ScanKind>(initial);
  const [image, setImage] = useState<string | null>(null);
  const [kind, setKind] = useState<ScanKind | null>(null);
  const [step, setStep] = useState(0);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [camError, setCamError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // The live camera, for paper sketches, until a picture is taken.
  useEffect(() => {
    if (tab !== "sketch" || image) return stopCamera();
    let cancelled = false;
    setCamError(false);
    if (!navigator.mediaDevices?.getUserMedia) { setCamError(true); return; }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        streamRef.current = s;
        if (videoRef.current) { videoRef.current.srcObject = s; void videoRef.current.play().catch(() => {}); }
      })
      .catch(() => !cancelled && setCamError(true));
    return () => { cancelled = true; stopCamera(); };
  }, [tab, image, facing, stopCamera]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    // A screenshot can be pasted straight in.
    const paste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (f) { e.preventDefault(); void takeFile(f); }
    };
    window.addEventListener("keydown", k);
    window.addEventListener("paste", paste);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("paste", paste); };
  });

  const begin = async (dataUrl: string) => {
    stopCamera();
    setImage(dataUrl);
    setStep(0);
    playSystemSound("send");
    setKind(await detectKind(dataUrl).catch(() => tab));
  };
  async function takeFile(f: File) {
    try { await begin(await shrinkImage(f)); } catch { /* not a picture */ }
  }
  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    const s = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * s);
    c.height = Math.round(v.videoHeight * s);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    void begin(c.toDataURL("image/jpeg", 0.88));
  };

  // The scan's status lines, one after another.
  useEffect(() => {
    if (!image) return;
    if (step >= sc.steps.length) return;
    const id = setTimeout(() => setStep((s) => s + 1), 700);
    return () => clearTimeout(id);
  }, [image, step, sc.steps.length]);
  const done = !!image && step >= sc.steps.length;

  const build = () => {
    if (!image) return;
    const k = kind ?? tab;
    playSystemSound("success");
    onScan({ attachment: { name: SCAN_FILE[k], mime: "image/jpeg", dataUrl: image }, prompt: sc.prompt[k], kind: k });
  };

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center scrim backdrop-blur-md sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={sc.title} dir={dir} onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[96dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-purple-400/40 bg-[#0b0716]/95 text-white shadow-[0_0_60px_-10px_rgba(168,85,247,.7)] sm:rounded-3xl"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex items-center gap-2 p-4 pb-2">
          <Sparkles className="h-5 w-5 text-fuchsia-500 dark:text-fuchsia-300" />
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{sc.title}</h2>
          <button onClick={onClose} aria-label={sc.close} className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10"><X size={18} /></button>
        </div>
        {!image && (
          <div role="tablist" className="mx-4 flex rounded-full border border-white/10 bg-black/40 p-1 text-sm">
            {(["sketch", "screenshot"] as const).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`flex-1 rounded-full px-3 py-1.5 font-semibold transition ${tab === k ? "on-accent bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-[0_0_16px_rgba(168,85,247,.6)]" : "text-white/60"}`}>
                {k === "sketch" ? sc.sketchTab : sc.screenTab}
              </button>
            ))}
          </div>
        )}

        <div className="relative m-4 aspect-[3/4] max-h-[62dvh] overflow-hidden rounded-2xl border border-white/10 bg-foreground/[0.04] dark:bg-black sm:aspect-[4/3]">
          {image ? (
            <>
              <img src={image} alt="" className="h-full w-full object-contain" />
              {!done && <div aria-hidden className="scan-laser pointer-events-none absolute inset-x-0 h-24" />}
              <div aria-hidden className={`pointer-events-none absolute inset-0 ${done ? "" : "bg-purple-900/10"}`}
                style={{ backgroundImage: "linear-gradient(rgba(168,85,247,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(168,85,247,.12) 1px,transparent 1px)", backgroundSize: "24px 24px" }} />
            </>
          ) : tab === "sketch" && !camError ? (
            <>
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
              {/* Viewfinder corners */}
              <div aria-hidden className="pointer-events-none absolute inset-6 rounded-xl border-2 border-dashed border-cyan-300/50" />
              <p className="absolute inset-x-3 bottom-3 rounded-xl bg-black/55 px-3 py-2 text-center text-xs text-white/80 backdrop-blur">{sc.sketchHint}</p>
            </>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void takeFile(f); }}
              className="grid h-full w-full place-items-center p-6 text-center">
              <span>
                <ImageUp className="mx-auto h-12 w-12 text-cyan-600 drop-shadow-[0_0_12px_rgba(34,211,238,.5)] dark:text-cyan-300" />
                <span className="mt-3 block text-sm text-white/75">{tab === "sketch" ? sc.noCamera : sc.screenHint}</span>
                <span className="mt-1 block text-[11px] text-white/40">Ctrl/⌘ + V</span>
              </span>
            </button>
          )}
        </div>

        {image ? (
          <div className="px-4 pb-4">
            {kind && <div className="mb-2 inline-flex rounded-full border border-cyan-300/40 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-100">{sc.detected[kind]}</div>}
            <ul className="space-y-1 text-sm" aria-live="polite">
              {sc.steps.map((s, i) => (
                <li key={s} className={`flex items-center gap-2 transition-opacity ${i < step ? "text-emerald-600 dark:text-emerald-300" : i === step ? "text-white" : "text-white/30"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${i < step ? "bg-emerald-400" : i === step ? "animate-pulse bg-fuchsia-400 shadow-[0_0_8px_#e879f9]" : "bg-white/20"}`} />
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <button onClick={() => { setImage(null); setKind(null); }} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2.5 text-sm hover:bg-white/10">
                <RotateCcw size={15} /> {sc.retake}
              </button>
              <button onClick={build} disabled={!done}
                className="upgrade-glow on-accent flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white px-4 py-2.5 text-sm font-bold shadow-[0_0_22px_rgba(168,85,247,.6)] disabled:opacity-50">
                <Zap size={15} className="me-1 inline" /> {sc.build}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 px-4 pb-4">
            <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2.5 text-sm hover:bg-white/10">
              <ImageUp size={16} /> {sc.upload}
            </button>
            {tab === "sketch" && !camError && (
              <>
                <button onClick={snap} aria-label={sc.snap} className="on-accent grid h-16 w-16 place-items-center rounded-full border-4 border-white/80 text-white bg-gradient-to-br from-purple-600 to-cyan-500 shadow-[0_0_28px_rgba(168,85,247,.8)] active:scale-95">
                  <Camera className="h-7 w-7" />
                </button>
                <button onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))} aria-label={sc.flip} title={sc.flip}
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/15 hover:bg-white/10">
                  <RefreshCw size={16} />
                </button>
              </>
            )}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void takeFile(f); }} />
      </div>
    </div>,
    document.body,
  );
}
