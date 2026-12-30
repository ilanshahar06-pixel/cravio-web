import { useEffect, type RefObject } from "react";

/** Which edges of a scroll box have more content past them (RTL-safe: scrollLeft may be negative). */
export function fadeEdges(
  box: { scrollTop: number; scrollHeight: number; clientHeight: number; scrollLeft: number; scrollWidth: number; clientWidth: number },
  axis: "y" | "x",
): string {
  const slack = 2;
  if (axis === "y") {
    const top = box.scrollTop > slack;
    const bottom = box.scrollTop + box.clientHeight < box.scrollHeight - slack;
    return [top && "top", bottom && "bottom"].filter(Boolean).join(" ");
  }
  const x = Math.abs(box.scrollLeft);
  const max = box.scrollWidth - box.clientWidth;
  const fromStart = x > slack;
  const toEnd = x < max - slack;
  // scrollLeft runs from the start edge, which is the right edge in RTL.
  const rtl = box.scrollLeft < 0 || (typeof getComputedStyle === "function" && getComputedStyle(box as unknown as Element).direction === "rtl");
  const left = rtl ? toEnd : fromStart;
  const right = rtl ? fromStart : toEnd;
  return [left && "left", right && "right"].filter(Boolean).join(" ");
}

/**
 * Marks a scroll box with data-fade so CSS fades only the edges that have more to see. For a
 * sideways row, a mouse wheel also scrolls it sideways (trackpads and touch keep their own way).
 */
export function useScrollFades(ref: RefObject<HTMLElement | null>, axis: "y" | "x" = "y", deps: unknown[] = []) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const v = fadeEdges(el, axis);
      if (v) el.setAttribute("data-fade", v);
      else el.removeAttribute("data-fade");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    const onWheel = (e: WheelEvent) => {
      if (axis !== "x" || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      const rtl = getComputedStyle(el).direction === "rtl";
      el.scrollLeft += rtl ? -e.deltaY : e.deltaY;
    };
    if (axis === "x") el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, axis, ...deps]);
}
