// Reads a file picked in a prompt bar into an attachment. Pictures have no size limit: big ones
// are made smaller on the device (still sharp for the AI). Long text and code files send their
// beginning. Other files must fit the server's limit for one file.
import { shrinkImage } from "@/components/tools/SketchScanButton";

export type BarAttachment = { name: string; mime: string; dataUrl: string };

/** The server's limit for one file, before base64. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TEXT_CHARS = 2_000_000;
const SHRINK_ABOVE = 1.5 * 1024 * 1024;

export const isTextFile = (f: { type: string; name: string }) =>
  f.type.startsWith("text/") || /\.(txt|md|json|csv|html|css|js|ts|tsx)$/i.test(f.name);

export function utf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function dataUrlOf(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
}

export async function readAttachment(
  f: File,
): Promise<{ att: BarAttachment; trimmed?: boolean } | { error: "too_big" }> {
  const heic = /image\/hei[cf]/.test(f.type);
  if (f.type.startsWith("image/") && f.type !== "image/gif" && (f.size > SHRINK_ABOVE || heic)) {
    try {
      const name = f.name.replace(/\.\w+$/, "") + ".jpg";
      return { att: { name, mime: "image/jpeg", dataUrl: await shrinkImage(f, 2048) } };
    } catch {
      /* this browser can't draw it: sent as it is below, if it fits */
    }
  }
  if (f.size > MAX_FILE_BYTES && isTextFile(f)) {
    const text = (await f.text()).slice(0, MAX_TEXT_CHARS);
    return {
      att: { name: f.name, mime: "text/plain", dataUrl: `data:text/plain;base64,${utf8Base64(text)}` },
      trimmed: true,
    };
  }
  if (f.size > MAX_FILE_BYTES) return { error: "too_big" };
  return { att: { name: f.name, mime: f.type || "application/octet-stream", dataUrl: await dataUrlOf(f) } };
}

// ---------- Big files (video, ZIP, PDF): prepared on the device before sending ----------

export type PreparedFile =
  | { ok: true; att: BarAttachment; note?: { kind: "video"; frames: number } | { kind: "zip"; files: number; skipped: number } | { kind: "trimmed" } }
  | { ok: false; reason: "too_big" | "pdf_too_big" | "zip_empty" | "zip_broken" | "video_failed"; limit?: string };

const waitFor = (el: HTMLMediaElement, ev: string, ms = 15000) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    el.addEventListener(ev, () => { clearTimeout(t); resolve(); }, { once: true });
    el.addEventListener("error", () => { clearTimeout(t); reject(new Error("media")); }, { once: true });
  });

/** A few key moments of a video, drawn as one labelled grid picture (the video itself is never sent). */
export async function videoKeyFrames(f: File, onProgress?: (p: number) => void): Promise<string> {
  const { frameTimes, frameGrid, clock, VIDEO_FRAMES } = await import("@/lib/large-files");
  const url = URL.createObjectURL(f);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await waitFor(video, "loadeddata");
    const times = frameTimes(video.duration, VIDEO_FRAMES);
    const g = frameGrid(times.length, video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = g.width;
    canvas.height = g.height;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0b0716";
    ctx.fillRect(0, 0, g.width, g.height);
    const label = Math.max(16, Math.round(g.cellW / 14));
    for (let i = 0; i < times.length; i++) {
      video.currentTime = times[i]!;
      await waitFor(video, "seeked");
      const x = g.gap + (i % g.cols) * (g.cellW + g.gap);
      const y = g.gap + Math.floor(i / g.cols) * (g.cellH + g.gap);
      ctx.drawImage(video, x, y, g.cellW, g.cellH);
      ctx.fillStyle = "rgba(0,0,0,.6)";
      ctx.fillRect(x, y, label * 3.6, label * 1.6);
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${label}px system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.fillText(clock(times[i]!), x + label * 0.4, y + label * 0.8);
      onProgress?.((i + 1) / times.length);
    }
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

/**
 * Any file, ready to send as one attachment. Pictures are made smaller, a video becomes its key
 * frames, a ZIP its code and text, long text its beginning. Reports progress from 0 to 1.
 */
export async function prepareFile(f: File, onProgress?: (p: number) => void): Promise<PreparedFile> {
  const L = await import("@/lib/large-files");
  if (L.isVideoFile(f)) {
    if (f.size > L.MAX_VIDEO_BYTES) return { ok: false, reason: "too_big", limit: "500MB" };
    try {
      const dataUrl = await videoKeyFrames(f, onProgress);
      const name = f.name.replace(/\.\w+$/, "") + " (key frames).jpg";
      return { ok: true, att: { name, mime: "image/jpeg", dataUrl }, note: { kind: "video", frames: L.VIDEO_FRAMES } };
    } catch {
      return { ok: false, reason: "video_failed" };
    }
  }
  if (L.isZipFile(f)) {
    if (f.size > L.MAX_ZIP_BYTES) return { ok: false, reason: "too_big", limit: "60MB" };
    onProgress?.(0.2);
    let z: ReturnType<typeof L.zipToText>;
    try {
      z = L.zipToText(new Uint8Array(await f.arrayBuffer()));
    } catch {
      return { ok: false, reason: "zip_broken" };
    }
    onProgress?.(1);
    if (z.included === 0) return { ok: false, reason: "zip_empty" };
    return {
      ok: true,
      att: { name: f.name, mime: "text/plain", dataUrl: `data:text/plain;base64,${utf8Base64(z.text)}` },
      note: { kind: "zip", files: z.included, skipped: z.skipped },
    };
  }
  if (L.isPdfFile(f) && f.size > L.MAX_PDF_BYTES) return { ok: false, reason: "pdf_too_big" };
  const r = await readAttachment(f);
  onProgress?.(1);
  if ("error" in r) return { ok: false, reason: "too_big", limit: "4MB" };
  return { ok: true, att: r.att, ...(r.trimmed ? { note: { kind: "trimmed" as const } } : {}) };
}
