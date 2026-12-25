// The summary Cravio writes after each build: what was built or changed, the key features, how to
// use it, and ideas to try next. The model writes it before the HTML, after a marker line; this
// module holds the instruction and the parser (pure, tested).

export const SUMMARY_MARKER = "CRAVIO_SUMMARY:";
/** Longest summary kept (characters), so a runaway answer never floods the chat. */
export const MAX_SUMMARY_CHARS = 1500;

export const BUILD_SUMMARY_INSTRUCTION = `Before the HTML, write ${SUMMARY_MARKER} followed by a short structured summary in the same language as the request (plain Markdown, about 60-140 words, no HTML, no code):
- First line: one friendly sentence on what you built or changed.
- Then 2-4 lines starting with "- " for the key features and visual updates.
- Then one line starting with "👉" on how to use, play or interact with it.
- Last, one line starting with "💡" with 1-2 quick ideas the person can ask for next.
Then output the HTML, starting with <!DOCTYPE html>.`;

/** Where the HTML (or its code fence) starts: the summary ends there at the latest. */
const HTML_START = /```|<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i;

/** Cleans a summary: no HTML tags or code, tidy lines, capped length. */
export function cleanSummary(raw: string): string {
  const lines = raw
    .replace(/<[^>]{0,200}>/g, "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+$/g, ""))
    // Some models wrap the whole thing in bold or backticks.
    .map((l) => l.replace(/^[`]+|[`]+$/g, ""));
  let text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  text = text.replace(/^\*\*\s*/, "").replace(/\s*\*\*$/, "").trim();
  if (text.length > MAX_SUMMARY_CHARS) {
    const cut = text.slice(0, MAX_SUMMARY_CHARS);
    const lastBreak = cut.lastIndexOf("\n");
    text = (lastBreak > MAX_SUMMARY_CHARS / 2 ? cut.slice(0, lastBreak) : cut).trimEnd() + "…";
  }
  return text;
}

/**
 * Splits a model's answer into the summary (may span many lines) and the rest (the HTML).
 * The summary runs from the marker to where the HTML begins. Without a marker the summary is ""
 * and the text is returned unchanged.
 */
export function parseBuildSummary(text: string): { summary: string; rest: string } {
  const at = text.indexOf(SUMMARY_MARKER);
  if (at < 0) return { summary: "", rest: text };
  const after = text.slice(at + SUMMARY_MARKER.length);
  const end = after.search(HTML_START);
  const body = end >= 0 ? after.slice(0, end) : after;
  const summary = cleanSummary(body);
  const rest = text.slice(0, at) + (end >= 0 ? after.slice(end) : "");
  return { summary, rest };
}
