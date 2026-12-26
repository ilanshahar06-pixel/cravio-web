import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Send, Trash2, Undo2, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import {
  ANNOTATION_COLORS,
  COLOR_IDS,
  colorOf,
  isAnnotationColor,
  isMeaningful,
  rectFromDrag,
  simplifyStroke,
  smoothPath,
  type Annotation,
  type AnnotationColor,
  type AnnotationTool,
  type Point,
} from "@/lib/annotations";
import { localized } from "@/lib/langs";

const COPY: Record<
  Lang,
  {
    hint: Record<AnnotationTool, string>;
    placeholder: string;
    count: (n: number) => string;
    undo: string;
    clear: string;
    download: string;
    send: string;
    sending: string;
    close: string;
    color: string;
    colors: Record<AnnotationColor, string>;
  }
> = localized({
  he: {
    hint: {
      text: "הקישו על מקום כדי להשאיר הערה",
      draw: "ציירו על היצירה כדי לסמן",
      shape: "גררו כדי להקיף אזור",
    },
    placeholder: "מה לשנות כאן?",
    count: (n) => (n === 1 ? "סימון אחד" : `${n} סימונים`),
    undo: "ביטול אחרון",
    clear: "ניקוי הכל",
    download: "הורדת התמונה המסומנת",
    send: "שלח ל-AI",
    sending: "מצלם…",
    close: "סגירת הכלי",
    color: "צבע",
    colors: { purple: "סגול ניאון", cyan: "ציאן חשמלי", pink: "ורוד לוהט", amber: "ענבר אזהרה" },
  },
  en: {
    hint: {
      text: "Tap a spot to drop a note",
      draw: "Draw on the creation to mark it",
      shape: "Drag to circle an area",
    },
    placeholder: "What should change here?",
    count: (n) => (n === 1 ? "1 mark" : `${n} marks`),
    undo: "Undo",
    clear: "Clear all",
    download: "Download marked-up image",
    send: "Send to AI",
    sending: "Capturing…",
    close: "Close tool",
    color: "Color",
    colors: {
      purple: "Neon purple",
      cyan: "Electric cyan",
      pink: "Hot pink",
      amber: "Warning amber",
    },
  },
  ar: {
    hint: {
      text: "اضغط على مكان لترك ملاحظة",
      draw: "ارسم على الإبداع للتحديد",
      shape: "اسحب لتحديد منطقة",
    },
    placeholder: "ما الذي يجب تغييره هنا؟",
    count: (n) => (n === 1 ? "علامة واحدة" : `${n} علامات`),
    undo: "تراجع",
    clear: "مسح الكل",
    download: "تنزيل الصورة المعلَّمة",
    send: "أرسل إلى AI",
    sending: "جارٍ الالتقاط…",
    close: "إغلاق الأداة",
    color: "اللون",
    colors: {
      purple: "بنفسجي نيون",
      cyan: "سماوي كهربائي",
      pink: "وردي ساخن",
      amber: "كهرماني تحذيري",
    },
  },
  ru: {
    hint: {
      text: "Коснитесь места, чтобы оставить заметку",
      draw: "Рисуйте поверх творения, чтобы отметить",
      shape: "Потяните, чтобы обвести область",
    },
    placeholder: "Что здесь изменить?",
    count: (n) => `Пометок: ${n}`,
    undo: "Отменить",
    clear: "Очистить",
    download: "Скачать изображение с пометками",
    send: "Отправить ИИ",
    sending: "Снимаю…",
    close: "Закрыть инструмент",
    color: "Цвет",
    colors: {
      purple: "Неоновый фиолетовый",
      cyan: "Электрический циан",
      pink: "Ярко-розовый",
      amber: "Янтарный",
    },
  },
  es: {
    hint: {
      text: "Toca un punto para dejar una nota",
      draw: "Dibuja sobre la creación para marcarla",
      shape: "Arrastra para marcar una zona",
    },
    placeholder: "¿Qué debería cambiar aquí?",
    count: (n) => (n === 1 ? "1 marca" : `${n} marcas`),
    undo: "Deshacer",
    clear: "Borrar todo",
    download: "Descargar imagen marcada",
    send: "Enviar a la IA",
    sending: "Capturando…",
    close: "Cerrar herramienta",
    color: "Color",
    colors: {
      purple: "Morado neón",
      cyan: "Cian eléctrico",
      pink: "Rosa intenso",
      amber: "Ámbar de aviso",
    },
  },
});

const COLOR_KEY = "cravio_annotation_color";
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** A numbered badge at a spot on the preview. */
function Badge({ n, at, color }: { n: number; at: Point; color: string }) {
  return (
    <span
      className="pointer-events-none absolute z-[2] grid h-5 min-w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full px-1 text-[10px] font-bold text-[#0b0814] ring-2 ring-white/90"
      style={{
        left: pct(at[0]),
        top: pct(at[1]),
        background: color,
        boxShadow: `0 0 10px ${color}`,
      }}
    >
      {n}
    </span>
  );
}

/** A glowing line: a wide soft stroke under a bright core (cheaper than a blur filter on phones). */
function GlowPath({ d, color, live }: { d: string; color: string; live?: boolean }) {
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.28}
        strokeWidth={11}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke={live ? "#fff" : color}
        strokeOpacity={live ? 0.9 : 1}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

/**
 * Notes, drawings and circled areas over the preview. With a tool on, it catches the pointer; with
 * none, the marks stay visible (with the bar to send them) while the creation stays usable.
 * A stroke in progress is drawn straight into the SVG on animation frames, so drawing never waits
 * for React and stays smooth on touch screens.
 */
export function CanvasAnnotationLayer({
  lang,
  dir,
  tool,
  annotations,
  onChange,
  onClose,
  onSend,
  sending,
  onDownload,
  downloading = false,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  tool: AnnotationTool | null;
  annotations: Annotation[];
  onChange: (list: Annotation[]) => void;
  onClose: () => void;
  onSend: () => void;
  sending: boolean;
  /** Saves the preview with the marks drawn on it as a picture; the marks stay. */
  onDownload?: () => void;
  downloading?: boolean;
}) {
  const c = COPY[lang] ?? COPY.en;
  const boxRef = useRef<HTMLDivElement>(null);
  const liveGlow = useRef<SVGPathElement>(null);
  const liveCore = useRef<SVGPathElement>(null);
  const liveShape = useRef<SVGEllipseElement>(null);
  const drawing = useRef<{ kind: "stroke" | "shape"; points: Point[]; rect: DOMRect } | null>(null);
  const frame = useRef(0);
  const [color, setColor] = useState<AnnotationColor>("purple");
  const [draft, setDraft] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLOR_KEY);
      if (isAnnotationColor(saved)) setColor(saved);
    } catch {
      /* storage blocked */
    }
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // A note still open when the text tool is left is dropped (a click elsewhere already saved it).
  useEffect(() => {
    if (tool !== "text") setDraft(null);
  }, [tool]);

  if (!tool && annotations.length === 0) return null;

  const pick = (k: AnnotationColor) => {
    setColor(k);
    try {
      localStorage.setItem(COLOR_KEY, k);
    } catch {
      /* storage blocked */
    }
  };
  const at = (x: number, y: number, r: DOMRect): Point => [
    Math.min(1, Math.max(0, (x - r.left) / r.width)),
    Math.min(1, Math.max(0, (y - r.top) / r.height)),
  ];
  const add = (a: Annotation) => {
    if (isMeaningful(a)) onChange([...annotations, a]);
  };
  const commitDraft = () => {
    if (draft) add({ kind: "note", x: draft.x, y: draft.y, text: draft.text, color });
    setDraft(null);
  };

  const paint = () => {
    frame.current = 0;
    const d = drawing.current;
    if (!d) return;
    if (d.kind === "stroke") {
      const path = smoothPath(d.points);
      liveGlow.current?.setAttribute("d", path);
      liveCore.current?.setAttribute("d", path);
    } else {
      const r = rectFromDrag(d.points[0], d.points[d.points.length - 1]);
      const e = liveShape.current;
      if (e) {
        e.setAttribute("cx", String((r.x + r.w / 2) * 100));
        e.setAttribute("cy", String((r.y + r.h / 2) * 100));
        e.setAttribute("rx", String((r.w / 2) * 100));
        e.setAttribute("ry", String((r.h / 2) * 100));
      }
    }
  };
  const schedule = () => {
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tool || e.button > 0 || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    if (tool === "text") {
      commitDraft();
      const [x, y] = at(e.clientX, e.clientY, rect);
      setDraft({ x, y, text: "" });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = {
      kind: tool === "draw" ? "stroke" : "shape",
      points: [at(e.clientX, e.clientY, rect)],
      rect,
    };
    for (const el of [liveGlow.current, liveCore.current]) el?.setAttribute("d", "");
    liveShape.current?.setAttribute("rx", "0");
    schedule();
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drawing.current;
    if (!d) return;
    // Every sample the device made since the last event, for smooth lines on fast moves.
    const events =
      typeof e.nativeEvent.getCoalescedEvents === "function"
        ? e.nativeEvent.getCoalescedEvents()
        : [];
    const list = events.length ? events : [e.nativeEvent];
    if (d.kind === "stroke")
      for (const ev of list) d.points.push(at(ev.clientX, ev.clientY, d.rect));
    else d.points[1] = at(e.clientX, e.clientY, d.rect);
    schedule();
  };
  const onUp = () => {
    const d = drawing.current;
    drawing.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    for (const el of [liveGlow.current, liveCore.current]) el?.setAttribute("d", "");
    liveShape.current?.setAttribute("rx", "0");
    if (!d) return;
    if (d.kind === "stroke") add({ kind: "stroke", points: simplifyStroke(d.points), color });
    else add({ kind: "shape", ...rectFromDrag(d.points[0], d.points[d.points.length - 1]), color });
  };

  const hex = ANNOTATION_COLORS[color];

  return (
    <>
      <div
        ref={boxRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        // The mouse press would move focus away from a note that was just opened.
        onMouseDown={(e) => {
          if (tool) e.preventDefault();
        }}
        className={`absolute inset-0 z-[15] overflow-hidden rounded-2xl ${tool ? `touch-none select-none ${tool === "text" ? "cursor-text" : "cursor-crosshair"}` : "pointer-events-none"}`}
        style={tool ? { boxShadow: `inset 0 0 0 2px ${hex}99` } : undefined}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          {annotations.map((a, i) =>
            a.kind === "stroke" ? (
              <GlowPath key={i} d={smoothPath(a.points)} color={colorOf(a)} />
            ) : a.kind === "shape" ? (
              <ellipse
                key={i}
                cx={(a.x + a.w / 2) * 100}
                cy={(a.y + a.h / 2) * 100}
                rx={(a.w / 2) * 100}
                ry={(a.h / 2) * 100}
                fill={`${colorOf(a)}14`}
                stroke={colorOf(a)}
                strokeWidth={3}
                strokeDasharray="7 5"
                vectorEffect="non-scaling-stroke"
              />
            ) : null,
          )}
          <path
            ref={liveGlow}
            d=""
            fill="none"
            stroke={hex}
            strokeOpacity={0.3}
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={liveCore}
            d=""
            fill="none"
            stroke="#fff"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            ref={liveShape}
            cx="0"
            cy="0"
            rx="0"
            ry="0"
            fill={`${hex}1a`}
            stroke={hex}
            strokeWidth={2.5}
            strokeDasharray="7 5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {annotations.map((a, i) =>
          a.kind === "note" ? (
            <span
              key={i}
              dir="auto"
              className="pointer-events-none absolute z-[2] flex max-w-[45%] items-start gap-1.5 rounded-2xl rounded-ss-sm border bg-[#120d1f]/92 px-2.5 py-1.5 text-xs text-white shadow-lg backdrop-blur-xl animate-in fade-in-0 zoom-in-95"
              style={{
                left: pct(Math.min(a.x, 0.7)),
                top: pct(Math.min(a.y, 0.92)),
                borderColor: colorOf(a),
                boxShadow: `0 0 16px ${colorOf(a)}55`,
              }}
            >
              <span
                className="grid h-4 min-w-4 shrink-0 place-items-center rounded-full px-1 text-[10px] font-bold text-[#0b0814]"
                style={{ background: colorOf(a) }}
              >
                {i + 1}
              </span>
              <span className="line-clamp-3 break-words">{a.text}</span>
            </span>
          ) : (
            <Badge
              key={i}
              n={i + 1}
              color={colorOf(a)}
              at={a.kind === "shape" ? [a.x + a.w, a.y] : a.points[0]}
            />
          ),
        )}

        {draft && (
          <div
            className="absolute z-[3] w-60 max-w-[75%]"
            style={{ left: pct(Math.min(draft.x, 0.62)), top: pct(Math.min(draft.y, 0.85)) }}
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
              className="w-full rounded-2xl rounded-ss-sm border-2 bg-[#120d1f]/95 px-3 py-2 text-base text-white outline-none placeholder:text-muted-foreground/80 sm:text-sm"
              style={{ borderColor: hex, boxShadow: `0 0 18px ${hex}73` }}
            />
          </div>
        )}
      </div>

      {/* Colors, hint and actions, at the top so they never cover a game's start button or
          a studio's bottom toolbar; shown only while marking or with marks to send. */}
      {(tool || annotations.length > 0) && (
        <div
          dir={dir}
          className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3"
        >
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#120d1f]/85 px-2 py-1.5 text-xs text-white/80 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-top-2">
            {tool && (
              <div role="radiogroup" aria-label={c.color} className="flex items-center gap-1 px-1">
                {COLOR_IDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={color === k}
                    aria-label={c.colors[k]}
                    title={c.colors[k]}
                    onClick={() => pick(k)}
                    className={`h-5 w-5 rounded-full transition ${color === k ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#120d1f]" : "opacity-70 hover:opacity-100"}`}
                    style={{
                      background: ANNOTATION_COLORS[k],
                      boxShadow: `0 0 10px ${ANNOTATION_COLORS[k]}`,
                    }}
                  />
                ))}
                <span className="ms-1 h-5 w-px bg-white/15" aria-hidden />
              </div>
            )}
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
                {onDownload && (
                  <button
                    type="button"
                    onClick={onDownload}
                    disabled={downloading}
                    title={c.download}
                    aria-label={c.download}
                    className="grid h-7 w-7 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSend}
                  disabled={sending}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-3 py-1.5 font-semibold text-white shadow-[0_0_14px_rgba(168,85,247,0.7)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  )}
                  {sending ? c.sending : c.send}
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
      )}
    </>
  );
}
