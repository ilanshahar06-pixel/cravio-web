import { useEffect, useRef, useState } from "react";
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
import { quickCopy } from "@/lib/quick/copy";
import { formatDuration, messageLink, type Feedback, type MessageMeta } from "@/lib/quick/messages";

const btn =
  "inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Under Cravio's answers: reply (quote), 👍/👎, copy and a details popover. */
export function AssistantActions({
  lang,
  content,
  meta,
  index,
  projectId,
  feedback,
  onFeedback,
  onQuote,
}: {
  lang: string;
  content: string;
  meta?: MessageMeta;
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
  const glow = "bg-purple-500/20 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,.55)]";

  return (
    <div
      ref={boxRef}
      className="relative mt-1 flex flex-wrap items-center gap-0.5"
      role="toolbar"
      aria-label={c.details}
    >
      {onQuote && (
        <button type="button" className={btn} onClick={onQuote} title={c.reply}>
          <CornerUpLeft className="h-3.5 w-3.5" aria-hidden /> {c.reply}
        </button>
      )}
      {onFeedback && (
        <>
          <button
            type="button"
            className={`${btn} ${feedback === "up" ? glow : ""}`}
            aria-pressed={feedback === "up"}
            aria-label={c.like}
            title={c.like}
            onClick={() => onFeedback("up")}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className={`${btn} ${feedback === "down" ? glow : ""}`}
            aria-pressed={feedback === "down"}
            aria-label={c.dislike}
            title={c.dislike}
            onClick={() => onFeedback("down")}
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
          </button>
        </>
      )}
      <button
        type="button"
        className={btn}
        title={c.copy}
        onClick={async () => {
          if (await copyText(content)) toast.success(c.copied, { duration: 1200 });
        }}
      >
        <Copy className="h-3.5 w-3.5" aria-hidden /> {c.copy}
      </button>
      <button
        type="button"
        className={btn}
        title={c.details}
        aria-expanded={details}
        onClick={() => setDetails((d) => !d)}
      >
        <MoreHorizontal className="h-3.5 w-3.5" aria-hidden /> {c.details}
      </button>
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
                if (await copyText(messageLink(window.location.origin, projectId, index)))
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

/** On the person's own prompts: edit (back into the prompt bar) and retry. */
export function UserActions({
  lang,
  onEdit,
  onRetry,
}: {
  lang: string;
  onEdit?: () => void;
  onRetry?: () => void;
}) {
  const c = quickCopy(lang).msg;
  if (!onEdit && !onRetry) return null;
  return (
    <div className="flex items-center gap-0.5 opacity-70 transition group-hover:opacity-100">
      {onEdit && (
        <button type="button" className={btn} onClick={onEdit} title={c.edit}>
          <Pencil className="h-3.5 w-3.5" aria-hidden /> {c.edit}
        </button>
      )}
      {onRetry && (
        <button type="button" className={btn} onClick={onRetry} title={c.retry}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {c.retry}
        </button>
      )}
    </div>
  );
}
