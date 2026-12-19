// A small syntax highlighter for the code pane: HTML (with its <style> and <script>), CSS and
// JavaScript. It only colours text; joining the tokens always gives back the exact code.

export type TokenKind =
  | "plain"
  | "com"
  | "str"
  | "kw"
  | "num"
  | "tag"
  | "attr"
  | "prop"
  | "fn"
  | "punct";
export type Token = { k: TokenKind; v: string };

const JS_KW =
  /^(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|void|delete|yield|super|static|get|set)$/;

function push(out: Token[], k: TokenKind, v: string) {
  if (!v) return;
  const last = out[out.length - 1];
  if (last && last.k === k) last.v += v;
  else out.push({ k, v });
}

/** Runs a sticky regex of alternatives over `code`; `kind` names each alternative's group. */
function scan(
  code: string,
  re: RegExp,
  kinds: (TokenKind | ((m: string) => TokenKind))[],
  out: Token[],
) {
  let last = 0;
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[0] === "") {
      re.lastIndex++;
      continue;
    }
    push(out, "plain", code.slice(last, m.index));
    const g = m.slice(1).findIndex((x) => x !== undefined);
    const kind = kinds[g] ?? "plain";
    push(out, typeof kind === "function" ? kind(m[0]) : kind, m[0]);
    last = m.index + m[0].length;
  }
  push(out, "plain", code.slice(last));
}

export function highlightJs(code: string, out: Token[] = []): Token[] {
  const re =
    /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b|\b0x[\da-f]+\b)|([A-Za-z_$][\w$]*(?=\s*\())|([A-Za-z_$][\w$]*)|([{}()[\];,.])/gi;
  scan(
    code,
    re,
    [
      "com",
      "str",
      "num",
      (w) => (JS_KW.test(w) ? "kw" : "fn"),
      (w) => (JS_KW.test(w) ? "kw" : "plain"),
      "punct",
    ],
    out,
  );
  return out;
}

export function highlightCss(code: string, out: Token[] = []): Token[] {
  const re =
    /(\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(@[\w-]+)|([\w-]+(?=\s*:[^:{};]*[;}]))|(#[\da-f]{3,8}\b|-?\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|dvh|%|s|ms|deg|fr)?\b)|([{}();:,])/gi;
  scan(code, re, ["com", "str", "kw", "prop", "num", "punct"], out);
  return out;
}

function highlightTag(tag: string, out: Token[]) {
  const m = /^(<\/?)([\w-]+)([\s\S]*?)(\/?>)?$/.exec(tag);
  if (!m) return push(out, "tag", tag);
  push(out, "tag", m[1]! + m[2]!);
  scan(m[3] ?? "", /("[^"]*"?|'[^']*'?)|([\w:@.-]+)/g, ["str", "attr"], out);
  push(out, "tag", m[4] ?? "");
}

export function highlightHtml(code: string, out: Token[] = []): Token[] {
  const re = /<!--[\s\S]*?(?:-->|$)|<(script|style)\b[^>]*>|<\/?[a-zA-Z][^<>]*>?/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    push(out, "plain", code.slice(last, m.index));
    const text = m[0];
    if (text.startsWith("<!--")) {
      push(out, "com", text);
      last = m.index + text.length;
      continue;
    }
    highlightTag(text, out);
    last = m.index + text.length;
    if (m[1]) {
      // The body of a <script> or <style>, up to its closing tag.
      const kind = m[1].toLowerCase();
      const close = new RegExp(`</${kind}\\s*>`, "i").exec(code.slice(last));
      const end = close ? last + close.index : code.length;
      const body = code.slice(last, end);
      if (kind === "style") highlightCss(body, out);
      else if (/application\/(?:ld\+)?json|text\/template/i.test(text)) push(out, "str", body);
      else highlightJs(body, out);
      last = end;
      re.lastIndex = end;
    }
  }
  push(out, "plain", code.slice(last));
  return out;
}

export function highlight(code: string, lang: "html" | "css" | "js"): Token[] {
  return lang === "css"
    ? highlightCss(code)
    : lang === "js"
      ? highlightJs(code)
      : highlightHtml(code);
}

export const TOKEN_CLASS: Record<TokenKind, string> = {
  plain: "",
  com: "text-white/35 italic",
  str: "text-emerald-300",
  kw: "text-fuchsia-300",
  num: "text-amber-300",
  tag: "text-cyan-300",
  attr: "text-purple-300",
  prop: "text-sky-300",
  fn: "text-yellow-200",
  punct: "text-purple-200/60",
};
