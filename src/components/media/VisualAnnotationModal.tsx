// Draw neon marks on an attached image (pens, circle, box, arrow, text notes) and bake them into
// the picture before it is sent, so Cravio sees exactly what the creator means.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight, Circle, Download, Pen, Square, Trash2, Type, Undo2, X } from "lucide-react";
import { downloadDataUrl } from "@/lib/download";
import type { Lang } from "@/lib/i18n";
import { markupCopy } from "@/lib/markup/copy";
import {
  MARK_COLORS,
  MAX_TEXT,
  drawMark,
  fitSize,
  isMeaningful,
  strokeFor,
  thin,
  type Mark,
  type MarkTool,
  type Pt,
} from "@/lib/markup/markup";

const TOOLS: { id: MarkTool; Icon: typeof Pen }[] = [
  { id: "pen", Icon: Pen },
  { id: "circle", Icon: Circle },
  { id: "rect", Icon: Square },
  { id: "arrow", Icon: ArrowUpRight },
  { id: "text", Icon: Type },
];

export function VisualAnnotationModal({
  lang,
  dir,
  src,
  onSave,
  onClose,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  src: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}) {
  const c = markupCopy(lang);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tool, setTool] = useState<MarkTool>("pen");
  const [color, setColor] = useState<string>(MARK_COLORS[0].value);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [draft, setDraft] = useState<Mark | null>(null);
  const [note, setNote] = useState<{
    at: Pt;
    screen: { x: number; y: number };
    text: string;
  } | null>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  const noteOpen = note !== null;
  useEffect(() => {
    if (!noteOpen) return;
    const t = setTimeout(() => noteRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [noteOpen]);

  // Load the picture.
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setSize(fitSize(img.naturalWidth, img.naturalHeight));
    };
    img.onerror = () => setFailed(true);
    img.src = src;
  }, [src]);

  // Draw the picture, the marks and the mark being drawn.
  useEffect(() => {
    const cv = canvasRef.current;
    const img = imgRef.current;
    if (!cv || !img || !size) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size.w, size.h);
    ctx.drawImage(img, 0, 0, size.w, size.h);
    for (const m of marks) drawMark(ctx, m);
    if (draft && (draft.kind !== "pen" || draft.points.length > 1)) drawMark(ctx, draft);
  }, [size, marks, draft]);

  // Esc closes; Ctrl/Cmd+Z undoes.
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !note) onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !note) {
        e.preventDefault();
        setMarks((m) => m.slice(0, -1));
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [note, onClose]);

  function toImage(e: { clientX: number; clientY: number }): Pt {
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(cv.width, ((e.clientX - r.left) * cv.width) / r.width)),
      y: Math.max(0, Math.min(cv.height, ((e.clientY - r.top) * cv.height) / r.height)),
    };
  }

  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!size) return;
    const p = toImage(e);
    const width = strokeFor(size.w, size.h);
    if (tool === "text") {
      // Keep the click from moving focus away from the note field that opens here.
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      setNote({ at: p, screen: { x: e.clientX - r.left, y: e.clientY - r.top }, text: "" });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft(
      tool === "pen"
        ? { kind: "pen", color, width, points: [p] }
        : { kind: tool, color, width, from: p, to: p },
    );
  }
  function move(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!draft) return;
    const p = toImage(e);
    setDraft(
      draft.kind === "pen"
        ? { ...draft, points: [...draft.points, p] }
        : draft.kind === "text"
          ? draft
          : { ...draft, to: p },
    );
  }
  function up() {
    if (!draft) return;
    const done = draft.kind === "pen" ? { ...draft, points: thin(draft.points) } : draft;
    if (isMeaningful(done)) setMarks((m) => [...m, done]);
    setDraft(null);
  }
  function addNote() {
    if (!note || !size) return;
    const text = note.text.trim().slice(0, MAX_TEXT);
    if (text) {
      const fontSize = Math.max(18, Math.round(Math.max(size.w, size.h) / 32));
      setMarks((m) => [...m, { kind: "text", color, size: fontSize, at: note.at, text }]);
    }
    setNote(null);
  }
  /** Saves the picture with every mark and note as a JPEG file; the window stays open. */
  function download() {
    const cv = canvasRef.current;
    if (!cv) return;
    try {
      downloadDataUrl(cv.toDataURL("image/jpeg", 0.9), "cravio-annotated.jpg");
    } catch {
      /* a canvas that can't be exported (cross-origin image): nothing to download */
    }
  }
  function save() {
    const cv = canvasRef.current;
    if (!cv) return;
    try {
      onSave(cv.toDataURL("image/jpeg", 0.9));
    } catch {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center scrim p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        dir={dir}
        role="dialog"
        aria-label={c.title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-purple-400/50 bg-[#0b0816] shadow-[0_0_50px_rgba(168,85,247,.35)]"
      >
        <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg">{c.title}</h2>
          <button
            onClick={onClose}
            aria-label={c.cancel}
            className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Tools */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
          <div
            role="radiogroup"
            aria-label={c.title}
            className="flex items-center gap-1 rounded-full bg-white/5 p-1"
          >
            {TOOLS.map(({ id, Icon }) => (
              <button
                key={id}
                role="radio"
                aria-checked={tool === id}
                aria-label={c[id]}
                title={c[id]}
                onClick={() => setTool(id)}
                className={`grid h-9 w-9 place-items-center rounded-full transition ${tool === id ? "bg-purple-500 text-white shadow-[0_0_14px_rgba(168,85,247,.8)]" : "text-purple-200 hover:bg-white/10"}`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="color" className="flex items-center gap-1.5 px-1">
            {MARK_COLORS.map((col) => (
              <button
                key={col.id}
                role="radio"
                aria-checked={color === col.value}
                aria-label={c.colors[col.id]}
                title={c.colors[col.id]}
                onClick={() => setColor(col.value)}
                className={`h-7 w-7 rounded-full border-2 transition ${color === col.value ? "scale-110 border-white" : "border-transparent"}`}
                style={{
                  background: col.value,
                  boxShadow: `0 0 ${color === col.value ? 14 : 6}px ${col.value}`,
                }}
              />
            ))}
          </div>
          <div className="ms-auto flex items-center gap-1">
            <button
              onClick={() => setMarks((m) => m.slice(0, -1))}
              disabled={!marks.length}
              aria-label={c.undo}
              title={c.undo}
              className="grid h-9 w-9 place-items-center rounded-full text-purple-200 hover:bg-white/10 disabled:opacity-30"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setMarks([])}
              disabled={!marks.length}
              aria-label={c.clear}
              title={c.clear}
              className="grid h-9 w-9 place-items-center rounded-full text-purple-200 hover:bg-white/10 disabled:opacity-30"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Picture */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[repeating-conic-gradient(#14101f_0_25%,#0e0b18_0_50%)] bg-[length:20px_20px] p-3">
          {failed ? (
            <p className="py-16 text-sm text-muted-foreground">{c.loadFailed}</p>
          ) : (
            <div className="relative">
              <canvas
                ref={canvasRef}
                width={size?.w ?? 1}
                height={size?.h ?? 1}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                className="block max-h-[60dvh] max-w-full touch-none rounded-xl"
                style={{ cursor: tool === "text" ? "text" : "crosshair" }}
              />
              {note && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addNote();
                  }}
                  className="absolute z-10 flex items-center gap-1 rounded-xl border border-purple-300/60 bg-[#0b0816]/95 p-1 shadow-[0_0_18px_rgba(168,85,247,.5)]"
                  style={{
                    left: Math.max(0, note.screen.x - 10),
                    top: Math.max(0, note.screen.y - 10),
                  }}
                >
                  <input
                    ref={noteRef}
                    autoFocus
                    value={note.text}
                    maxLength={MAX_TEXT}
                    onChange={(e) => setNote({ ...note, text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        setNote(null);
                      }
                    }}
                    placeholder={c.textPlaceholder}
                    aria-label={c.text}
                    className="w-44 bg-transparent px-2 py-1 text-base text-white outline-none sm:text-sm"
                    style={{ color }}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-purple-500 px-2 py-1 text-xs font-semibold text-white"
                  >
                    {c.addText}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3">
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">{c.hint}</p>
          <button
            onClick={onClose}
            className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            {c.cancel}
          </button>
          <button
            type="button"
            onClick={download}
            disabled={!size || failed}
            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 px-4 py-2 text-sm font-semibold text-foreground/80 transition hover:bg-foreground/10 hover:text-foreground disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> {c.download}
          </button>
          <button
            onClick={save}
            disabled={!size || failed}
            className="rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 px-5 py-2 text-sm font-bold text-white shadow-[0_0_18px_rgba(168,85,247,.6)] disabled:opacity-40"
          >
            {c.save}
          </button>
        </footer>
      </div>
    </div>
  );
}
