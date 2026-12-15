// How a chat scrolls as messages arrive: follow the person's own messages, show a new answer
// from its first line, and never pull the page away from someone reading further up.

export type ChatShape = { count: number; lastRole: "user" | "assistant" | null; loading: boolean };

/** Close enough to the end to count as "following the conversation". */
export const NEAR_BOTTOM_PX = 140;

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

/** The floating button: "down" far from the end, "up" at the end of a long answer whose start is out of view. */
export function jumpButtonFor(
  distanceFromBottom: number,
  answerTopAbove: boolean,
): "down" | "up" | null {
  if (distanceFromBottom > NEAR_BOTTOM_PX * 2) return "down";
  if (answerTopAbove) return "up";
  return null;
}
