import { useRef, useState } from "react";
import { Loader2, Send, Trash2, Undo2, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import {
  anchorOf,
  isMeaningful,
  rectFromDrag,
  simplifyStroke,
  type Annotation,
  type AnnotationTool,
  type Point,
} from "@/lib/annotations";

const COPY: Record<
  Lang,
  {
    hint: Record<AnnotationTool, string>;
    placeholder: string;
    count: (n: number) => string;
    undo: string;
    clear: string;
    send: string;
    close: string;
  }
> = {
  he: {
    hint: {
      text: "הקש על מקום כדי להוסיף הערה",
      draw: "צייר על התצוגה כדי לסמן",
      shape: "גרור כדי להקיף אזור",
    },
    placeholder: "מה לשנות כאן?",
    count: (n) => (n === 1 ? "סימון אחד" : `${n} סימונים`),
    undo: "ביטול אחרון",
    clear: "ניקוי הכל",
    send: "שלח לקרביו",
    close: "סגירת הכלי",
  },
  en: {
    hint: {
      text: "Tap a spot to add a note",
      draw: "Draw on the preview to mark it",
      shape: "Drag to circle an area",
    },
    placeholder: "What should change here?",
    count: (n) => (n === 1 ? "1 mark" : `${n} marks`),
    undo: "Undo",
    clear: "Clear all",
    send: "Send to Cravio",
    close: "Close tool",
  },
  ar: {
    hint: {
      text: "اضغط على مكان لإضافة ملاحظة",
      draw: "ارسم على المعاينة للتحديد",
      shape: "اسحب لتحديد منطقة",
    },
    placeholder: "ما الذي يجب تغييره هنا؟",
    count: (n) => (n === 1 ? "علامة واحدة" : `${n} علامات`),
    undo: "تراجع",
    clear: "مسح الكل",
    send: "أرسل إلى كرافيو",
    close: "إغلاق الأداة",
  },
  ru: {
    hint: {
      text: "Коснитесь места, чтобы добавить заметку",
      draw: "Рисуйте на превью, чтобы отметить",
      shape: "Потяните, чтобы обвести область",
    },
    placeholder: "Что здесь изменить?",
    count: (n) => `Пометок: ${n}`,
    undo: "Отменить",
    clear: "Очистить",
    send: "Отправить в Cravio",
    close: "Закрыть инструмент",
  },
  es: {
    hint: {
      text: "Toca un punto para añadir una nota",
      draw: "Dibuja sobre la vista previa para marcar",
      shape: "Arrastra para marcar una zona",
    },
    placeholder: "¿Qué debería cambiar aquí?",
    count: (n) => (n === 1 ? "1 marca" : `${n} marcas`),
    undo: "Deshacer",
    clear: "Borrar todo",
    send: "Enviar a Cravio",
    close: "Cerrar herramienta",
  },
};

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** A numbered badge at a spot on the preview. */
function Badge({ n, at }: { n: number; at: Point }) {
  return (
    <span
      className="pointer-events-none absolute z-[2] grid h-5 min-w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-fuchsia-500 px-1 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(217,70,239,0.8)] ring-2 ring-white/80"
      style={{ left: pct(at[0]), top: pct(at[1]) }}
    >
      {n}
    </span>
  );
}

/**
 * Notes, drawings and circled areas over the preview. With a tool on, it catches the pointer; with
 * none, the marks stay visible (and the bar to send them) while the creation stays usable.
 */
export function AnnotationLayer({
  lang,
  dir,
  tool,
  annotations,
  onChange,
  onClose,
  onSend,
  sending,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  tool: AnnotationTool | null;
  annotations: Annotation[];
  onChange: (list: Annotation[]) => void;
  onClose: () => void;
  onSend: () => void;
  sending: boolean;
}) {
  const c = COPY[lang] ?? COPY.he;
  const boxRef = useRef<HTMLDivElement>(null);
  const [stroke, setStroke] = useState<Point[] | null>(null);
  const [drag, setDrag] = useState<{ a: Point; b: Point } | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number; text: string } | null>(null);
  if (!tool && annotations.length === 0) return null;

  const at = (e: React.PointerEvent): Point => {
    const r = boxRef.current!.getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    ];
  };
  const add = (a: Annotation) => {
    if (isMeaningful(a)) onChange([...annotations, a]);
  };
  const commitDraft = () => {
    if (draft) add({ kind: "note", x: draft.x, y: draft.y, text: draft.text });
    setDraft(null);
  };

  const onDown = (e: React.PointerEvent) => {
    if (!tool || e.button > 0) return;
    if (tool === "text") {
      // A click elsewhere first keeps what was typed.
      commitDraft();
      const [x, y] = at(e);
      setDraft({ x, y, text: "" });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    if (tool === "draw") setStroke([p]);
    else setDrag({ a: p, b: p });
  };
  const onMove = (e: React.PointerEvent) => {
    if (stroke) setStroke((s) => (s ? [...s, at(e)] : s));
    else if (drag) setDrag((d) => (d ? { ...d, b: at(e) } : d));
  };
  const onUp = () => {
    if (stroke) add({ kind: "stroke", points: simplifyStroke(stroke) });
    if (drag) add({ kind: "shape", ...rectFromDrag(drag.a, drag.b) });
    setStroke(null);
    setDrag(null);
  };

  const live = drag ? rectFromDrag(drag.a, drag.b) : null;

  return (
    <>
      <div
        ref={boxRef}
        onPointerDown={onDown}
        // The mouse press would move focus away from a note that was just opened.
        onMouseDown={(e) => {
          if (tool) e.preventDefault();
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`absolute inset-0 z-[15] overflow-hidden rounded-2xl ${tool ? `touch-none ${tool === "text" ? "cursor-text" : "cursor-crosshair"} ring-2 ring-fuchsia-400/60` : "pointer-events-none"}`}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          {annotations.map((a, i) =>
            a.kind === "stroke" ? (
              <polyline
                key={i}
                points={a.points.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")}
                fill="none"
                stroke="#e879f9"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                style={{ filter: "drop-shadow(0 0 4px rgba(217,70,239,.8))" }}
              />
            ) : a.kind === "shape" ? (
              <ellipse
                key={i}
                cx={(a.x + a.w / 2) * 100}
                cy={(a.y + a.h / 2) * 100}
                rx={(a.w / 2) * 100}
                ry={(a.h / 2) * 100}
                fill="rgba(217,70,239,0.08)"
                stroke="#e879f9"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                vectorEffect="non-scaling-stroke"
              />
            ) : null,
          )}
          {stroke && stroke.length > 1 && (
            <polyline
              points={stroke.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")}
              fill="none"
              stroke="#f0abfc"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {live && (
            <ellipse
              cx={(live.x + live.w / 2) * 100}
              cy={(live.y + live.h / 2) * 100}
              rx={(live.w / 2) * 100}
              ry={(live.h / 2) * 100}
              fill="rgba(217,70,239,0.1)"
              stroke="#f0abfc"
              strokeWidth={2}
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {annotations.map((a, i) =>
          a.kind === "note" ? (
            <span
              key={i}
              dir="auto"
              className="pointer-events-none absolute z-[2] flex max-w-[45%] items-start gap-1.5 rounded-xl border border-fuchsia-400/40 bg-[#120d1f]/90 px-2 py-1 text-xs text-white shadow-lg backdrop-blur-xl"
              style={{ left: pct(Math.min(a.x, 0.7)), top: pct(Math.min(a.y, 0.92)) }}
            >
              <span className="grid h-4 min-w-4 shrink-0 place-items-center rounded-full bg-fuchsia-500 px-1 text-[10px] font-bold">
                {i + 1}
              </span>
              <span className="line-clamp-3 break-words">{a.text}</span>
            </span>
          ) : (
            <Badge key={i} n={i + 1} at={a.kind === "shape" ? [a.x + a.w, a.y] : anchorOf(a)} />
          ),
        )}

        {draft && (
          <div
            className="absolute z-[3] w-56 max-w-[70%]"
            style={{ left: pct(Math.min(draft.x, 0.65)), top: pct(Math.min(draft.y, 0.85)) }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              dir="auto"
              value={draft.text}
              maxLength={300}
              placeholder={c.placeholder}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  commitDraft();
                } else if (e.key === "Escape") {
                  // Only the note is cancelled, not the tool.
                  e.preventDefault();
                  setDraft(null);
                }
              }}
              className="w-full rounded-xl border border-fuchsia-400/60 bg-[#120d1f]/95 px-3 py-1.5 text-base text-white shadow-[0_0_18px_rgba(217,70,239,0.45)] outline-none placeholder:text-white/40 sm:text-sm"
            />
          </div>
        )}
      </div>

      {/* Hint and actions, at the top so they never meet the dock. */}
      <div
        dir={dir}
        className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3"
      >
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-2xl border border-white/10 bg-[#120d1f]/85 px-2 py-1.5 text-xs text-white/80 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-top-2">
          {annotations.length === 0 ? (
            tool && <span className="px-1.5 font-semibold">✨ {c.hint[tool]}</span>
          ) : (
            <>
              <span className="whitespace-nowrap px-1.5 font-semibold text-white">
                {c.count(annotations.length)}
              </span>
              <button
                type="button"
                onClick={() => onChange(annotations.slice(0, -1))}
                title={c.undo}
                aria-label={c.undo}
                className="grid h-7 w-7 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange([])}
                title={c.clear}
                aria-label={c.clear}
                className="grid h-7 w-7 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onSend}
                disabled={sending}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-purple-500 px-3 py-1.5 font-semibold text-white shadow-[0_0_14px_rgba(168,85,247,0.7)] transition hover:bg-purple-400 disabled:opacity-60"
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5 rtl:-scale-x-100" />
                )}
                {c.send}
              </button>
            </>
          )}
          {tool && (
            <button
              type="button"
              onClick={onClose}
              title={c.close}
              aria-label={c.close}
              className="grid h-7 w-7 place-items-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
