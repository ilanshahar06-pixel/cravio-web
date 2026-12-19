// Smart Code Guard: finds the syntax slips that break a creation before it is saved
// (an unclosed tag, a missing </script>, unbalanced CSS or JavaScript brackets, broken JSON),
// and fixes the common ones. It is a quick check, not a full parser: it never blocks saving.

export type GuardIssueCode =
  | "unclosedScript"
  | "unclosedStyle"
  | "brokenTag"
  | "unclosedTag"
  | "cssBraces"
  | "jsBrackets"
  | "badJson";

export type GuardIssue = { code: GuardIssueCode; detail: string; fixable: boolean };

/** Elements whose missing closing tag usually breaks the page's layout. */
const TRACKED = new Set([
  "div",
  "section",
  "main",
  "header",
  "footer",
  "nav",
  "article",
  "aside",
  "ul",
  "ol",
  "table",
  "form",
  "button",
  "span",
  "a",
  "label",
  "select",
  "textarea",
  "canvas",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
]);

type Block = { kind: "script" | "style"; json: boolean; openEnd: number; close: number | null };

/** The <script> and <style> blocks, and where each one's content starts and ends. */
function rawBlocks(code: string): Block[] {
  const out: Block[] = [];
  const re = /<!--[\s\S]*?(?:-->|$)|<(script|style)\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (!m[1]) continue; // a comment
    const kind = m[1].toLowerCase() as "script" | "style";
    const openEnd = m.index + m[0].length;
    const closeRe = new RegExp(`</${kind}\\s*>`, "i");
    const rest = code.slice(openEnd);
    const c = closeRe.exec(rest);
    const json =
      kind === "script" && /type\s*=\s*["']?application\/(?:ld\+)?json/i.test(m[2] ?? "");
    out.push({ kind, json, openEnd, close: c ? openEnd + c.index : null });
    if (!c) break;
    re.lastIndex = openEnd + c.index + c[0].length;
  }
  return out;
}

/** The markup alone: comments, scripts and styles blanked out (same length, so indexes hold). */
function markupOnly(code: string, blocks: Block[]): string {
  let s = code.replace(/<!--[\s\S]*?-->/g, (x) => " ".repeat(x.length));
  for (const b of blocks) {
    const end = b.close ?? s.length;
    s = s.slice(0, b.openEnd) + " ".repeat(end - b.openEnd) + s.slice(end);
  }
  return s;
}

/** Tags that start but never reach their ">" (cut off by the next "<" or the end). */
function brokenTags(markup: string): { index: number; tag: string }[] {
  const out: { index: number; tag: string }[] = [];
  const re = /<\/?([a-zA-Z][\w-]*)(?:\s[^<>]*)?(?=<|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markup)))
    out.push({ index: m.index + m[0].length, tag: m[1]!.toLowerCase() });
  return out;
}

/** Open tracked elements left without their closing tag, outermost first. */
function unclosedTags(markup: string): string[] {
  const stack: string[] = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)\b[^<>]*?(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markup))) {
    const name = m[2]!.toLowerCase();
    if (!TRACKED.has(name)) continue;
    if (m[1]) {
      const at = stack.lastIndexOf(name);
      if (at >= 0) stack.length = at;
    } else if (!m[3]) stack.push(name);
  }
  return stack;
}

/** CSS braces left open (positive) or closed too often (negative). */
export function cssBalance(css: string): number {
  const s = css
    .replace(/\/\*[\s\S]*?(\*\/|$)/g, "")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
  let depth = 0;
  for (const ch of s) {
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
  }
  return depth;
}

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

/**
 * JavaScript brackets: the ones still open at the end (in order), or the first one that
 * closes nothing. Strings, template literals, comments and regular expressions are skipped.
 */
export function jsBrackets(js: string): { open: string[]; stray: string | null } {
  const stack: string[] = [];
  let i = 0;
  let prev = ""; // last significant character, to tell a regex from a division
  const n = js.length;
  while (i < n) {
    const ch = js[i]!;
    const next = js[i + 1];
    if (ch === "/" && next === "/") {
      while (i < n && js[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = js.indexOf("*/", i + 2);
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      i++;
      while (i < n && js[i] !== ch) {
        if (js[i] === "\\") i++;
        else if (ch !== "`" && js[i] === "\n") break;
        i++;
      }
      i++;
      prev = "a";
      continue;
    }
    if (ch === "/" && (prev === "" || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev))) {
      // A regular expression literal.
      i++;
      let inClass = false;
      while (i < n && js[i] !== "\n") {
        if (js[i] === "\\") i++;
        else if (js[i] === "[") inClass = true;
        else if (js[i] === "]") inClass = false;
        else if (js[i] === "/" && !inClass) break;
        i++;
      }
      i++;
      prev = "a";
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);
    else if (ch === ")" || ch === "]" || ch === "}") {
      if (PAIRS[stack[stack.length - 1] ?? ""] === ch) stack.pop();
      else return { open: stack, stray: ch };
    }
    if (!/\s/.test(ch)) prev = ch;
    i++;
  }
  return { open: stack, stray: null };
}

/** Every slip the guard can see, in the order a person would fix them. */
export function checkCode(code: string): GuardIssue[] {
  const issues: GuardIssue[] = [];
  const blocks = rawBlocks(code);
  for (const b of blocks) {
    if (b.close === null) {
      issues.push({
        code: b.kind === "script" ? "unclosedScript" : "unclosedStyle",
        detail: `<${b.kind}>`,
        fixable: true,
      });
      continue;
    }
    const body = code.slice(b.openEnd, b.close);
    if (b.kind === "style") {
      const d = cssBalance(body);
      if (d !== 0)
        issues.push({ code: "cssBraces", detail: d > 0 ? "{ … }" : "}", fixable: d > 0 });
    } else if (b.json) {
      if (body.trim()) {
        try {
          JSON.parse(body);
        } catch (e) {
          const fixed = body.replace(/,(\s*[}\]])/g, "$1");
          let fixable = false;
          try {
            JSON.parse(fixed);
            fixable = true;
          } catch {
            // not a trailing-comma slip
          }
          issues.push({
            code: "badJson",
            detail: e instanceof Error ? e.message.slice(0, 80) : "JSON",
            fixable,
          });
        }
      }
    } else {
      const r = jsBrackets(body);
      if (r.stray) issues.push({ code: "jsBrackets", detail: r.stray, fixable: false });
      else if (r.open.length)
        issues.push({ code: "jsBrackets", detail: r.open.join(" "), fixable: true });
    }
  }
  const markup = markupOnly(code, blocks);
  const broken = brokenTags(markup);
  if (broken.length)
    issues.push({ code: "brokenTag", detail: `<${broken[0]!.tag}`, fixable: true });
  const open = unclosedTags(markup);
  if (open.length)
    issues.push({
      code: "unclosedTag",
      detail: open.map((t) => `<${t}>`).join(" "),
      fixable: true,
    });
  return issues;
}

/** Where missing closing tags go: before </body> (or </html>), else at the end. */
function closingSpot(code: string, from = 0): number {
  const lower = code.toLowerCase();
  const body = lower.lastIndexOf("</body>");
  if (body >= from) return body;
  const html = lower.lastIndexOf("</html>");
  if (html >= from) return html;
  return code.length;
}

const insert = (s: string, at: number, text: string) => s.slice(0, at) + text + s.slice(at);

/** One round of fixes; `autoFix` repeats it until nothing more changes. */
function fixOnce(code: string): string {
  const blocks = rawBlocks(code);
  // 1. A <script> or <style> that never closes.
  const open = blocks.find((b) => b.close === null);
  if (open) {
    const at =
      open.kind === "style"
        ? (() => {
            const head = code.toLowerCase().indexOf("</head>", open.openEnd);
            return head >= 0 ? head : closingSpot(code, open.openEnd);
          })()
        : closingSpot(code, open.openEnd);
    return insert(code, at, `\n</${open.kind}>\n`);
  }
  // 2. Brackets inside scripts and styles, from the last block back so indexes hold.
  let out = code;
  for (const b of [...blocks].reverse()) {
    const body = out.slice(b.openEnd, b.close!);
    if (b.kind === "style") {
      const d = cssBalance(body);
      if (d > 0) out = insert(out, b.close!, `${"\n}".repeat(d)}\n`);
    } else if (b.json) {
      const fixed = body.replace(/,(\s*[}\]])/g, "$1");
      if (fixed !== body) out = out.slice(0, b.openEnd) + fixed + out.slice(b.close!);
    } else {
      const r = jsBrackets(body);
      if (!r.stray && r.open.length) {
        const closers = [...r.open]
          .reverse()
          .map((c) => PAIRS[c])
          .join("");
        out = insert(out, b.close!, `\n${closers}\n`);
      }
    }
  }
  if (out !== code) return out;
  // 3. A tag cut off before its ">".
  const markup = markupOnly(code, blocks);
  const broken = brokenTags(markup);
  if (broken.length) {
    let fixed = code;
    for (const b of [...broken].reverse()) fixed = insert(fixed, b.index, ">");
    return fixed;
  }
  // 4. Elements left open.
  const stack = unclosedTags(markup);
  if (stack.length) {
    const closers = [...stack]
      .reverse()
      .map((t) => `</${t}>`)
      .join("");
    return insert(code, closingSpot(code), `${closers}\n`);
  }
  return code;
}

/** Fixes the common slips; anything it cannot fix safely is left as it was. */
export function autoFix(code: string): string {
  let cur = code;
  for (let i = 0; i < 6; i++) {
    const next = fixOnce(cur);
    if (next === cur) break;
    cur = next;
  }
  return cur;
}
