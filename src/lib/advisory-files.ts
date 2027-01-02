/** Turns a picked file into an Advisory attachment, in the browser. */

import {
  ADVISORY_IMAGE_TYPES,
  ADVISORY_PDF_TYPE,
  MAX_ADVISORY_FILE_BYTES,
  MAX_ADVISORY_TEXT_FILE_CHARS,
  type AdvisoryAttachment,
} from "./advisory-chat";
import type { UploadProblem } from "./chat-uploads";

export class AdvisoryFileError extends Error {
  constructor(
    public reason: "too_big" | "unsupported",
    public fileName: string,
    /** A large PDF that couldn't be uploaded, and why. */
    public upload?: UploadProblem,
  ) {
    super(reason);
  }
}

/** File types the picker offers. */
export const ADVISORY_FILE_ACCEPT =
  "image/png,image/jpeg,image/webp,image/gif,application/pdf,video/*,.zip,text/*,.txt,.md,.csv,.json,.html,.css,.js,.ts,.tsx,.jsx,.py,.xml,.yaml,.yml";

const TEXT_EXTENSIONS =
  /\.(txt|md|markdown|csv|tsv|json|html?|css|js|mjs|cjs|ts|tsx|jsx|py|java|c|cpp|h|cs|go|rs|rb|php|sql|xml|ya?ml|ini|toml|log|sh)$/i;

/** Photos from phones are large; the advisor reads them just as well at this size. */
const MAX_IMAGE_SIDE = 1600;

function base64Of(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function shrinkImage(file: File): Promise<{ data: string; mediaType: string } | null> {
  // Animated GIFs stay as they are.
  if (file.type === "image/gif") return null;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      bitmap.close();
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const keepPng = file.type === "image/png";
    const url = canvas.toDataURL(keepPng ? "image/png" : "image/jpeg", 0.85);
    const data = url.slice(url.indexOf(",") + 1);
    return { data, mediaType: keepPng ? "image/png" : "image/jpeg" };
  } catch {
    return null;
  }
}

const CUT = "\n[the rest of the transcript is cut here]";
/** A very long transcript is cut to what one file may carry, and says so. */
const fitNote = (t: string) => (t.length <= MAX_ADVISORY_TEXT_FILE_CHARS ? t : t.slice(0, MAX_ADVISORY_TEXT_FILE_CHARS - CUT.length) + CUT);

export async function readAdvisoryFile(file: File): Promise<AdvisoryAttachment> {
  const name = file.name || "file";
  // A video: all of it, as moments and words. A ZIP: its code and text. Both on the device.
  const L = await import("./large-files");
  if (L.isVideoFile(file)) {
    if (file.size > L.MAX_VIDEO_BYTES) throw new AdvisoryFileError("too_big", name);
    try {
      const { readVideo } = await import("./video-read");
      const { keepVideo } = await import("./video-store");
      const v = await readVideo(file);
      const image = (n: string, url: string): AdvisoryAttachment => ({ name: n, kind: "image", mediaType: "image/jpeg", data: url.slice(url.indexOf(",") + 1) });
      return {
        ...image(name, v.still),
        video: keepVideo(file),
        parts: [
          { name: "about-the-video.txt", kind: "text", mediaType: "text/plain", text: fitNote(v.note) },
          ...v.sheets.map((url, i) => image(`moments-${i + 1}.jpg`, url)),
        ],
      };
    } catch {
      throw new AdvisoryFileError("unsupported", name);
    }
  }
  if (L.isZipFile(file)) {
    if (file.size > L.MAX_ZIP_BYTES) throw new AdvisoryFileError("too_big", name);
    let z: ReturnType<typeof L.zipToText>;
    try {
      z = L.zipToText(new Uint8Array(await file.arrayBuffer()), MAX_ADVISORY_TEXT_FILE_CHARS);
    } catch {
      throw new AdvisoryFileError("unsupported", name);
    }
    if (z.included === 0) throw new AdvisoryFileError("unsupported", name);
    return { name, kind: "text", mediaType: "text/plain", text: z.text };
  }
  if ((ADVISORY_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    const small = await shrinkImage(file);
    if (small && small.data.length <= (MAX_ADVISORY_FILE_BYTES * 4) / 3) {
      return { name, kind: "image", ...small };
    }
    if (file.size > MAX_ADVISORY_FILE_BYTES) throw new AdvisoryFileError("too_big", name);
    return { name, kind: "image", mediaType: file.type, data: base64Of(await file.arrayBuffer()) };
  }
  if (file.type === ADVISORY_PDF_TYPE || /\.pdf$/i.test(name)) {
    if (file.size > MAX_ADVISORY_FILE_BYTES) {
      const { uploadLargePdf } = await import("./chat-uploads-send");
      const up = await uploadLargePdf(file);
      if (!up.ok) throw new AdvisoryFileError("too_big", name, up.problem);
      return { name, kind: "pdf", mediaType: ADVISORY_PDF_TYPE, path: up.path };
    }
    return {
      name,
      kind: "pdf",
      mediaType: ADVISORY_PDF_TYPE,
      data: base64Of(await file.arrayBuffer()),
    };
  }
  if (
    file.type.startsWith("text/") ||
    TEXT_EXTENSIONS.test(name) ||
    file.type === "application/json"
  ) {
    if (file.size > MAX_ADVISORY_FILE_BYTES) throw new AdvisoryFileError("too_big", name);
    const text = (await file.text()).slice(0, MAX_ADVISORY_TEXT_FILE_CHARS);
    return { name, kind: "text", mediaType: "text/plain", text };
  }
  throw new AdvisoryFileError("unsupported", name);
}

/** A picture's address for showing it in the chat, while its bytes are still in memory. */
export function attachmentSrc(f: AdvisoryAttachment): string | null {
  return f.kind === "image" && f.data ? `data:${f.mediaType};base64,${f.data}` : null;
}
