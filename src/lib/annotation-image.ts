// Draws the marks on top of a picture of the preview, for the request to Cravio. Browser only.
import { anchorOf, colorOf, type Annotation } from "./annotations";
import { fitSize } from "./preview-snapshot";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxW) {
      out.push(line);
      line = w;
      if (out.length === maxLines) break;
    } else line = next;
  }
  if (out.length < maxLines && line) out.push(line);
  return out;
}

/**
 * A JPEG of the preview (or a dark placeholder when there is no picture) with every mark drawn in
 * its color, numbered like in the request. `width`/`height` are the preview's on-screen size.
 */
export async function renderAnnotatedImage(opts: {
  base: string | null;
  annotations: Annotation[];
  width: number;
  height: number;
  dir: "rtl" | "ltr";
}): Promise<string> {
  const img = opts.base ? await loadImage(opts.base) : null;
  const size = fitSize(img?.naturalWidth ?? opts.width, img?.naturalHeight ?? opts.height, 1400);
  const W = size.w;
  const H = size.h;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const unit = Math.max(W, H) / 1000;

  if (img) ctx.drawImage(img, 0, 0, W, H);
  else {
    ctx.fillStyle = "#0b0814";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40 * unit) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40 * unit) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  const badge = (n: number, x: number, y: number, color: string) => {
    const r = 13 * unit;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 * unit;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2.5 * unit;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.fillStyle = "#0b0814";
    ctx.font = `800 ${15 * unit}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(n), x, y + unit);
  };

  opts.annotations.forEach((a, i) => {
    const color = colorOf(a);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (a.kind === "stroke") {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12 * unit;
      ctx.strokeStyle = color;
      ctx.lineWidth = 5 * unit;
      ctx.beginPath();
      a.points.forEach(([x, y], k) => (k ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)));
      ctx.stroke();
      ctx.restore();
      const [ax, ay] = a.points[0] ?? anchorOf(a);
      badge(i + 1, ax * W, ay * H, color);
    } else if (a.kind === "shape") {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12 * unit;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4.5 * unit;
      ctx.setLineDash([12 * unit, 8 * unit]);
      ctx.beginPath();
      ctx.ellipse(
        (a.x + a.w / 2) * W,
        (a.y + a.h / 2) * H,
        (a.w / 2) * W,
        (a.h / 2) * H,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
      badge(i + 1, (a.x + a.w) * W, a.y * H, color);
    } else {
      ctx.restore();
      ctx.font = `700 ${16 * unit}px system-ui, sans-serif`;
      ctx.direction = opts.dir;
      const maxW = Math.min(W * 0.45, 340 * unit);
      const rows = wrap(ctx, a.text, maxW - 24 * unit, 4);
      const bw = Math.min(maxW, Math.max(...rows.map((r) => ctx.measureText(r).width)) + 46 * unit);
      const bh = rows.length * 22 * unit + 18 * unit;
      const x = Math.min(a.x * W, W - bw - 4 * unit);
      const y = Math.min(a.y * H, H - bh - 4 * unit);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.5)";
      ctx.shadowBlur = 14 * unit;
      ctx.fillStyle = "rgba(18,13,31,.94)";
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, 12 * unit);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * unit;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "top";
      ctx.textAlign = opts.dir === "rtl" ? "right" : "left";
      const tx = opts.dir === "rtl" ? x + bw - 34 * unit : x + 34 * unit;
      rows.forEach((r, k) => ctx.fillText(r, tx, y + 9 * unit + k * 22 * unit));
      badge(i + 1, opts.dir === "rtl" ? x + bw : x, y, color);
    }
  });
  return canvas.toDataURL("image/jpeg", 0.88);
}
