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
