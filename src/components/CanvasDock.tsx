import { useEffect, useState } from "react";
import {
  Circle,
  Crosshair,
  Loader2,
  PanelBottomClose,
  Pencil,
  Type,
  Wand2,
  Wrench,
} from "lucide-react";
import { magicCopy, type MagicKind, type MagicState } from "@/lib/magic-actions";
import type { Lang } from "@/lib/i18n";
import type { AnnotationTool } from "@/lib/annotations";
import { PreviewMoreMenu } from "@/components/PreviewFloatingControls";
import type { PreviewTheme } from "@/lib/preview-controls";
import { localized } from "@/lib/langs";

const COPY: Record<
  Lang,
  {
    dock: string;
    inspect: string;
    text: string;
    draw: string;
    shape: string;
    minimize: string;
    open: string;
  }
> = localized({
  he: {
    dock: "כלי הקנבס",
    inspect: "בחירת אלמנט",
    text: "הערת טקסט",
    draw: "ציור חופשי",
    shape: "סימון אזור",
    minimize: "מזעור הכלים",
    open: "פתיחת כלי הקנבס",
  },
  en: {
    dock: "Canvas tools",
    inspect: "Inspect element",
    text: "Text note",
    draw: "Draw",
    shape: "Circle an area",
    minimize: "Minimize tools",
    open: "Open canvas tools",
  },
  ar: {
    dock: "أدوات اللوحة",
    inspect: "تحديد عنصر",
    text: "ملاحظة نصية",
    draw: "رسم حر",
    shape: "تحديد منطقة",
    minimize: "تصغير الأدوات",
    open: "فتح أدوات اللوحة",
  },
  ru: {
    dock: "Инструменты холста",
    inspect: "Выбрать элемент",
    text: "Текстовая заметка",
    draw: "Рисовать",
    shape: "Обвести область",
    minimize: "Свернуть инструменты",
    open: "Открыть инструменты",
  },
  es: {
    dock: "Herramientas del lienzo",
    inspect: "Inspeccionar elemento",
    text: "Nota de texto",
    draw: "Dibujar",
    shape: "Marcar una zona",
    minimize: "Minimizar herramientas",
    open: "Abrir herramientas",
  },
});

const MIN_KEY = "cravio_dock_minimized";

const btn = (on: boolean) =>
  `grid h-8 w-8 place-items-center rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-purple-400 ${on ? "bg-purple-500/30 text-white shadow-[0_0_14px_rgba(168,85,247,0.65)] ring-1 ring-purple-400/60" : "text-white/70 hover:bg-white/10 hover:text-white"}`;

/**
 * The floating dock at the bottom corner of the preview: inspect, notes, drawing, circling an area,
 * the ••• menu, and a button that folds it into a small circle. Tools a creation can't use are hidden.
 */
export function CanvasDock({
  lang,
  dir,
  showInspect,
  picking,
  onTogglePick,
  showAnnotate,
  tool,
  onTool,
  fullscreen,
  onToggleFullscreen,
  shortcuts,
  onShortcuts,
  theme,
  onTheme,
  magic,
  inline = false,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  showInspect: boolean;
  picking: boolean;
  onTogglePick: () => void;
  showAnnotate: boolean;
  tool: AnnotationTool | null;
  onTool: (tool: AnnotationTool | null) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  shortcuts: boolean;
  onShortcuts: (on: boolean) => void;
  theme?: PreviewTheme;
  onTheme?: (t: PreviewTheme) => void;
  /** Quick magic actions (palette, sounds, confetti); left out where they don't apply. */
  magic?: { state: MagicState; busy: boolean; onAction: (kind: MagicKind) => void };
  /** Sits in the toolbar row above the preview instead of floating over the creation. */
  inline?: boolean;
}) {
  const c = COPY[lang] ?? COPY.en;
  const mc = magicCopy(lang);
  const [minimized, setMinimized] = useState(false);
  const [magicOpen, setMagicOpen] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MIN_KEY);
      // Small screens start folded, so the dock never hides the creation.
      setMinimized(
        saved === null ? window.matchMedia("(max-width: 639px)").matches : saved === "1",
      );
    } catch {
      /* storage blocked */
    }
  }, []);
  const fold = (on: boolean) => {
    setMinimized(on);
    try {
      localStorage.setItem(MIN_KEY, on ? "1" : "0");
    } catch {
      /* storage blocked */
    }
  };
  const label = (text: string, key: string) => (shortcuts ? `${text} (${key})` : text);
  const toolButton = (t: AnnotationTool, Icon: typeof Type, text: string, key: string) => (
    <button
      type="button"
      onClick={() => onTool(tool === t ? null : t)}
      aria-pressed={tool === t}
      aria-label={text}
      title={label(text, key)}
      className={btn(tool === t)}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  const busy = picking || !!tool;
  if (minimized && !inline) {
    return (
      <button
        type="button"
        onClick={() => fold(false)}
        aria-label={c.open}
        title={c.open}
        className={`absolute bottom-4 end-4 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-[#120d1f]/85 text-white/80 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl transition hover:text-white hover:shadow-[0_0_18px_rgba(168,85,247,0.6)] ${busy ? "ring-2 ring-purple-400/70" : ""}`}
      >
        <Wrench className="h-4.5 w-4.5" />
      </button>
    );
  }

  return (
    <div
      role="toolbar"
      aria-label={c.dock}
      dir={dir}
      className={`${inline ? "relative z-30 max-w-full shrink-0 gap-1 rounded-full px-1.5 py-1 sm:gap-2 sm:px-2.5" : "absolute bottom-4 end-4 z-20 gap-2 rounded-2xl px-2.5 py-1.5"} flex items-center border border-white/10 bg-[#120d1f]/85 text-white/70 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-in fade-in-0 zoom-in-95`}
    >
      {(showInspect || showAnnotate) && (
        <div className="flex items-center gap-1">
          {showInspect && (
            <button
              type="button"
              onClick={onTogglePick}
              aria-pressed={picking}
              aria-label={c.inspect}
              title={label(c.inspect, "I")}
              className={btn(picking)}
            >
              <Crosshair className="h-4 w-4" />
            </button>
          )}
          {showAnnotate && (
            <>
              {toolButton("text", Type, c.text, "T")}
              {toolButton("draw", Pencil, c.draw, "D")}
              {toolButton("shape", Circle, c.shape, "S")}
            </>
          )}
        </div>
      )}
      {magic && magicOpen && (
        <div
          role="group"
          aria-label={mc.bar}
          className={`absolute end-0 ${inline ? "top-full mt-2" : "bottom-full mb-2"} flex max-w-[calc(100vw-2rem)] flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#120d1f]/90 p-2 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-bottom-2`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                [
                  "palette",
                  mc.palette,
                  !!magic.state.palette,
                  magic.state.palette ? mc.palettes[magic.state.palette] : null,
                ],
                ["sfx", mc.sfx, magic.state.sfx, null],
                ["confetti", mc.confetti, magic.state.confetti, null],
              ] as [MagicKind, string, boolean, string | null][]
            ).map(([kind, text, on, sub]) => (
              <button
                key={kind}
                type="button"
                disabled={magic.busy}
                onClick={() => magic.onAction(kind)}
                aria-pressed={kind === "palette" ? undefined : on}
                className={`flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-medium transition disabled:opacity-60 ${on ? "bg-purple-500/25 text-white ring-1 ring-purple-400/60 shadow-[0_0_12px_rgba(168,85,247,0.5)]" : "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"}`}
              >
                {text}
                {sub && (
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-purple-200">
                    {sub}
                  </span>
                )}
              </button>
            ))}
            {magic.busy && <Loader2 className="h-4 w-4 animate-spin text-purple-700 dark:text-purple-300" aria-hidden />}
          </div>
          <p className="px-1 text-[10px] text-white/45">{mc.hint}</p>
        </div>
      )}
      {(showInspect || showAnnotate) && <span className="h-5 w-px bg-white/15" aria-hidden />}
      <div className="flex items-center gap-1">
        {magic && (
          <button
            type="button"
            onClick={() => setMagicOpen((o) => !o)}
            aria-expanded={magicOpen}
            aria-label={mc.bar}
            title={mc.bar}
            className={btn(magicOpen)}
          >
            <Wand2 className="h-4 w-4" />
          </button>
        )}
        <PreviewMoreMenu
          lang={lang}
          dir={dir}
          fullscreen={fullscreen}
          onToggleFullscreen={onToggleFullscreen}
          shortcuts={shortcuts}
          onShortcuts={onShortcuts}
          theme={theme}
          onTheme={onTheme}
          triggerClassName={`${btn(false)} data-[state=open]:bg-white/15 data-[state=open]:text-white`}
        />
        {!inline && (
          <button
            type="button"
            onClick={() => fold(true)}
            aria-label={c.minimize}
            title={c.minimize}
            className={btn(false)}
          >
            <PanelBottomClose className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
