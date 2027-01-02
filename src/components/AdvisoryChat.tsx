import { useEffect, useMemo, useRef, useState } from "react";
import { limitText } from "@/lib/ai-limits";
import { uploadErrorText } from "@/lib/chat-uploads";
import { DropOverlay } from "@/components/DropOverlay";
import { RotateCcw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { AssistantActions, UserActions } from "@/components/advisory/MessageActions";
import { quickCopy } from "@/lib/quick/copy";
import { messageKey, quoteFor, readFeedback, readMessageHash, toggleFeedback, writeFeedback, type Feedback } from "@/lib/quick/messages";
import Markdown from "@/components/advisory/Markdown";
import { BuildOfferCard } from "@/components/advisory/BuildOfferCard";
import { extractBuildOffer } from "@/lib/build-offer";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import {
  AttachmentView,
  useAdvisoryAttachments,
} from "@/components/advisory/attachments";
import { Composer } from "@/components/Composer";
import { ChatJumpButton, useChatScroll } from "@/hooks/useChatScroll";
import { ChatTimelineNav, MESSAGE_INDEX_ATTR } from "@/components/ChatTimelineNav";
import { MAX_ADVISORY_MESSAGE_CHARS, type AdvisoryMsg } from "@/lib/advisory-chat";
import {
  clearAdvisoryError,
  onAdvisoryFinished,
  projectAdvisoryKey,
  startProjectAdvisory,
  useProjectAdvisoryJob,
} from "@/lib/background-jobs";

/**
 * The builder's advisory panel: the creation's conversation. It shows what the person asked to
 * build with Cravio's answers, and lets them ask questions (with files) about the creation.
 */
export function AdvisoryChat({
  projectId,
  onClose,
  initialMessages,
  onQuote,
  onEditPrompt,
  onRetryPrompt,
  inline = false,
  onBuildOffer,
}: {
  /** Starts a build from the advisor's "Build this now" offer. */
  onBuildOffer?: (prompt: string) => void;
  /** Inside a pane of the builder (split view or a phone tab) instead of a side sheet. */
  inline?: boolean;
  projectId: string;
  onClose: () => void;
  initialMessages?: AdvisoryMsg[];
  /** Puts an answer, quoted, into the builder's prompt bar. */
  onQuote?: (text: string) => void;
  /** Puts one of the person's prompts back into the builder's prompt bar. */
  onEditPrompt?: (text: string) => void;
  /** Runs one of the person's prompts again. */
  onRetryPrompt?: (text: string) => void;
}) {
  const { lang, dir } = useI18n();
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.en;
  const [saved, setSaved] = useState<AdvisoryMsg[]>(() => initialMessages ?? []);
  const [input, setInput] = useState("");
  // Answers are written by the background job store, so they go on when the panel is closed.
  const job = useProjectAdvisoryJob(projectId);
  const loading = job?.status === "running";
  const failed = job?.status === "error";
  const msgs: AdvisoryMsg[] = useMemo(
    () =>
      job?.status === "running" || job?.status === "error"
        ? job.reply
          ? [...job.history, { role: "assistant" as const, content: job.reply }]
          : job.history
        : saved,
    [job, saved],
  );
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  useEffect(() => setFeedback(readFeedback(window.localStorage, projectId)), [projectId]);
  const giveFeedback = (key: string, value: Feedback) => {
    setFeedback((cur) => {
      const next = toggleFeedback(cur, key, value);
      writeFeedback(window.localStorage, projectId, next);
      if (next[key]) toast(quickCopy(lang).msg.thanks, { duration: 1400 });
      return next;
    });
  };
  // A copied message link (#msg-N) scrolls to that message.
  useEffect(() => {
    const n = readMessageHash(window.location.hash);
    if (n === null) return;
    const id = setTimeout(() => {
      const el = scrollRef.current?.querySelector<HTMLElement>(`[${MESSAGE_INDEX_ATTR}="${n}"]`);
      el?.scrollIntoView({ block: "center" });
      el?.classList.add("msg-flash");
    }, 350);
    return () => clearTimeout(id);
  }, []);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const files = useAdvisoryAttachments(copy, () => true);

  // A build that finishes while the panel is open adds its request and answer here too.
  const savedCount = initialMessages?.length ?? 0;
  useEffect(() => {
    if (!initialMessages) return;
    setSaved((current) => (initialMessages.length > current.length ? initialMessages : current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedCount]);

  // Escape closes. onClose is read from a ref so a new function from the parent on each render doesn't re-run this.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (inline) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inline]);

  // Follow the person's messages; a new answer opens at its first line; reading further up is never interrupted.
  const { jump, jumpTo } = useChatScroll({
    scrollRef,
    endRef,
    listRef: scrollRef,
    shape: { count: msgs.length, lastRole: msgs.at(-1)?.role ?? null, loading },
  });

  // A finished answer (even one finished while the panel was closed) joins the conversation.
  useEffect(
    () =>
      onAdvisoryFinished((key, finished) => {
        if (key === projectAdvisoryKey(projectId)) setSaved(finished);
      }),
    [projectId],
  );

  function request(history: AdvisoryMsg[]) {
    clearAdvisoryError(projectAdvisoryKey(projectId));
    startProjectAdvisory(projectId, history);
  }

  function send() {
    const text = input.trim().slice(0, MAX_ADVISORY_MESSAGE_CHARS);
    if ((!text && files.pending.length === 0) || loading || files.reading > 0) return;
    const userMsg: AdvisoryMsg =
      files.pending.length > 0
        ? { role: "user", content: text, files: files.pending }
        : { role: "user", content: text };
    const next: AdvisoryMsg[] = [...msgs, userMsg];
    setSaved(next);
    setInput("");
    files.clear();
    request(next);
  }

  return (
    <div
      dir={dir}
      lang={lang}
      role={inline ? "region" : "dialog"}
      aria-label={copy.projectTitle}
      className={
        inline
          ? "flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d0914]/90 text-foreground backdrop-blur-xl"
          : "fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col border-s border-border bg-popover/95 text-foreground shadow-2xl backdrop-blur-2xl"
      }
      {...files.dropProps}
    >
      <DropOverlay show={files.dragging} />
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="home-send grid h-8 w-8 place-items-center rounded-xl">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </span>
          {copy.projectTitle}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <div
          ref={scrollRef}
          className={`min-h-0 flex-1 space-y-5 overflow-y-auto p-4 ${msgs.length > 1 ? "md:ps-12" : ""}`}
          aria-live="polite"
        >
          {msgs.length === 0 && (
            <div className="flex gap-3">
              <span className="home-send mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl">
                <Sparkles className="h-4 w-4 text-primary-foreground" />
              </span>
              <p className="pt-1 text-[15px] leading-7 text-foreground/85">{copy.projectWelcome}</p>
            </div>
          )}

          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div
                key={i}
                {...{ [MESSAGE_INDEX_ATTR]: i }}
                className="group flex scroll-mt-3 flex-col items-end gap-1.5"
              >
                {m.files && m.files.length > 0 && (
                  <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
                    {m.files.map((f, j) => (
                      <AttachmentView key={j} file={f} />
                    ))}
                  </div>
                )}
                {m.content && (
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-ee-md bg-primary/90 px-4 py-2.5 text-[15px] leading-7 text-primary-foreground">
                    {m.content}
                  </div>
                )}
                {m.content && (
                  <UserActions
                    lang={lang}
                    content={m.content}
                    index={i}
                    {...(projectId ? { projectId } : {})}
                    {...(onEditPrompt ? { onEdit: () => onEditPrompt(m.content) } : {})}
                    {...(onRetryPrompt && !loading ? { onRetry: () => onRetryPrompt(m.content) } : {})}
                  />
                )}
              </div>
            ) : (
              <div key={i} {...{ [MESSAGE_INDEX_ATTR]: i }} className="flex scroll-mt-3 gap-3">
                <span className="home-send mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl">
                  <Sparkles className="h-4 w-4 text-primary-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  {(() => {
                    const { content, offer } = extractBuildOffer(m.content);
                    return (
                      <>
                        <Markdown source={content} copyLabel={copy.copy} copiedLabel={copy.copied} />
                        {offer && onBuildOffer && !(loading && i === msgs.length - 1) && (
                          <BuildOfferCard lang={lang} prompt={offer} onBuild={onBuildOffer} />
                        )}
                      </>
                    );
                  })()}
                  {!(loading && i === msgs.length - 1) && (
                    <AssistantActions
                      lang={lang}
                      content={extractBuildOffer(m.content).content}
                      {...(m.meta ? { meta: m.meta } : {})}
                      index={i}
                      projectId={projectId}
                      {...(feedback[messageKey(i, m.content)] ? { feedback: feedback[messageKey(i, m.content)] } : {})}
                      onFeedback={(f) => giveFeedback(messageKey(i, m.content), f)}
                      {...(onQuote ? { onQuote: () => onQuote(quoteFor(m.content)) } : {})}
                    />
                  )}
                </div>
              </div>
            ),
          )}

          {loading && msgs.at(-1)?.role !== "assistant" && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="home-send grid h-8 w-8 shrink-0 place-items-center rounded-xl">
                <Sparkles className="h-4 w-4 animate-pulse text-primary-foreground" />
              </span>
              <span className="flex items-center gap-1" aria-label={copy.thinking}>
                <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
              </span>
              {copy.thinking}
            </div>
          )}

          {failed && !loading && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
              <span>{limitText(job?.error, lang) ?? uploadErrorText(job?.error, lang) ?? copy.error}</span>
              <button
                type="button"
                onClick={() => request(msgs)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-medium transition hover:bg-secondary"
              >
                <RotateCcw className="h-4 w-4" />
                {copy.retry}
              </button>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <ChatTimelineNav
          variant="panel"
          messages={msgs}
          containerRef={scrollRef}
          scrollRef={scrollRef}
          className="start-0 md:start-2"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <ChatJumpButton jump={jump} onJump={jumpTo} lang={lang} className="pointer-events-auto" />
        </div>
      </div>

      <div className="p-3">
        {files.input}
        <Composer
          compact
          autoFocus
          value={input}
          onChange={setInput}
          onSubmit={send}
          canSend={
            !loading && files.reading === 0 && (input.trim().length > 0 || files.pending.length > 0)
          }
          busy={loading}
          placeholders={[copy.placeholder]}
          maxLength={MAX_ADVISORY_MESSAGE_CHARS}
          onAttach={files.pick}
          onAttachFiles={files.add}
          attachAccept={files.accept}
          onPaste={files.onPaste}
          files={files.chips}
        />
      </div>
    </div>
  );
}
