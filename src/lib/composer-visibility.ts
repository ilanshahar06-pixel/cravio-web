// When the builder's prompt bar folds away while reading a long stream, and when it comes back.

export type ScrollSample = {
  /** scrollTop now and at the last sample. */
  top: number;
  lastTop: number;
  scrollHeight: number;
  clientHeight: number;
};

export type FoldState = {
  hidden: boolean;
  /** Distance scrolled in the current direction (positive: down, negative: up). */
  run: number;
};

/** Down this far through the stream folds the bar; up this far brings it back. */
export const HIDE_AFTER = 56;
export const SHOW_AFTER = 24;
/** Within this distance of the newest message counts as "at the latest". */
export const NEAR_END = 64;
/** A stream shorter than this much extra content never folds the bar. */
export const MIN_OVERFLOW = 240;

/**
 * The next state after one scroll event. The bar always stays while typing (focused) and
 * at the newest message; it never hides for a stream that barely scrolls.
 */
export function nextFold(state: FoldState, s: ScrollSample, focused: boolean): FoldState {
  const atEnd = s.scrollHeight - s.top - s.clientHeight < NEAR_END;
  const overflow = s.scrollHeight - s.clientHeight;
  if (focused || atEnd || overflow < MIN_OVERFLOW) return { hidden: false, run: 0 };
  const delta = s.top - s.lastTop;
  if (delta === 0) return state;
  // A change of direction starts counting again.
  const run = Math.sign(delta) === Math.sign(state.run) ? state.run + delta : delta;
  if (!state.hidden && run >= HIDE_AFTER) return { hidden: true, run: 0 };
  if (state.hidden && run <= -SHOW_AFTER) return { hidden: false, run: 0 };
  return { hidden: state.hidden, run };
}
