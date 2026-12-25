// When the person is planning or discussing something to build, the advisor ends its answer with
// a marker line holding a ready-to-run build prompt. The chat strips the line and shows a
// "Build this now" card instead. Pure, browser- and Node-safe.

export const OFFER_MARKER = "CRAVIO_OFFER_BUILD:";
export const MAX_OFFER_PROMPT_CHARS = 1200;

/** The advisor's rule for offering a build (added to its system prompt). */
export const OFFER_BUILD_RULE = `When the person is planning, designing or discussing something to build or change (an app, game, website, page, tool, or a change to their creation), end your answer with one last line on its own:
${OFFER_MARKER} <a concise, complete, ready-to-run build prompt in the person's language, describing what to build>
Write that line only for building conversations. Never write it for trivia, general knowledge, writing help, advice or small talk, and never more than once.`;

/**
 * Splits an answer into what is shown and the build prompt, if any. While an answer is still
 * streaming, a partly written marker at the end is hidden too, so it never flashes on screen.
 */
export function extractBuildOffer(text: string): { content: string; offer: string | null } {
  const at = text.lastIndexOf(OFFER_MARKER);
  if (at >= 0) {
    const raw = text.slice(at + OFFER_MARKER.length);
    const offer = raw
      .replace(/[`*_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_OFFER_PROMPT_CHARS);
    // Anything before the marker on its line (bold or list marks) goes too.
    const lineStart = text.lastIndexOf("\n", at) + 1;
    const head = text.slice(lineStart, at).replace(/[\s*_>`-]+/g, "") === "" ? lineStart : at;
    return { content: text.slice(0, head).trimEnd(), offer: offer || null };
  }
  // A trailing partial marker ("CRAVIO_OF…") is held back while it streams in.
  for (let n = Math.min(OFFER_MARKER.length - 1, text.length); n >= 3; n--) {
    if (OFFER_MARKER.startsWith(text.slice(-n))) {
      const before = text.slice(0, -n);
      if (before === "" || /\n[\s*_]*$/.test(before) || /^\s*$/.test(before)) return { content: before.trimEnd(), offer: null };
    }
  }
  return { content: text, offer: null };
}
