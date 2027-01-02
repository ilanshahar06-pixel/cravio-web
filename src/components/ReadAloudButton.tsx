// The speaker button under an answer: reads it aloud in a natural voice, and stops it.
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Loader2, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useI18n } from "@/lib/i18n";
import { readAloud } from "@/lib/voice/voice.functions";
import { readUiPrefs } from "@/lib/ui-prefs";
import { currentReading, naturalClip, READ_COPY, readAnswer, readingPieces, stopReading, subscribeReading } from "@/lib/voice/read-aloud";

export function ReadAloudButton({ content, className }: { content: string; className: string }) {
  const { lang } = useI18n();
  const c = READ_COPY[lang];
  const id = useId();
  const speak = useServerFn(readAloud);
  const now = useSyncExternalStore(subscribeReading, currentReading, () => null);
  const mine = now?.id === id ? now.state : null;

  // Leaving the chat stops its voice.
  const active = useRef(false);
  active.current = mine !== null;
  useEffect(() => () => { if (active.current) stopReading(); }, []);

  if (!readingPieces(content).length) return null;
  const label = mine === "loading" ? c.loading : mine ? c.stop : c.read;
  return (
    <button
      type="button"
      className={`${className} ${mine ? "text-purple-600 dark:text-purple-300" : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={mine !== null}
      onClick={async () => {
        if (mine) return stopReading();
        const ok = await readAnswer(id, content, lang, readUiPrefs().voice, naturalClip(speak));
        if (!ok) toast.error(c.failed);
      }}
    >
      {mine === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : mine ? (
        <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
      ) : (
        <Volume2 className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}
