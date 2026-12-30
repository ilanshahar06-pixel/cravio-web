import { useEffect, useMemo, useRef, useState } from "react";
import { Check, LoaderCircle, SlidersHorizontal, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import { useEscape } from "@/hooks/useEscape";
import type { Lang } from "@/lib/i18n";
import {
  ACCENT_PRESETS,
  QUICK_TWEAK_COPY,
  TITLE_MAX,
  TWEAK_SCALES,
  applyQuickTweaks,
  detectAccent,
  isNoTweak,
  pushTweak,
  readScale,
  readTitle,
  startTweaks,
  undoTweak,
  type QuickTweaks,
} from "@/lib/quick-tweak";

/**
 * "Quick Tweak": a small panel beside the preview's address bar for the title, the accent color and
 * the size. Every change shows in the preview at once (through onPreview); Save sends only the
 * chosen settings, which the server applies to the saved code — free, no AI, no credits.
 */
export function QuickTweakPanel({
  lang,
  dir,
  code,
  onPreview,
  onSave,
}: {
  lang: Lang;
  dir: "rtl" | "ltr";
  code: string;
  /** The code to show in the preview while tweaking; null shows the saved creation again. */
  onPreview: (code: string | null) => void;
  /** Saves the settings; true when the creation changed. */
  onSave: (tweaks: QuickTweaks) => Promise<boolean>;
}) {
  const c = QUICK_TWEAK_COPY[lang] ?? QUICK_TWEAK_COPY.en;
  const [open, setOpen] = useState(false);
  const [hist, setHist] = useState(startTweaks);
  const [saving, setSaving] = useState(false);
  const titleTimer = useRef<number | undefined>(undefined);
  const [titleDraft, setTitleDraft] = useState("");

  const base = useMemo(() => ({ title: readTitle(code), accent: detectAccent(code), scale: readScale(code) }), [code]);
  const now = hist.now;
  const preview = useMemo(() => applyQuickTweaks(code, now), [code, now]);
  const dirty = !isNoTweak(code, now);

  // The preview follows the draft while the panel is open.
  useEffect(() => {
    onPreview(open && dirty ? preview : null);
  }, [open, dirty, preview, onPreview]);

  function reset() {
    setHist(startTweaks());
    setTitleDraft(base.title);
    onPreview(null);
  }
  function change(next: boolean) {
    if (next) {
      setHist(startTweaks());
      setTitleDraft(base.title);
    } else reset();
    setOpen(next);
  }
  // Typing changes the title live; one undo step per pause, not per letter.
  function typeTitle(v: string) {
    setTitleDraft(v);
    window.clearTimeout(titleTimer.current);
    titleTimer.current = window.setTimeout(() => setHist((h) => pushTweak(h, { title: v })), 350);
  }
  useEffect(() => () => window.clearTimeout(titleTimer.current), []);
  useEscape(open, () => change(false));

  async function save() {
    window.clearTimeout(titleTimer.current);
    const tweaks: QuickTweaks = { ...now, ...(titleDraft !== base.title ? { title: titleDraft } : {}) };
    if (isNoTweak(code, tweaks)) {
      toast(c.nothing);
      return;
    }
    setSaving(true);
    try {
      await onSave(tweaks);
      toast.success(c.saved);
      setOpen(false);
      reset();
    } catch {
      toast.error(c.error);
    } finally {
      setSaving(false);
    }
  }

  const accent = now.accent ?? base.accent;
  const scale = now.scale ?? base.scale;
  const label = "text-[11px] font-semibold uppercase tracking-wide text-foreground/50";

  return (
    <>
      <button
        type="button"
        onClick={() => change(!open)}
        aria-expanded={open}
        aria-controls="quick-tweak-panel"
        aria-label={c.button}
        className={`group relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold shadow-lg shadow-purple-900/20 backdrop-blur-xl transition ${open ? "border-purple-400/60 bg-purple-500/25 text-foreground" : "border-foreground/10 bg-[#120d1f]/80 text-foreground/75 hover:text-foreground"}`}
      >
        <SlidersHorizontal className="h-4 w-4" />
        {/* The word shows only on very wide screens; otherwise the icon, with the label on hover. */}
        <span className="sr-only min-[1536px]:not-sr-only">{c.button}</span>
        <span
          aria-hidden
          className="pointer-events-none absolute start-1/2 top-full z-30 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-foreground/10 bg-[#120d1f] px-2 py-1 text-[11px] font-semibold text-foreground opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100 rtl:translate-x-1/2 sm:block min-[1536px]:!hidden"
        >
          {c.button}
        </span>
      </button>
      {open && typeof document !== "undefined" && createPortal(
      <div
        id="quick-tweak-panel"
        role="dialog"
        aria-label={c.title}
        dir={dir}
        // Computer: a panel at the chat's side, so the preview stays in view. Phone: from the bottom, up to half the screen.
        className="fixed inset-x-0 bottom-0 z-[90] max-h-[50dvh] space-y-4 overflow-y-auto overscroll-contain rounded-t-3xl border border-foreground/10 bg-[#120d1f]/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-16px_40px_-10px_rgba(91,33,182,0.4)] backdrop-blur-xl animate-in slide-in-from-bottom-6 sm:inset-x-auto sm:bottom-auto sm:start-3 sm:top-20 sm:max-h-[calc(100dvh-6rem)] sm:w-80 sm:rounded-2xl sm:pb-4 sm:shadow-[0_16px_40px_-10px_rgba(91,33,182,0.4),0_0_30px_rgba(168,85,247,0.18)] sm:slide-in-from-bottom-0 sm:fade-in-0"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-base font-bold">{c.title}</p>
            <p className="text-xs text-foreground/55">{c.intro}</p>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">{c.free}</span>
        </div>

        <label className="block space-y-1.5">
          <span className={label}>{c.name}</span>
          <input
            value={titleDraft}
            onChange={(e) => typeTitle(e.target.value)}
            maxLength={TITLE_MAX}
            dir="auto"
            className="w-full rounded-xl border border-foreground/10 bg-black/30 px-3 py-2 text-base outline-none transition focus:border-purple-400/60 focus:ring-2 focus:ring-purple-400/25 sm:text-sm"
          />
        </label>

        <div className="space-y-1.5">
          <span className={label}>{c.accent}</span>
          {base.accent ? (
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setHist((h) => pushTweak(h, { accent: hex }))}
                  aria-label={hex}
                  aria-pressed={accent === hex}
                  className={`grid h-8 w-8 place-items-center rounded-full ring-offset-2 ring-offset-[#120d1f] transition ${accent === hex ? "ring-2 ring-foreground" : "hover:scale-110"}`}
                  style={{ background: hex, boxShadow: `0 0 14px -4px ${hex}` }}
                >
                  {accent === hex && <Check className="h-4 w-4 text-white drop-shadow" />}
                </button>
              ))}
              <label className="relative grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-foreground/30" title={c.custom}>
                <span className="sr-only">{c.custom}</span>
                <span aria-hidden className="h-5 w-5 rounded-full" style={{ background: accent ?? "transparent" }} />
                <input
                  type="color"
                  value={accent ?? "#a855f7"}
                  onChange={(e) => setHist((h) => pushTweak(h, { accent: e.target.value.toLowerCase() }))}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            </div>
          ) : (
            <p className="text-xs text-foreground/50">{c.noAccent}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className={label}>{c.size}</span>
          <div role="radiogroup" aria-label={c.size} className="grid grid-cols-3 gap-1 rounded-full border border-foreground/10 bg-black/20 p-1">
            {TWEAK_SCALES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scale === s}
                onClick={() => setHist((h) => pushTweak(h, { scale: s }))}
                className={`h-8 rounded-full text-xs font-semibold transition ${scale === s ? "bg-purple-500/30 text-foreground ring-1 ring-purple-400/60" : "text-foreground/60 hover:text-foreground"}`}
              >
                {c.scales[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-foreground/10 pt-3">
          <button
            type="button"
            onClick={() => {
              window.clearTimeout(titleTimer.current);
              const h = undoTweak(hist);
              setHist(h);
              setTitleDraft(h.now.title ?? base.title);
            }}
            disabled={!hist.past.length || saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4 rtl:-scale-x-100" /> {c.undo}
          </button>
          <button
            type="button"
            onClick={() => change(false)}
            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="h-4 w-4" /> {c.cancel}
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || (!dirty && titleDraft === base.title)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:opacity-95 disabled:opacity-45"
          >
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {c.save}
          </button>
        </div>
      </div>,
      document.body,
      )}
    </>
  );
}
