// Browser only (uses a canvas); loaded on demand when a build with pictures is sent.
import { MAX_THUMB_CHARS, THUMB_MAX_SIDE, type ChatImage } from "./chat-images";

/** A JPEG copy of an image, at most THUMB_MAX_SIDE px on its long side. Null if it can't be read. */
export async function makeThumb(dataUrl: string, max = THUMB_MAX_SIDE): Promise<string | null> {
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = dataUrl;
    });
    for (const [side, quality] of [
      [max, 0.82],
      [Math.round(max * 0.75), 0.75],
      [512, 0.7],
    ] as const) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", quality);
      if (out.length <= MAX_THUMB_CHARS) return out;
    }
    return null;
  } catch {
    return null;
  }
}

/** Thumbnails of the images among a request's attachments (other files are left out). */
export async function thumbsFor(files: ChatImage[]): Promise<ChatImage[]> {
  const out: ChatImage[] = [];
  for (const f of files) {
    if (!f.mime.startsWith("image/")) continue;
    const thumb = await makeThumb(f.dataUrl);
    if (thumb)
      out.push(f.video
        ? { name: f.name, mime: "image/jpeg", dataUrl: thumb, video: f.video }
        : { name: f.name.replace(/\.\w+$/, "") + ".jpg", mime: "image/jpeg", dataUrl: thumb });
  }
  return out;
}
