import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { MESSAGE_INDEX_ATTR } from "@/components/ChatTimelineNav";
import {
  NEAR_BOTTOM_PX,
  jumpButtonFor,
  scrollAfterChange,
  scrollTargetFor,
  type ChatShape,
} from "@/lib/chat-scroll";
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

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
  topOffset,
}: {
  scrollRef: RefObject<HTMLElement | null> | null;
  endRef: RefObject<HTMLElement | null>;
  /** Holds the messages (each marked with MESSAGE_INDEX_ATTR). */
  listRef: RefObject<HTMLElement | null>;
  shape: ChatShape;
  /** Changes when another chat is opened, which then starts at its end. */
  chatKey?: string | null;
  /** Room to leave above a message scrolled to the top (a fixed header). Default: the page's own header, or 12px in a box. */
  topOffset?: number;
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

  /** Space taken at the top of the view: the given offset, or a fixed/sticky page header. */
  const offsetFor = useCallback(
    (box: HTMLElement | null): number => {
      if (topOffset !== undefined) return topOffset;
      if (box) return 12;
      let covered = 0;
      for (const el of document.querySelectorAll<HTMLElement>("header")) {
        const pos = getComputedStyle(el).position;
        const r = el.getBoundingClientRect();
        if (
          (pos === "fixed" || pos === "sticky") &&
          r.top <= 1 &&
          r.height < window.innerHeight / 3
        )
          covered = Math.max(covered, r.bottom);
      }
      return covered + 12;
    },
    [topOffset],
  );

  /** Smoothly brings a message's first line just under the header. */
  const scrollToStart = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      const box = scrollRef?.current ?? null;
      const offset = offsetFor(box);
      if (box) {
        const top = scrollTargetFor(
          box.scrollTop,
          el.getBoundingClientRect().top,
          box.getBoundingClientRect().top,
          offset,
        );
        box.scrollTo({ top, behavior: "smooth" });
      } else {
        window.scrollTo({
          top: scrollTargetFor(window.scrollY, el.getBoundingClientRect().top, 0, offset),
          behavior: "smooth",
        });
      }
    },
    [scrollRef, offsetFor],
  );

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
    const top = (box ? box.getBoundingClientRect().top : 0) + offsetFor(box);
    // The answer's first line is above the visible area: a long answer read to its end.
    const answerTopAbove = !!answer && answer.getBoundingClientRect().top < top - 8;
    setJump(jumpButtonFor(distance, answerTopAbove));
  }, [scrollRef, endRef, lastAnswer, offsetFor]);

  useEffect(() => {
    const target: HTMLElement | Window = scrollRef?.current ?? window;
    target.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    // A streaming answer, an image or a code block that grows changes where the end is.
    let frame = 0;
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
          })
        : null;
    // The list may not exist yet (no messages), so the page body or the box is watched too.
    if (listRef.current) observer?.observe(listRef.current);
    observer?.observe(scrollRef?.current ?? document.body);
    // Text streaming into a fixed-size box doesn't resize it, so changes to the messages count too.
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    const watched = listRef.current ?? scrollRef?.current;
    if (watched)
      mutations.observe(watched, { childList: true, subtree: true, characterData: true });
    return () => {
      target.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scrollRef, listRef, measure]);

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
      scrollToStart(lastAnswer());
    }
    // Measure once the content has settled.
    const id = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(retry);
    };
  }, [count, lastRole, loading, chatKey, endRef, lastAnswer, measure, scrollRef, scrollToStart]);

  const jumpTo = useCallback(
    (where: "down" | "up") => {
      if (where === "down") {
        following.current = true;
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      } else {
        scrollToStart(lastAnswer());
      }
    },
    [endRef, lastAnswer, scrollToStart],
  );

  return { jump, jumpTo };
}

const JUMP_COPY: Record<Lang, { down: string; up: string }> = localized({
  he: { down: "גלילה לסוף", up: "לתחילת התשובה" },
  en: { down: "Scroll to bottom", up: "Start of answer" },
  ar: { down: "انتقل إلى الأسفل", up: "بداية الإجابة" },
  ru: { down: "Вниз", up: "К началу ответа" },
  es: { down: "Ir al final", up: "Inicio de la respuesta" },
});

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
  const c = JUMP_COPY[lang] ?? JUMP_COPY.en;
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
