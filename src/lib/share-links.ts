export type ShareTarget = "whatsapp" | "telegram" | "x";

/** Share intents that open the app or site with the link and text filled in. */
export function shareUrl(target: ShareTarget, url: string, text: string): string {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  switch (target) {
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    case "telegram":
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case "x":
      return `https://twitter.com/intent/tweet?url=${u}&text=${t}`;
  }
}

export type DeviceFrame = "phone" | "tablet" | "desktop";
export const DEVICE_SIZES: Record<DeviceFrame, { w: number; h: number } | null> = {
  phone: { w: 390, h: 844 },
  tablet: { w: 820, h: 1180 },
  desktop: null,
};

/** Scale that fits a device frame inside the available box (never above 1). */
export function fitScale(frame: { w: number; h: number }, box: { w: number; h: number }): number {
  if (box.w <= 0 || box.h <= 0) return 1;
  return Math.min(1, box.w / frame.w, box.h / frame.h);
}
