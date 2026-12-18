// The desktop phone mockup: an iPhone-sized screen (390×844) scaled to fit, in either orientation.

export const PHONE_W = 390;
export const PHONE_H = 844;
/** Bezel thickness around the screen, in CSS pixels at scale 1. */
export const BEZEL = 14;

/** The screen size that fits a box (with the bezel around it), keeping the phone's shape. */
export function phoneScreenSize(
  boxW: number,
  boxH: number,
  landscape: boolean,
): { w: number; h: number; scale: number } {
  const sw = landscape ? PHONE_H : PHONE_W;
  const sh = landscape ? PHONE_W : PHONE_H;
  const availW = Math.max(0, boxW - BEZEL * 2 - 8);
  const availH = Math.max(0, boxH - BEZEL * 2 - 8);
  const scale = Math.min(1, availW / sw, availH / sh);
  return { w: Math.round(sw * scale), h: Math.round(sh * scale), scale };
}
