import { useRef, useState, type ReactNode } from "react";
import { ratioAt, ratioForKey, SPLIT_DEFAULT } from "@/lib/split/split";

/**
 * The builder's two-screen workspace: the build stream at the start of the row and the live
 * preview (or code) beside it. Both are always mounted in the same place, so switching phone
 * views or dragging the divider never reloads the preview or loses a half-written prompt.
 */
export function SplitPane({
  split,
  side,
  hideSide,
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
  /** The side pane (the build stream). Without `split` it takes the full width. */
  side: ReactNode;
  /** Phones: the side pane is hidden (kept alive) while another view shows. */
  hideSide: boolean;
  /** Phones: the main pane is hidden (kept alive) while the side pane shows. */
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
  const showSide = !hideSide;

  return (
    <div
      ref={boxRef}
      className={`relative flex h-full min-h-0 min-w-0 ${dragging ? "cursor-col-resize select-none [&_iframe]:pointer-events-none" : ""}`}
    >
      <div
        className={`${showSide ? "flex" : "hidden"} min-h-0 min-w-0 flex-col ${split ? "shrink-0" : "w-full"}`}
        style={split ? { width: `calc(${(ratio * 100).toFixed(2)}% - 6px)` } : undefined}
      >
        {side}
      </div>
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
      <div className={`min-h-0 min-w-0 flex-1 flex-col ${hidePreview ? "hidden" : "flex"}`}>
        {children}
      </div>
      {/* While dragging, a cover keeps the pointer from falling into the preview. */}
      {dragging && <div aria-hidden className="absolute inset-0 z-20 cursor-col-resize" />}
    </div>
  );
}
