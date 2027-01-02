// A sent video known only by its name (from an earlier visit): a card that opens and plays it.
import { useState } from "react";
import { Play } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ImageLightbox } from "./SentImages";
import { VIDEO_VIEW_COPY } from "./VideoView";

export function VideoCard({ id, name }: { id: string; name: string }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const label = VIDEO_VIEW_COPY[lang].watch;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${label}: ${name}`}
        className="flex h-16 max-w-[14rem] items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-3 text-start text-sm text-foreground transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
          <Play className="h-4 w-4 fill-current" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium" dir="auto">{name}</span>
          <span className="block text-xs text-muted-foreground">{label}</span>
        </span>
      </button>
      {open && <ImageLightbox image={{ name, mime: "image/jpeg", dataUrl: "", video: id }} lang={lang} onClose={() => setOpen(false)} />}
    </>
  );
}
