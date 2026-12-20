/**
 * Keeps a full-screen layout glued to the on-screen keyboard. iOS Safari and Chrome do not
 * shrink the layout when the keyboard opens: they pan the page, so a bar pinned to the bottom
 * floats above an empty void. The visual viewport says what is really visible, so the
 * layout takes exactly that height and top, and its bottom bar sits right on the keyboard.
 */
export type ViewportLike = { height: number; offsetTop: number };

/** The height and top a full-screen layout should take for this visual viewport. */
export function dockBox(
  vv: ViewportLike | null,
  innerHeight: number,
): { height: number; top: number } {
  if (!vv || !(vv.height > 0)) return { height: innerHeight, top: 0 };
  return { height: Math.round(vv.height), top: Math.max(0, Math.round(vv.offsetTop)) };
}

/** Whether the keyboard (or another overlay) is covering part of the screen. */
export function keyboardOpen(vv: ViewportLike | null, innerHeight: number): boolean {
  return !!vv && innerHeight - vv.height > 120;
}
