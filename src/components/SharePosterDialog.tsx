import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { boltWidth, drawBolt } from "@/lib/brand/bolt-canvas";
import { Download, Image as ImageIcon, Loader2, Share2, X } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  isRtlText,
  POSTER_COPY,
  POSTER_RATIOS,
  posterFileName,
  posterLayout,
  posterUrl,
  wrapText,
  type Box,
  type PosterRatio,
} from "@/lib/share-poster";

export type PosterInfo = {
  url: string;
  title: string;
  tagline?: string | null;
  creator?: string | null;
  cover?: string | null;
  /** Show the small Cravio mark (off for white-label Pro creators). */
  brand?: boolean;
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // Covers come from public storage with CORS; anything else is skipped so the canvas stays exportable.
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.moveTo(b.x + r, b.y);
  ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r);
  ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r);
  ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r);
  ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r);
  ctx.closePath();
}

/** Draws the poster on a canvas. Returns false when it could not (no 2D context). */
async function drawPoster(canvas: HTMLCanvasElement, ratio: PosterRatio, info: PosterInfo, scanText: string, byText: string): Promise<boolean> {
  const L = posterLayout(ratio);
  canvas.width = L.width;
  canvas.height = L.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  // Dark glass background with neon glows.
  const bg = ctx.createLinearGradient(0, 0, L.width, L.height);
  bg.addColorStop(0, "#0c0817");
  bg.addColorStop(1, "#140d24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, L.width, L.height);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.width, L.height);
  };
  glow(L.width * 0.15, L.height * 0.1, L.width * 0.7, "rgba(168,85,247,.45)");
  glow(L.width * 0.9, L.height * 0.85, L.width * 0.6, "rgba(34,211,238,.32)");

  // Cover (or a neon placeholder), in a glass frame.
  const cover = info.cover ? await loadImage(info.cover) : null;
  ctx.save();
  ctx.shadowColor = "rgba(168,85,247,.7)";
  ctx.shadowBlur = 50;
  roundRect(ctx, L.cover, 36);
  ctx.fillStyle = "#1a1030";
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, L.cover, 36);
  ctx.clip();
  if (cover) {
    const s = Math.max(L.cover.w / cover.width, L.cover.h / cover.height);
    const w = cover.width * s, h = cover.height * s;
    ctx.drawImage(cover, L.cover.x + (L.cover.w - w) / 2, L.cover.y + (L.cover.h - h) / 2, w, h);
  } else {
    const ph = ctx.createLinearGradient(L.cover.x, L.cover.y, L.cover.x + L.cover.w, L.cover.y + L.cover.h);
    ph.addColorStop(0, "#7c3aed");
    ph.addColorStop(1, "#06b6d4");
    ctx.fillStyle = ph;
    ctx.fillRect(L.cover.x, L.cover.y, L.cover.w, L.cover.h);
    ctx.font = `${Math.round(L.cover.h * 0.35)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✨", L.cover.x + L.cover.w / 2, L.cover.y + L.cover.h / 2);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,.16)";
  ctx.lineWidth = 3;
  roundRect(ctx, L.cover, 36);
  ctx.stroke();

  // Text column.
  const rtl = isRtlText(`${info.title} ${info.tagline ?? ""}`);
  ctx.direction = rtl ? "rtl" : "ltr";
  ctx.textAlign = rtl ? "right" : "left";
  ctx.textBaseline = "alphabetic";
  const tx = rtl ? L.text.x + L.text.w : L.text.x;
  let y = L.text.y;
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${L.titleSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  for (const line of wrapText(info.title, L.text.w, (s) => ctx.measureText(s).width, 2)) {
    ctx.fillText(line, tx, y);
    y += L.titleSize * 1.15;
  }
  if (info.tagline) {
    y += 6;
    ctx.fillStyle = "rgba(233,213,255,.85)";
    ctx.font = `500 ${L.taglineSize}px system-ui, sans-serif`;
    for (const line of wrapText(info.tagline, L.text.w, (s) => ctx.measureText(s).width, 2)) {
      ctx.fillText(line, tx, y);
      y += L.taglineSize * 1.3;
    }
  }
  if (info.creator) {
    y += 10;
    ctx.fillStyle = "#67e8f9";
    ctx.font = `600 ${L.metaSize}px system-ui, sans-serif`;
    ctx.fillText(`${byText} ${info.creator}`, tx, y);
  }

  // QR code on white, with a quiet zone, and its label.
  const qrData = await QRCode.toDataURL(info.url, { errorCorrectionLevel: "M", margin: 2, width: L.qr.w * 2, color: { dark: "#000000", light: "#ffffff" } });
  const qr = await loadImage(qrData);
  ctx.save();
  ctx.shadowColor = "rgba(34,211,238,.7)";
  ctx.shadowBlur = 40;
  roundRect(ctx, { x: L.qr.x - 14, y: L.qr.y - 14, w: L.qr.w + 28, h: L.qr.h + 28 }, 26);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  if (qr) ctx.drawImage(qr, L.qr.x, L.qr.y, L.qr.w, L.qr.h);
  ctx.direction = "inherit";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,.8)";
  ctx.font = `600 ${Math.round(L.metaSize * 0.85)}px system-ui, sans-serif`;
  ctx.fillText(scanText, L.qr.x + L.qr.w / 2, L.qr.y + L.qr.h + 14 + L.metaSize * 1.2);

  if (info.brand !== false) {
    // A faint bolt in the cover's corner, and the bolt + name at the bottom.
    const markH = Math.round(Math.min(L.cover.w, L.cover.h) * 0.16);
    drawBolt(ctx, L.cover.x + L.cover.w - boltWidth(markH) - 28, L.cover.y + L.cover.h - markH - 28, markH, { color: "#ffffff", alpha: 0.28 });
    const size = Math.round(L.metaSize * 0.8);
    const baseline = L.height - L.pad / 2;
    drawBolt(ctx, L.pad, baseline - size * 1.05, size * 1.25, { color: "#ffffff", alpha: 0.6 });
    ctx.textAlign = "start";
    ctx.direction = "ltr";
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    ctx.fillText("Cravio", L.pad + boltWidth(size * 1.25) + 10, baseline);
  }
  return true;
}

/** "Create Share Poster": three formats, Download PNG and native sharing. Nothing is uploaded. */
export function SharePosterDialog({ open, onClose, info }: { open: boolean; onClose: () => void; info: PosterInfo }) {
  const { lang, dir } = useI18n();
  const c = POSTER_COPY[lang];
  const [ratio, setRatio] = useState<PosterRatio>("square");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const url = posterUrl(info.url);

  useEffect(() => {
    if (!open || !url) return;
    let alive = true;
    setBusy(true);
    // A fresh canvas per draw: an earlier, slower draw can never paint over this one.
    const canvas = document.createElement("canvas");
    const spec: PosterInfo = { url, title: info.title, tagline: info.tagline ?? null, creator: info.creator ?? null, cover: info.cover ?? null, brand: info.brand !== false };
    void drawPoster(canvas, ratio, spec, c.scan, c.by)
      .then((ok) => {
        if (!alive) return;
        if (!ok) throw new Error("no canvas");
        canvasRef.current = canvas;
        setPreview(canvas.toDataURL("image/png"));
      })
      .catch(() => alive && toast.error(c.failed))
      .finally(() => alive && setBusy(false));
    return () => {
      alive = false;
    };
  }, [open, ratio, url, info.title, info.tagline, info.creator, info.cover, info.brand, c.scan, c.by, c.failed]);

  const blob = () =>
    new Promise<Blob | null>((res) => (canvasRef.current ? canvasRef.current.toBlob(res, "image/png") : res(null)));

  const download = async () => {
    const b = await blob();
    if (!b) return toast.error(c.failed);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = posterFileName(info.title, ratio);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const share = async () => {
    const b = await blob();
    if (!b) return toast.error(c.failed);
    const file = new File([b], posterFileName(info.title, ratio), { type: "image/png" });
    const data = { files: [file], title: info.title, text: url ?? "" };
    try {
      if (navigator.canShare?.(data)) await navigator.share(data);
      else await download();
    } catch {
      /* the person closed the share sheet */
    }
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          dir={dir}
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[101] mx-auto flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl border border-white/10 bg-[#100a1e]/95 p-4 text-white shadow-[0_0_60px_-10px_rgba(168,85,247,.55)] outline-none backdrop-blur-2xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <DialogPrimitive.Title className="flex items-center gap-2 font-display text-lg">
              <ImageIcon className="h-5 w-5 text-cyan-300" /> {c.title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="close" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10">
              <X size={18} />
            </DialogPrimitive.Close>
          </div>
          <div role="radiogroup" aria-label={c.title} className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white/5 p-1">
            {POSTER_RATIOS.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={ratio === r}
                onClick={() => setRatio(r)}
                className={`rounded-xl px-2 py-2 text-xs font-semibold transition ${ratio === r ? "bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-[0_0_14px_rgba(168,85,247,.5)]" : "text-white/70 hover:bg-white/10"}`}
              >
                {c[r]}
              </button>
            ))}
          </div>
          <div className="relative grid min-h-48 place-items-center overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-2">
            {preview && <img src={preview} alt={c.title} className={`max-h-[50dvh] w-auto max-w-full rounded-xl object-contain transition ${busy ? "opacity-50" : ""}`} />}
            {busy && (
              <span className="absolute inset-0 grid place-items-center text-sm text-white/80">
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> {c.rendering}</span>
              </span>
            )}
          </div>
          <div className={`grid gap-2 ${canShare ? "grid-cols-2" : "grid-cols-1"}`}>
            <button type="button" onClick={() => void download()} disabled={busy || !preview} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 text-sm font-semibold text-white disabled:opacity-60">
              <Download className="h-4 w-4" /> {c.download}
            </button>
            {canShare && (
              <button type="button" onClick={() => void share()} disabled={busy || !preview} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60">
                <Share2 className="h-4 w-4" /> {c.share}
              </button>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
