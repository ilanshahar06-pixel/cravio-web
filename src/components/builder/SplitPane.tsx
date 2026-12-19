import { useRef, useState, type ReactNode } from "react";
import { ratioAt, ratioForKey, SPLIT_DEFAULT } from "@/lib/split/split";

/**
 * The builder's workspace: an optional side pane (code or chat) at the start of the row and the
 * live preview. The preview is always the same element in the same place, so opening the side
 * pane, switching phone tabs or dragging the divider never reloads it.
 */
export function SplitPane({
  split,
  side,
  hidePreview,
  ratio,
  onRatio,
  onRatioDone,
  rtl,
  resizeLabel,
  children,
}: {
  /** Side by side (desktop and tablet). */
  split: boolean;
  /** The side pane's content; null hides it. Without `split` it takes the full width. */
  side: ReactNode | null;
  /** Phones: the preview is hidden (kept alive) while another tab shows. */
  hidePreview: boolean;
  ratio: number;
  onRatio: (r: number) => void;
  onRatioDone: (r: number) => void;
  rtl: boolean;
  resizeLabel: string;
  children: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const latest = useRef(ratio);
  latest.current = ratio;

  const move = (clientX: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (box) onRatio(ratioAt(clientX, box.left, box.width, rtl));
  };
  const showSide = side !== null;

  return (
    <div
      ref={boxRef}
      className={`relative flex min-w-0 ${dragging ? "cursor-col-resize select-none [&_iframe]:pointer-events-none" : ""}`}
    >
      {showSide && (
        <div
          className={split ? "flex min-w-0 shrink-0 flex-col" : "flex w-full min-w-0 flex-col"}
          style={split ? { width: `calc(${(ratio * 100).toFixed(2)}% - 6px)` } : undefined}
        >
          {side}
        </div>
      )}
      {showSide && split && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={resizeLabel}
          aria-valuemin={25}
          aria-valuemax={75}
          aria-valuenow={Math.round(ratio * 100)}
          tabIndex={0}
          title={resizeLabel}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (dragging) move(e.clientX);
          }}
          onPointerUp={(e) => {
            if (!dragging) return;
            e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging(false);
            onRatioDone(latest.current);
          }}
          onPointerCancel={() => {
            setDragging(false);
            onRatioDone(latest.current);
          }}
          onDoubleClick={() => {
            onRatio(SPLIT_DEFAULT);
            onRatioDone(SPLIT_DEFAULT);
          }}
          onKeyDown={(e) => {
            const next = ratioForKey(ratio, e.key, rtl);
            if (next === null) return;
            e.preventDefault();
            onRatio(next);
            onRatioDone(next);
          }}
          className="group relative z-10 flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none"
        >
          <span aria-hidden className="absolute inset-y-2 w-px bg-white/10" />
          <span
            aria-hidden
            className={`relative h-12 w-1.5 rounded-full transition ${dragging ? "bg-purple-300 shadow-[0_0_14px_rgba(168,85,247,.9)]" : "bg-white/20 group-hover:bg-purple-300/80 group-hover:shadow-[0_0_12px_rgba(168,85,247,.7)] group-focus-visible:bg-purple-300"}`}
          />
        </div>
      )}
      <div className={`min-w-0 flex-1 ${hidePreview ? "hidden" : ""}`}>{children}</div>
      {/* While dragging, a cover keeps the pointer from falling into the preview. */}
      {dragging && <div aria-hidden className="absolute inset-0 z-20 cursor-col-resize" />}
    </div>
  );
}
