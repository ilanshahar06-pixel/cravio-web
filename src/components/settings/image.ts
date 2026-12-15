/**
 * Turns an uploaded picture into a JPEG of a fixed size (cropped to fill), in the browser.
 * Re-encoding means only plain pixels are uploaded, never the original file.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function isUploadableImage(file: File): boolean {
  return /^image\/(png|jpe?g|webp|gif)$/i.test(file.type) && file.size <= MAX_UPLOAD_BYTES;
}

export async function toJpeg(file: File, width: number, height: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image"));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.fillStyle = "#0e0919";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.86),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
