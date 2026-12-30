import { useEffect, useRef, useState } from "react";
import { GLASS_ICON_CHIP, GLASS_SMALL_CHIP } from "@/components/builder/glass-chip";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Undo2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { enhancePrompt } from "@/lib/projects.functions";
import { quickCopy } from "@/lib/quick/copy";
import { canEnhance, typingFrames } from "@/lib/quick/enhance";

/**
 * ✨ Magic wand next to the prompt: turns a short idea into a rich, ready-to-build spec, typed
 * into the box with a short animation, with "undo" to bring the original back.
 */
/** The wand's logic, for a button of its own or an item in a menu (the prompt bar's +). */
export function usePromptWand(value: string, onChange: (v: string) => void) {
  const { lang } = useI18n();
  const c = quickCopy(lang).wand;
  const fn = useServerFn(enhancePrompt);
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<{ original: string; enhanced: string } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );
  // Once the person edits the enhanced text, the undo chip goes away.
  useEffect(() => {
    if (undo && !busy && value !== undo.enhanced && !undo.enhanced.startsWith(value)) setUndo(null);
  }, [value, undo, busy]);

  const run = async () => {
    if (busy) return;
    if (!canEnhance(value)) {
      toast(c.tooShort);
      return;
    }
    const original = value;
    setBusy(true);
    try {
      const { text } = await fn({ data: { text: original.trim(), lang: lang as "he" } });
      const frames = typingFrames(text.length, 36);
      let i = 0;
      await new Promise<void>((resolve) => {
        timer.current = setInterval(() => {
          onChange(text.slice(0, frames[i]));
          i++;
          if (i >= frames.length) {
            if (timer.current) clearInterval(timer.current);
            resolve();
          }
        }, 28);
      });
      setUndo({ original, enhanced: text });
      toast.success(c.done, { duration: 1400 });
    } catch {
      toast.error(c.failed);
    } finally {
      setBusy(false);
    }
  };

  const undoChip =
    undo && !busy ? (
      <button
        type="button"
        onClick={() => {
          onChange(undo.original);
          setUndo(null);
        }}
        className={GLASS_SMALL_CHIP}
      >
        <Undo2 className="h-3.5 w-3.5" aria-hidden /> {c.undo}
      </button>
    ) : null;
  return { run, busy, label: c.button, working: c.working, undoChip };
}

export function PromptWand({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { run, busy, label, working, undoChip } = usePromptWand(value, onChange);
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" onClick={() => void run()} disabled={busy} aria-label={label} title={label} className={GLASS_ICON_CHIP}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Wand2 className="h-4 w-4" aria-hidden />}
      </button>
      {busy && <span className="hidden whitespace-nowrap text-xs text-muted-foreground sm:inline">{working}</span>}
      {undoChip}
    </div>
  );
}
