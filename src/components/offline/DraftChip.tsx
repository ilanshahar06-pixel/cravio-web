import { useCallback, useEffect, useRef, useState } from "react";
import { History, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DRAFT_COPY, draftToOffer, dropDraft, keepDraft } from "@/lib/offline-drafts";

const store = () => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

/**
 * Keeps a page's unsent prompt on the device and offers it back when the page opens.
 * `sent()` clears it after a successful send.
 */
export function useOfflineDraft(scope: string, value: string, setValue: (v: string) => void) {
  const [offer, setOffer] = useState<string | null>(null);
  const checked = useRef(false);
  // After hydration: is there a draft that isn't already in the box?
  useEffect(() => {
    checked.current = true;
    setOffer(draftToOffer(store(), scope, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);
  useEffect(() => {
    if (!checked.current) return;
    // While a draft is offered, an empty box must not wipe it.
    if (offer !== null && !value.trim()) return;
    const id = window.setTimeout(() => keepDraft(store() as Storage | null, scope, value), 300);
    return () => window.clearTimeout(id);
  }, [scope, value, offer]);
  const restore = useCallback(() => {
    if (offer !== null) setValue(offer);
    setOffer(null);
  }, [offer, setValue]);
  const discard = useCallback(() => {
    dropDraft(store(), scope);
    setOffer(null);
  }, [scope]);
  const sent = useCallback(() => {
    dropDraft(store(), scope);
    setOffer(null);
  }, [scope]);
  return { offer, restore, discard, sent };
}

/** "You have an unsent prompt · Restore · Discard", shown above a composer. */
export function DraftChip({ offer, onRestore, onDiscard, className = "" }: { offer: string | null; onRestore: () => void; onDiscard: () => void; className?: string }) {
  const { lang, dir } = useI18n();
  const c = DRAFT_COPY[lang] ?? DRAFT_COPY.en;
  if (!offer) return null;
  return (
    <div dir={dir} role="status" className={`flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-foreground backdrop-blur-xl ${className}`}>
      <History className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{c.saved}</span>
        <span className="block truncate text-xs text-muted-foreground" dir="auto">“{offer.slice(0, 140)}”</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={onRestore} className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          {c.restore}
        </button>
        <button type="button" onClick={onDiscard} aria-label={c.discard} title={c.discard} className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-2.5 py-1 text-xs font-semibold text-foreground/75 hover:bg-foreground/10">
          <X className="h-3 w-3" /> <span className="max-sm:sr-only">{c.discard}</span>
        </button>
      </span>
    </div>
  );
}
