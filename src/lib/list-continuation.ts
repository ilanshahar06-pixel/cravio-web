// Notes-style lists in prompt fields: Enter on "1. ..." starts "2. ", Enter on "- ..." starts
// another "- ", and Enter on an empty list item ends the list.

const NUMBERED = /^(\s*)(\d{1,4})([.)])(\s+)/;
const BULLET = /^(\s*)([-*•·–])(\s+)/;

export type ListEdit = { value: string; caret: number };

/** The text and caret after Enter at `start`–`end`, or null when Enter should do what it always does. */
export function continueList(value: string, start: number, end: number = start): ListEdit | null {
  if (start < 0 || end < start || end > value.length) return null;
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", start);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  // A selection across lines is replaced as usual.
  if (value.slice(lineStart, end).includes("\n")) return null;
  const line = value.slice(lineStart, lineEnd);

  let prefix: string;
  let next: string;
  const num = NUMBERED.exec(line);
  const bullet = num ? null : BULLET.exec(line);
  if (num) {
    prefix = num[0];
    next = `${num[1]}${Number(num[2]) + 1}${num[3]}${num[4]}`;
  } else if (bullet) {
    prefix = bullet[0];
    next = prefix;
  } else {
    return null;
  }
  // The caret inside the marker itself: a plain Enter.
  if (start < lineStart + prefix.length) return null;

  // Enter on an empty item leaves the list.
  if (line.slice(prefix.length).trim() === "" && end <= lineEnd) {
    return { value: value.slice(0, lineStart) + value.slice(lineEnd), caret: lineStart };
  }

  const insert = `\n${next}`;
  return { value: value.slice(0, start) + insert + value.slice(end), caret: start + insert.length };
}
