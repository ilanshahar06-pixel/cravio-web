// Reads a file picked in a prompt bar into an attachment. Pictures have no size limit: big ones
// are made smaller on the device (still sharp for the AI). Long text and code files send their
// beginning. Other files must fit the server's limit for one file.
import type { UploadProblem } from "@/lib/chat-uploads";
import type { VideoSound } from "@/lib/large-files";
import { shrinkImage } from "@/components/tools/SketchScanButton";

/**
 * One file in the prompt bar. A video is a still of it plus `parts`: its moments and its words.
 * Its `video` id finds the video itself on this device, to watch it. A large PDF has no data of its own, only the `path` it was uploaded to.
 */
export type BarAttachment = { name: string; mime: string; dataUrl: string; path?: string; video?: string; parts?: { name: string; mime: string; dataUrl: string }[] };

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
  | { ok: true; att: BarAttachment; note?: { kind: "video"; length: string; moments: number; sound: VideoSound } | { kind: "zip"; files: number; skipped: number } | { kind: "trimmed" } }
  | { ok: false; reason: "too_big" | "zip_empty" | "zip_broken" | "video_failed"; limit?: string }
  | { ok: false; reason: "pdf"; problem: UploadProblem };

/**
 * Any file, ready to send as one attachment. Pictures are made smaller, a video is read from
 * start to end, a ZIP its code and text, long text its beginning, and a large PDF is uploaded to
 * the person's private folder. Reports progress from 0 to 1.
 */
export async function prepareFile(f: File, onProgress?: (p: number) => void): Promise<PreparedFile> {
  const L = await import("@/lib/large-files");
  if (L.isVideoFile(f)) {
    if (f.size > L.MAX_VIDEO_BYTES) return { ok: false, reason: "too_big", limit: "500MB" };
    try {
      const { readVideo } = await import("@/lib/video-read");
      const { keepVideo } = await import("@/lib/video-store");
      const v = await readVideo(f, onProgress);
      return {
        ok: true,
        att: {
          name: f.name,
          mime: "image/jpeg",
          dataUrl: v.still,
          video: keepVideo(f),
          parts: [
            { name: "about-the-video.txt", mime: "text/plain", dataUrl: `data:text/plain;base64,${utf8Base64(v.note)}` },
            ...v.sheets.map((dataUrl, i) => ({ name: `moments-${i + 1}.jpg`, mime: "image/jpeg", dataUrl })),
          ],
        },
        note: { kind: "video", length: L.clock(v.duration), moments: v.moments, sound: v.sound },
      };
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
  if (L.isPdfFile(f) && f.size > L.MAX_PDF_BYTES) {
    const { uploadLargePdf } = await import("@/lib/chat-uploads-send");
    const up = await uploadLargePdf(f);
    if (!up.ok) return { ok: false, reason: "pdf", problem: up.problem };
    onProgress?.(1);
    return { ok: true, att: { name: f.name, mime: "application/pdf", dataUrl: "", path: up.path } };
  }
  const r = await readAttachment(f);
  onProgress?.(1);
  if ("error" in r) return { ok: false, reason: "too_big", limit: "4MB" };
  return { ok: true, att: r.att, ...(r.trimmed ? { note: { kind: "trimmed" as const } } : {}) };
}

/** Everything an attachment sends, in characters (the server takes up to 12M in one request). */
export const attachmentChars = (a: BarAttachment) => a.dataUrl.length + (a.parts ?? []).reduce((n, p) => n + p.dataUrl.length, 0);
export const MAX_MESSAGE_CHARS = 11_900_000;
