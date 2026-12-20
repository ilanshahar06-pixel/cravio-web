import { useEffect, useRef, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import Markdown from "@/components/advisory/Markdown";
import { AssistantActions, UserActions } from "@/components/advisory/MessageActions";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import { quoteFor } from "@/lib/quick/messages";
import type { Lang } from "@/lib/i18n";
import { splitCopy } from "@/lib/split/copy";
import { ShowMore } from "@/components/ui/ShowMore";

export type StreamMsg = {
  role: "user" | "assistant";
  content: string;
  meta?: { ms?: number; credits?: number };
};

/** The creation's conversation as stored, with anything malformed left out. */
export function readStream(chat: unknown, history: unknown): StreamMsg[] {
  const msgs = (Array.isArray(chat) ? chat : [])
    .filter(
      (m): m is StreamMsg =>
        !!m &&
        typeof m === "object" &&
        ((m as StreamMsg).role === "user" || (m as StreamMsg).role === "assistant") &&
        typeof (m as StreamMsg).content === "string" &&
        (m as StreamMsg).content.trim().length > 0,
    )
    .map((m) => ({ role: m.role, content: m.content, ...(m.meta ? { meta: m.meta } : {}) }));
  if (msgs.length) return msgs;
  // Chats not saved: the prompts alone still tell the story of the creation.
  return (Array.isArray(history) ? history : [])
    .map((h) => (h && typeof h === "object" ? (h as { prompt?: unknown }).prompt : null))
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((content) => ({ role: "user" as const, content }));
}

/**
 * The build stream: every request and Cravio's answer, the build running now, and the pinned
 * prompt bar under it (the one place to write in the builder).
 */
export function BuildStream({
  lang,
  messages,
  running,
  projectId,
  footer,
  onEditPrompt,
  onRetryPrompt,
  onQuote,
  thinking,
}: {
  /** The live "Thinking…" block for the build in progress. */
  thinking?: ReactNode;
  lang: Lang;
  messages: StreamMsg[];
  /** The request being built right now, if any. */
  running: string | null;
  projectId: string;
  /** The prompt bar and its status rows. */
  footer: ReactNode;
  onEditPrompt: (text: string) => void;
  onRetryPrompt?: (text: string) => void;
  onQuote: (text: string) => void;
}) {
  const c = splitCopy(lang);
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.en;
  const scrollRef = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const showRunning =
    !!running &&
    !(messages.at(-1)?.role === "user" && messages.at(-1)?.content.trim() === running.trim());

  // Follows the newest message unless the person scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, running]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
        aria-live="polite"
        aria-label={c.streamTitle}
      >
        {messages.length === 0 && running === null && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
            <span className="home-send grid h-11 w-11 place-items-center rounded-2xl">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </span>
            <p className="max-w-xs text-sm leading-6 text-white/60">{c.streamEmpty}</p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="group flex flex-col items-end gap-1.5">
              <div
                dir="auto"
                className="max-w-[88%] whitespace-pre-wrap rounded-3xl rounded-ee-md border border-white/10 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 px-4 py-2.5 text-[14.5px] leading-7 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
              >
                <ShowMore>{m.content}</ShowMore>
              </div>
              <UserActions
                lang={lang}
                onEdit={() => onEditPrompt(m.content)}
                {...(onRetryPrompt ? { onRetry: () => onRetryPrompt(m.content) } : {})}
              />
            </div>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="home-send mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-xl">
                <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />
              </span>
              <div className="min-w-0 flex-1 text-[14.5px]">
                <ShowMore lines={i === messages.length - 1 ? 12 : 4}>
                  <Markdown source={m.content} copyLabel={copy.copy} copiedLabel={copy.copied} />
                </ShowMore>
                <AssistantActions
                  lang={lang}
                  content={m.content}
                  {...(m.meta ? { meta: m.meta } : {})}
                  index={i}
                  projectId={projectId}
                  onQuote={() => onQuote(quoteFor(m.content))}
                />
              </div>
            </div>
          ),
        )}
        {showRunning && (
          <div className="flex flex-col items-end">
            <div
              dir="auto"
              className="max-w-[88%] whitespace-pre-wrap rounded-3xl rounded-ee-md border border-white/10 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 px-4 py-2.5 text-[14.5px] leading-7 text-white"
            >
              {running}
            </div>
          </div>
        )}
        {running !== null && thinking}
        {running !== null && !thinking && (
          <div className="flex items-center gap-3 text-sm text-white/60">
            <span className="home-send grid h-7 w-7 shrink-0 place-items-center rounded-xl">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary-foreground" />
            </span>
            {c.building}
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-white/[.07] p-2 sm:p-3">{footer}</div>
    </div>
  );
}
