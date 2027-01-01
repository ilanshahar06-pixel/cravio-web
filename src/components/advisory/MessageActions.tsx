import { useEffect, useRef, useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import {
  Clock,
  Coins,
  Copy,
  CornerUpLeft,
  Link2,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import { ReadAloudButton } from "@/components/ReadAloudButton";
import { useI18n } from "@/lib/i18n";
import { formatMessageTime } from "@/lib/message-time";
import { quickCopy } from "@/lib/quick/copy";
import { formatDuration, messageLink, type Feedback, type MessageMeta } from "@/lib/quick/messages";

/** The icon buttons of a message's action row. */
const icon =
  "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/50 outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-purple-400";

/** "Today at 5:25 PM", once a message has a saved time. */
function MessageTime({ at }: { at?: string }) {
  const { lang, locale } = useI18n();
  if (!at) return null;
  const text = formatMessageTime(at, new Date(), lang, locale);
  if (!text) return null;
  return (
    <time dateTime={at} className="px-1.5 text-xs text-white/40" title={new Date(at).toLocaleString(locale)}>
      {text}
    </time>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Under Cravio's answers: time, details (⋯), copy, read aloud, 👎, 👍 and reply. */
export function AssistantActions({
  lang,
  content,
  meta,
  at,
  index,
  projectId,
  feedback,
  onFeedback,
  onQuote,
}: {
  lang: string;
  content: string;
  meta?: MessageMeta;
  /** When the answer was saved. */
  at?: string;
  index: number;
  projectId?: string;
  feedback?: Feedback;
  onFeedback?: (f: Feedback) => void;
  onQuote?: () => void;
}) {
  const c = quickCopy(lang).msg;
  const [details, setDetails] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!details) return;
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setDetails(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDetails(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [details]);
  const duration = formatDuration(meta?.ms);
  const credits =
    meta?.credits === undefined
      ? meta
        ? c.free
        : c.unknown
      : meta.credits === 0
        ? c.free
        : String(meta.credits);
  const glow = "bg-purple-500/20 !text-purple-200 shadow-[0_0_12px_rgba(168,85,247,.55)]";

  return (
    <div
      ref={boxRef}
      className="relative mt-1.5 flex flex-wrap items-center gap-0.5"
      role="toolbar"
      aria-label={c.details}
    >
      <MessageTime at={at} />
      <button
        type="button"
        className={`${icon} ${details ? "bg-white/10 text-white" : ""}`}
        title={c.details}
        aria-label={c.details}
        aria-expanded={details}
        onClick={() => setDetails((d) => !d)}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        className={icon}
        title={c.copy}
        aria-label={c.copy}
        onClick={async () => {
          if (await copyText(content)) toast.success(c.copied, { duration: 1200 });
        }}
      >
        <Copy className="h-4 w-4" aria-hidden />
      </button>
      <ReadAloudButton content={content} className={icon} />
      {onFeedback && (
        <>
          <button
            type="button"
            className={`${icon} ${feedback === "down" ? glow : ""}`}
            aria-pressed={feedback === "down"}
            aria-label={c.dislike}
            title={c.dislike}
            onClick={() => onFeedback("down")}
          >
            <ThumbsDown className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            className={`${icon} ${feedback === "up" ? glow : ""}`}
            aria-pressed={feedback === "up"}
            aria-label={c.like}
            title={c.like}
            onClick={() => onFeedback("up")}
          >
            <ThumbsUp className="h-4 w-4" aria-hidden />
          </button>
        </>
      )}
      {onQuote && (
        <button type="button" className={icon} onClick={onQuote} title={c.reply} aria-label={c.reply}>
          <CornerUpLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
        </button>
      )}
      {details && (
        <div
          role="dialog"
          aria-label={c.details}
          className="absolute bottom-full start-0 z-20 mb-2 w-60 rounded-2xl border border-purple-500/40 bg-popover/95 p-3 text-sm shadow-[0_0_30px_rgba(124,58,237,.35)] backdrop-blur-xl animate-in fade-in slide-in-from-bottom-1"
        >
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {c.duration}
            </span>
            <span className="font-mono font-semibold" dir="ltr">
              {duration ?? c.unknown}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Coins className="h-3.5 w-3.5" aria-hidden /> {c.credits}
            </span>
            <span className={`font-semibold ${credits === c.free ? "text-emerald-400" : ""}`}>
              {credits}
            </span>
          </div>
          {projectId && (
            <button
              type="button"
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-1.5 text-xs font-semibold transition hover:bg-secondary"
              onClick={async () => {
                if (await copyText(messageLink(SITE_ORIGIN, projectId, index)))
                  toast.success(c.linkCopied);
                setDetails(false);
              }}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden /> {c.copyLink}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** On the person's own prompts: time, copy, a link to the message, edit, and retry where offered. */
export function UserActions({
  lang,
  content,
  at,
  index,
  projectId,
  onEdit,
  onRetry,
}: {
  lang: string;
  content?: string;
  at?: string;
  index?: number;
  projectId?: string;
  onEdit?: () => void;
  onRetry?: () => void;
}) {
  const c = quickCopy(lang).msg;
  const canLink = !!projectId && index !== undefined;
  if (!content && !onEdit && !onRetry) return null;
  return (
    <div className="flex items-center gap-0.5 transition md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
      <MessageTime at={at} />
      {content && (
        <button
          type="button"
          className={icon}
          title={c.copy}
          aria-label={c.copy}
          onClick={async () => {
            if (await copyText(content)) toast.success(c.copied, { duration: 1200 });
          }}
        >
          <Copy className="h-4 w-4" aria-hidden />
        </button>
      )}
      {canLink && (
        <button
          type="button"
          className={icon}
          title={c.copyLink}
          aria-label={c.copyLink}
          onClick={async () => {
            if (await copyText(messageLink(SITE_ORIGIN, projectId!, index!)))
              toast.success(c.linkCopied);
          }}
        >
          <Link2 className="h-4 w-4" aria-hidden />
        </button>
      )}
      {onEdit && (
        <button type="button" className={icon} onClick={onEdit} title={c.edit} aria-label={c.edit}>
          <Pencil className="h-4 w-4" aria-hidden />
        </button>
      )}
      {onRetry && (
        <button type="button" className={icon} onClick={onRetry} title={c.retry} aria-label={c.retry}>
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
