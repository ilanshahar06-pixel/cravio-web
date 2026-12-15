import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { MESSAGE_INDEX_ATTR } from "@/components/ChatTimelineNav";
import {
  NEAR_BOTTOM_PX,
  jumpButtonFor,
  scrollAfterChange,
  type ChatShape,
} from "@/lib/chat-scroll";
import type { Lang } from "@/lib/i18n";

/**
 * Scrolling for a chat: shows the person's own messages, opens a new answer at its first line,
 * and leaves the view alone while they read further up. `scrollRef` is the scrolling box, or
 * null when the whole page scrolls.
 */
export function useChatScroll({
  scrollRef,
  endRef,
  listRef,
  shape,
  chatKey,
}: {
  scrollRef: RefObject<HTMLElement | null> | null;
  endRef: RefObject<HTMLElement | null>;
  /** Holds the messages (each marked with MESSAGE_INDEX_ATTR). */
  listRef: RefObject<HTMLElement | null>;
  shape: ChatShape;
  /** Changes when another chat is opened, which then starts at its end. */
  chatKey?: string | null;
}) {
  const [jump, setJump] = useState<"down" | "up" | null>(null);
  const following = useRef(true);
  const prev = useRef<ChatShape>({ count: 0, lastRole: null, loading: false });

  const lastAnswer = useCallback((): HTMLElement | null => {
    const list = listRef.current;
    if (!list) return null;
    const all = list.querySelectorAll<HTMLElement>(`[${MESSAGE_INDEX_ATTR}]`);
    const last = all[all.length - 1];
    return last && shape.lastRole === "assistant" ? last : null;
  }, [listRef, shape.lastRole]);

  const measure = useCallback(() => {
    const box = scrollRef?.current ?? null;
    // Measured to the end of the messages (pages keep extra room under them for the composer).
    const end = endRef.current?.getBoundingClientRect().bottom;
    const viewBottom = box ? box.getBoundingClientRect().bottom : window.innerHeight;
    const distance =
      end !== undefined
        ? Math.max(0, end - viewBottom)
        : box
          ? box.scrollHeight - box.scrollTop - box.clientHeight
          : document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
    following.current = distance < NEAR_BOTTOM_PX;
    const answer = lastAnswer();
    const top = box ? box.getBoundingClientRect().top : 0;
    const answerTopAbove =
      !!answer && answer.getBoundingClientRect().top < top - 40 && answer.offsetHeight > 300;
    setJump(jumpButtonFor(distance, answerTopAbove));
  }, [scrollRef, endRef, lastAnswer]);

  useEffect(() => {
    const target: HTMLElement | Window = scrollRef?.current ?? window;
    target.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      target.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [scrollRef, measure]);

  const lastKey = useRef(chatKey);
  const { count, lastRole, loading } = shape;
  useLayoutEffect(() => {
    const next: ChatShape = { count, lastRole, loading };
    if (lastKey.current !== chatKey) {
      lastKey.current = chatKey;
      prev.current = { count: 0, lastRole: null, loading: false };
    }
    const prev0Count = prev.current.count;
    const action = scrollAfterChange(prev.current, next, following.current);
    prev.current = next;
    let retry: ReturnType<typeof setTimeout> | undefined;
    if (action === "bottom") {
      following.current = true;
      const opening = prev0Count === 0;
      endRef.current?.scrollIntoView({ behavior: opening ? "auto" : "smooth", block: "end" });
      // The router restores the scroll position after a page opens, which can undo this.
      if (opening)
        retry = setTimeout(() => {
          const box = scrollRef?.current ?? null;
          const atTop = box ? box.scrollTop === 0 : window.scrollY === 0;
          if (atTop) endRef.current?.scrollIntoView({ block: "end" });
        }, 400);
    } else if (action === "answer") {
      lastAnswer()?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // Measure once the content has settled.
    const id = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(retry);
    };
  }, [count, lastRole, loading, chatKey, endRef, lastAnswer, measure, scrollRef]);

  const jumpTo = useCallback(
    (where: "down" | "up") => {
      if (where === "down") {
        following.current = true;
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      } else {
        lastAnswer()?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [endRef, lastAnswer],
  );

  return { jump, jumpTo };
}

const JUMP_COPY: Record<Lang, { down: string; up: string }> = {
  he: { down: "גלילה לסוף", up: "לתחילת התשובה" },
  en: { down: "Scroll to bottom", up: "Start of answer" },
  ar: { down: "انتقل إلى الأسفل", up: "بداية الإجابة" },
  ru: { down: "Вниз", up: "К началу ответа" },
  es: { down: "Ir al final", up: "Inicio de la respuesta" },
};

/** The discreet round button that jumps to the end of the chat or the start of the answer. */
export function ChatJumpButton({
  jump,
  onJump,
  lang,
  className = "",
}: {
  jump: "down" | "up" | null;
  onJump: (where: "down" | "up") => void;
  lang: Lang;
  className?: string;
}) {
  if (!jump) return null;
  const c = JUMP_COPY[lang] ?? JUMP_COPY.he;
  const Icon = jump === "down" ? ArrowDown : ArrowUp;
  const label = jump === "down" ? c.down : c.up;
  return (
    <button
      type="button"
      onClick={() => onJump(jump)}
      aria-label={label}
      title={label}
      className={`flex items-center gap-1.5 rounded-full border border-white/10 bg-[#120d1f]/85 px-3 py-1.5 text-xs font-semibold text-white/85 shadow-lg shadow-black/40 backdrop-blur-xl transition hover:text-white animate-in fade-in-0 zoom-in-95 ${className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
