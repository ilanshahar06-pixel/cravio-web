import { useEffect, useRef, useState, type ReactNode } from "react";
import { PenLine, Sparkles, Square } from "lucide-react";
import { nextFold, type FoldState } from "@/lib/composer-visibility";
import Markdown from "@/components/advisory/Markdown";
import { BuildOfferCard } from "@/components/advisory/BuildOfferCard";
import { BuildLearnCard, useBuildLearn } from "@/components/builder/BuildLearnCard";
import { isBuildSummary } from "@/lib/build-learn";
import { extractBuildOffer } from "@/lib/build-offer";
import { AssistantActions, UserActions } from "@/components/advisory/MessageActions";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import { messageKey, quoteFor, readFeedback, toggleFeedback, writeFeedback, type Feedback } from "@/lib/quick/messages";
import { readAt } from "@/lib/message-time";
import type { Lang } from "@/lib/i18n";
import { splitCopy } from "@/lib/split/copy";
import { ShowMore } from "@/components/ui/ShowMore";
import { ChatTimelineNav, MESSAGE_INDEX_ATTR } from "@/components/ChatTimelineNav";
import { VideoCard } from "@/components/chat/VideoCard";
import { SentImages } from "@/components/chat/SentImages";
import { readChatFiles, readChatImages, type ChatFile, type ChatImage } from "@/lib/chat-images";
import { FileKindIcon } from "@/components/Composer";
import { fileLabel } from "@/lib/file-tile";
import { localized } from "@/lib/langs";
import { useUiPrefs } from "@/lib/ui-prefs";
import { FOLLOW_UP_COPY, followUpIdeas } from "@/lib/follow-ups";

const FOLD_COPY: Record<Lang, { write: string; stop: string }> = localized({
  he: { write: "המשך לכתוב", stop: "עצור" },
  en: { write: "Write", stop: "Stop" },
  ar: { write: "اكتب", stop: "إيقاف" },
  ru: { write: "Написать", stop: "Стоп" },
  es: { write: "Escribir", stop: "Detener" },
});

export type StreamMsg = {
  role: "user" | "assistant";
  content: string;
  meta?: { ms?: number; credits?: number };
  /** Pictures sent with this request (small copies). */
  images?: ChatImage[];
  files?: ChatFile[];
  /** An answer still being written: it gets its actions once it is complete. */
  pending?: boolean;
  /** When the message was saved (ISO), for "Today at 5:25 PM". */
  at?: string;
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
    .map((m) => {
      const images = m.role === "user" ? readChatImages(m) : [];
      const files = m.role === "user" ? readChatFiles(m) : [];
      const at = readAt((m as { at?: unknown }).at);
      return {
        role: m.role,
        content: m.content,
        ...(at ? { at } : {}),
        ...(m.meta ? { meta: m.meta } : {}),
        ...(images.length ? { images } : {}),
        ...(files.length ? { files } : {}),
      };
    });
  if (msgs.length) return msgs;
  // Chats not saved: the prompts alone still tell the story of the creation.
  return (Array.isArray(history) ? history : []).flatMap((h): StreamMsg[] => {
    const prompt = h && typeof h === "object" ? (h as { prompt?: unknown }).prompt : null;
    if (typeof prompt !== "string" || !prompt.trim()) return [];
    const at = readAt((h as { at?: unknown }).at);
    return [{ role: "user", content: prompt, ...(at ? { at } : {}) }];
  });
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
  onStop,
  runningImages,
  onReuseImage,
  onBuildOffer,
  learnCode,
  progress,
}: {
  /** The build's progress card, shown under the request it belongs to (the newest one). */
  progress?: ReactNode;
  /** The creation's code, for the Build & Learn card under the latest answer (when it is on). */
  learnCode?: string;
  /** Starts a build from the advisor's "Build this now" offer. */
  onBuildOffer?: (prompt: string) => void;
  /** Pictures sent with the request being built now. */
  runningImages?: ChatImage[];
  /** Puts a sent picture back on the prompt bar. */
  onReuseImage?: (img: ChatImage) => void;
  /** Stops the build; reachable even while the prompt bar is folded away. */
  onStop?: () => void;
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
  const lastAssistant = messages.map((m) => m.role).lastIndexOf("assistant");
  // Build & Learn sits under the latest build summary, even when the playtest report follows it.
  const lastSummary = messages.map((m) => m.role === "assistant" && !m.pending && isBuildSummary(m.content)).lastIndexOf(true);
  const learnOn = useBuildLearn();
  const { followUps } = useUiPrefs();
  const c = splitCopy(lang);
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.en;
  // 👍/👎 on Cravio's answers, kept on this device.
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  useEffect(() => {
    setFeedback(readFeedback(typeof localStorage === "undefined" ? null : localStorage, projectId));
  }, [projectId]);
  const giveFeedback = (key: string, f: Feedback) =>
    setFeedback((cur) => {
      const next = toggleFeedback(cur, key, f);
      writeFeedback(typeof localStorage === "undefined" ? null : localStorage, projectId, next);
      return next;
    });
  const scrollRef = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const fc = FOLD_COPY[lang] ?? FOLD_COPY.en;
  // The prompt bar folds away while reading down a long stream and comes back on the way up,
  // at the newest message, or on a tap. It stays mounted, so the draft is never lost.
  const footerRef = useRef<HTMLDivElement>(null);
  const [fold, setFold] = useState<FoldState>({ hidden: false, run: 0 });
  const lastTop = useRef(0);
  const settleUntil = useRef(0);
  const typing = () => !!footerRef.current?.contains(document.activeElement);
  const reveal = (focus: boolean) => {
    settleUntil.current = performance.now() + 400;
    setFold({ hidden: false, run: 0 });
    if (focus) {
      requestAnimationFrame(() =>
        footerRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus(),
      );
    }
  };
  const showRunning =
    !!running &&
    !(messages.at(-1)?.role === "user" && messages.at(-1)?.content.trim() === running.trim());
  // The progress card sits under the newest request: the one being built, else the last one sent.
  const lastUser = messages.map((m) => m.role).lastIndexOf("user");
  const progressAfter = progress && !showRunning ? lastUser : -2;

  // Follows the newest message unless the person scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, running]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* The stream and its timeline: the timeline sits at the side and jumps between requests. */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            const top = el.scrollTop;
            // The bar's own resize moves the stream a little: let that settle before reading again.
            if (performance.now() >= settleUntil.current) {
              setFold((f) => {
                const n = nextFold(
                  f,
                  {
                    top,
                    lastTop: lastTop.current,
                    scrollHeight: el.scrollHeight,
                    clientHeight: el.clientHeight,
                  },
                  typing(),
                );
                if (n.hidden !== f.hidden) settleUntil.current = performance.now() + 400;
                return n.hidden === f.hidden && n.run === f.run ? f : n;
              });
            }
            lastTop.current = top;
          }}
          className={`min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4 ${messages.length > 1 ? "sm:ps-12" : ""}`}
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
              <div
                key={i}
                {...{ [MESSAGE_INDEX_ATTR]: i }}
                className="group flex scroll-mt-3 flex-col items-end gap-1.5"
              >
                {m.files && <SentFiles files={m.files} />}
                {m.images && (
                  <SentImages
                    images={m.images}
                    lang={lang}
                    {...(onReuseImage ? { onReuse: onReuseImage } : {})}
                  />
                )}
                <div
                  dir="auto"
                  className="max-w-[88%] whitespace-pre-wrap rounded-3xl rounded-ee-md border border-white/10 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 px-4 py-2.5 text-[14.5px] leading-7 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
                >
                  <ShowMore>{m.content}</ShowMore>
                </div>
                <UserActions
                  lang={lang}
                  content={m.content}
                  {...(m.at ? { at: m.at } : {})}
                  index={i}
                  projectId={projectId}
                  onEdit={() => onEditPrompt(m.content)}
                  {...(onRetryPrompt ? { onRetry: () => onRetryPrompt(m.content) } : {})}
                />
                {i === progressAfter && <div className="mt-1 w-full self-stretch">{progress}</div>}
              </div>
            ) : (
              <div key={i} {...{ [MESSAGE_INDEX_ATTR]: i }} className="flex scroll-mt-3 gap-3">
                <span className="home-send mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-xl">
                  <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />
                </span>
                <div className="min-w-0 flex-1 text-[14.5px]">
                  {/* Cravio's answers are always shown in full; an offered build becomes a card. */}
                  {(() => {
                    const { content, offer } = extractBuildOffer(m.content);
                    return (
                      <>
                        <Markdown source={content} copyLabel={copy.copy} copiedLabel={copy.copied} />
                        {offer && !m.pending && onBuildOffer && i === lastAssistant && (
                          <BuildOfferCard lang={lang} prompt={offer} onBuild={onBuildOffer} disabled={running !== null} />
                        )}
                        {learnOn && learnCode && !offer && !m.pending && running === null && i === lastSummary && (
                          <BuildLearnCard lang={lang} code={learnCode} summary={content} onTry={onEditPrompt} />
                        )}
                        {followUps && learnCode && !offer && !m.pending && running === null && i === lastSummary && (
                          <FollowUpChips lang={lang} code={learnCode} onPick={onEditPrompt} />
                        )}
                      </>
                    );
                  })()}
                  {/* Quote, copy and details only once the answer is complete. */}
                  {!m.pending && m.content.trim() !== "" && m.content.trim() !== "…" && (
                    <AssistantActions
                      lang={lang}
                      content={extractBuildOffer(m.content).content}
                      {...(m.meta ? { meta: m.meta } : {})}
                      {...(m.at ? { at: m.at } : {})}
                      index={i}
                      projectId={projectId}
                      {...(feedback[messageKey(i, m.content)] ? { feedback: feedback[messageKey(i, m.content)] } : {})}
                      onFeedback={(f) => giveFeedback(messageKey(i, m.content), f)}
                      onQuote={() => onQuote(quoteFor(m.content))}
                    />
                  )}
                </div>
              </div>
            ),
          )}
          {showRunning && (
            <div className="flex flex-col items-end gap-1.5">
              {runningImages && runningImages.length > 0 && (
                <SentImages
                  images={runningImages}
                  lang={lang}
                  {...(onReuseImage ? { onReuse: onReuseImage } : {})}
                />
              )}
              <div
                dir="auto"
                className="max-w-[88%] whitespace-pre-wrap rounded-3xl rounded-ee-md border border-white/10 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 px-4 py-2.5 text-[14.5px] leading-7 text-white"
              >
                <ShowMore watch={running}>{running}</ShowMore>
              </div>
            </div>
          )}
          {showRunning && progress && <div className="w-full">{progress}</div>}
          {progress && !showRunning && lastUser === -1 && progress}
          {running !== null && thinking}
        </div>
        {messages.length > 1 && (
          <ChatTimelineNav
            variant="panel"
            messages={messages}
            containerRef={scrollRef}
            scrollRef={scrollRef}
            className="start-0"
          />
        )}
      </div>
      <div
        className={`grid shrink-0 transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${fold.hidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
        aria-hidden={fold.hidden || undefined}
        inert={fold.hidden || undefined}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            ref={footerRef}
            onFocusCapture={() => fold.hidden && reveal(false)}
            className="border-t border-white/[.07] p-2 sm:p-3"
          >
            {footer}
          </div>
        </div>
      </div>
      {fold.hidden && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-white/[.07] px-2 py-2 animate-in fade-in-0 slide-in-from-bottom-1">
          <button
            type="button"
            onClick={() => reveal(true)}
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-background/80 px-4 text-sm text-white/70 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl transition hover:text-white"
          >
            <PenLine className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" />
            <span className="truncate">{fc.write}</span>
          </button>
          {running !== null && onStop && (
            <button
              type="button"
              onClick={onStop}
              aria-label={fc.stop}
              title={fc.stop}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-destructive/50 bg-destructive/15 text-destructive transition hover:bg-destructive/25"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** "What next?" ideas under the latest build summary. A tap puts the idea in the prompt box. */
function FollowUpChips({ lang, code, onPick }: { lang: Lang; code: string; onPick: (text: string) => void }) {
  const copy = FOLLOW_UP_COPY[lang] ?? FOLLOW_UP_COPY.en;
  return (
    <div className="mt-3" role="group" aria-label={copy.title}>
      <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{copy.title}</p>
      <div className="flex flex-wrap gap-1.5">
        {followUpIdeas(code, lang).map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            className="cravio-chip rounded-full border border-foreground/10 bg-foreground/[0.04] px-3 py-1.5 text-start text-xs font-medium text-foreground/80 transition hover:border-primary/50 hover:bg-primary/10 hover:text-foreground"
          >
            {idea}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Files sent with a request that are not pictures: small tiles with their type; the name on hover. */
function SentFiles({ files }: { files: ChatFile[] }) {
  return (
    <div className="flex max-w-[88%] flex-wrap justify-end gap-2">
      {files.map((f, i) => f.video ? <VideoCard key={`${f.name}-${i}`} id={f.video} name={f.name} /> : (
        <span
          key={`${f.name}-${i}`}
          title={f.name}
          className="flex h-12 max-w-[12rem] items-center gap-2 rounded-2xl border border-white/10 bg-background/70 px-2.5 text-xs text-foreground shadow-[0_0_20px_-8px_rgba(168,85,247,0.35)] backdrop-blur-xl"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
            <FileKindIcon name={f.name} mime={f.mime} className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium" dir="auto">{f.name}</span>
            <span className="block text-[10px] font-bold tracking-wide text-muted-foreground">{f.mime.startsWith("image/") ? "IMG" : fileLabel(f.name)}</span>
          </span>
        </span>
      ))}
    </div>
  );
}
