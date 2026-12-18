import { useRef } from "react";
import { ScanLine } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { TOOLS_COPY } from "@/lib/tools/copy";

/** Shrinks a photo to at most `max` px on its long side, as JPEG, so vision models read it fast. */
export async function shrinkImage(file: File, max = 1600): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Paper to App: opens the camera (or a photo) and hands the sketch to the prompt bar. */
export function SketchScanButton({
  onSketch,
}: {
  onSketch: (dataUrl: string, prompt: string) => void;
}) {
  const { lang } = useI18n();
  const c = TOOLS_COPY[lang];
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            onSketch(await shrinkImage(f), c.scanPrompt);
          } catch {
            toast.error("📷 ✗");
          }
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        title={c.scanHint}
        aria-label={c.scan}
        className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 text-sm text-muted-foreground backdrop-blur-xl transition hover:border-primary/50 hover:bg-white/10 hover:text-foreground"
      >
        <ScanLine className="h-4 w-4 text-accent" />
        <span className="hidden sm:inline">{c.scan}</span>
      </button>
    </>
  );
}
