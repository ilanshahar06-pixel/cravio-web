import { Fragment, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

/**
 * A small, dependency-free Markdown renderer for advisor replies.
 *
 * Supports: # / ## / ### headings, paragraphs, - / * bullet lists,
 * 1. numbered lists, > quotes, --- rules, ``` fenced code (with copy button),
 * and inline **bold**, *italic*, `code`, [links](https://…).
 *
 * It builds React elements only (no innerHTML), so model output can't inject
 * markup. An unclosed ``` fence is treated as code to the end, which keeps
 * the layout stable while a reply is still streaming.
 */
export default function Markdown({
  source,
  copyLabel,
  copiedLabel,
}: {
  source: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  return (
    <div className="space-y-3.5 text-[15px] leading-7 text-white/85">
      {parseBlocks(source).map((block, i) => (
        <Fragment key={i}>{renderBlock(block, copyLabel, copiedLabel)}</Fragment>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Block parsing                                                      */
/* ------------------------------------------------------------------ */

type Block =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; lang: string; code: string }
  | { kind: "rule" };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code
    const fence = line.match(/^\s*```\s*([\w+-]*)\s*$/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++; // skip closing fence (or run past the end while streaming)
      blocks.push({ kind: "code", lang: fence[1], code: code.join("\n") });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length as 1 | 2 | 3, text: heading[2] });
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ kind: "rule" });
      i++;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i]))
        quote.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ kind: "quote", text: quote.join(" ") });
      continue;
    }

    const bullet = /^\s*[-*•]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const pattern = ordered ? numbered : bullet;
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i]))
        items.push(lines[i++].replace(pattern, ""));
      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    // Paragraph: consecutive plain lines
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s|^\s*```|^\s*>|^\s*[-*•]\s+|^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      para.push(lines[i++]);
    }
    blocks.push({ kind: "paragraph", text: para.join(" ") });
  }

  return blocks;
}

function renderBlock(block: Block, copyLabel: string, copiedLabel: string): ReactNode {
  switch (block.kind) {
    case "heading": {
      const styles = {
        1: "text-xl font-bold text-white",
        2: "text-lg font-bold text-white",
        3: "text-base font-semibold text-purple-100",
      } as const;
      const Tag = `h${block.level + 1}` as "h2" | "h3" | "h4";
      return <Tag className={`${styles[block.level]} pt-1`}>{renderInline(block.text)}</Tag>;
    }
    case "paragraph":
      return <p>{renderInline(block.text)}</p>;
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          className={`space-y-1.5 ps-6 ${block.ordered ? "list-decimal" : "list-disc"} marker:text-purple-400`}
        >
          {block.items.map((item, i) => (
            <li key={i} className="ps-1">
              {renderInline(item)}
            </li>
          ))}
        </Tag>
      );
    }
    case "quote":
      return (
        <blockquote className="rounded-e-xl border-s-2 border-purple-400/70 bg-purple-500/[0.07] px-4 py-2.5 text-white/75">
          {renderInline(block.text)}
        </blockquote>
      );
    case "rule":
      return <hr className="border-white/10" />;
    case "code":
      return (
        <CodeBlock
          lang={block.lang}
          code={block.code}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
        />
      );
  }
}

/* ------------------------------------------------------------------ */
/*  Inline formatting                                                  */
/* ------------------------------------------------------------------ */

const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\((https?:\/\/[^)\s]+)\))/g;

function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  INLINE.lastIndex = 0;

  while ((match = INLINE.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [token] = match;
    const key = match.index;

    if (match[1]) {
      out.push(
        <code
          key={key}
          dir="ltr"
          className="rounded-md border border-white/10 bg-white/[0.07] px-1.5 py-0.5 font-mono text-[0.85em] text-fuchsia-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (match[2]) {
      out.push(
        <strong key={key} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (match[3]) {
      out.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else if (match[4]) {
      const label = token.slice(1, token.indexOf("]"));
      out.push(
        <a
          key={key}
          href={match[5]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-purple-700 dark:text-purple-300 underline decoration-purple-400/40 underline-offset-4 hover:text-purple-200"
        >
          {label}
        </a>,
      );
    }
    last = match.index + token.length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ------------------------------------------------------------------ */
/*  Code block with copy button                                        */
/* ------------------------------------------------------------------ */

function CodeBlock({
  lang,
  code,
  copyLabel,
  copiedLabel,
}: {
  lang: string;
  code: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked (e.g. insecure context): leave the button as is */
    }
  };

  return (
    <div
      dir="ltr"
      className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0714]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.03] px-4 py-2">
        <span className="font-mono text-xs text-white/45">{lang || "code"}</span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-white/60 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-purple-50/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}
