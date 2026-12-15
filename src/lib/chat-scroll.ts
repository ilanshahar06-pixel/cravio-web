// How a chat scrolls as messages arrive: follow the person's own messages, show a new answer
// from its first line, and never pull the page away from someone reading further up.

export type ChatShape = { count: number; lastRole: "user" | "assistant" | null; loading: boolean };

/** Close enough to the end to count as "following the conversation". */
export const NEAR_BOTTOM_PX = 60;

/**
 * Where to scroll after the conversation changed from `prev` to `next`:
 * "bottom" when the person sent a message (or the thinking dots appeared while they follow along),
 * "answer" when a new answer started (its first line goes to the top of the view), or null.
 */
export function scrollAfterChange(
  prev: ChatShape,
  next: ChatShape,
  following: boolean,
): "bottom" | "answer" | null {
  if (next.count === 0) return null;
  const added = next.count > prev.count;
  // A new chat (or a switch to another one) opens at its end.
  if (prev.count === 0 && next.count > 1) return "bottom";
  if (added && next.lastRole === "user") return "bottom";
  if (!following) return null;
  if (added && next.lastRole === "assistant") return "answer";
  if (next.loading && !prev.loading) return "bottom";
  return null;
}

/**
 * The floating button: "down" when the end of the chat is out of view, "up" at the end of an
 * answer whose first line is out of view (a long answer), otherwise none.
 */
export function jumpButtonFor(
  distanceFromBottom: number,
  answerTopAbove: boolean,
): "down" | "up" | null {
  if (distanceFromBottom > NEAR_BOTTOM_PX) return "down";
  if (answerTopAbove) return "up";
  return null;
}

/** Where to scroll so `elementTop` (relative to the view) lands `offset` px under the view's top edge. */
export function scrollTargetFor(
  currentScroll: number,
  elementTop: number,
  viewTop: number,
  offset: number,
): number {
  return Math.max(0, Math.round(currentScroll + elementTop - viewTop - offset));
}
