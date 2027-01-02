// Files picked, dropped or pasted into a prompt bar are prepared on the device one by one (big
// pictures made smaller, videos read from start to end, ZIPs unpacked), with a progress tile and a
// clear message for anything that can't be sent.
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { attachmentChars, MAX_MESSAGE_CHARS, prepareFile, type BarAttachment } from "@/lib/attach-file";
import { uploadProblemText } from "@/lib/chat-uploads";
import { LARGE_FILE_COPY, MAX_PDF_BYTES, MB } from "@/lib/large-files";

export type Prep = { name: string; progress: number } | null;

export function useFilePrep() {
  const { lang } = useI18n();
  const c = LARGE_FILE_COPY[lang];
  const [prep, setPrep] = useState<Prep>(null);

  /** Prepares up to `room` files; each one ready is passed to `onReady` as soon as it is. */
  async function prepare(list: File[], room: number, onReady: (att: BarAttachment) => void, already: BarAttachment[] = []): Promise<void> {
    let used = already.reduce((n, a) => n + attachmentChars(a), 0);
    for (const f of list.slice(0, Math.max(0, room))) {
      setPrep({ name: f.name, progress: 0 });
      try {
        const r = await prepareFile(f, (p) => setPrep({ name: f.name, progress: p }));
        if (!r.ok && r.reason === "pdf") {
          toast.error(uploadProblemText(lang, r.problem, f.name, MAX_PDF_BYTES / MB));
          continue;
        }
        if (!r.ok) {
          toast.error(
            r.reason === "zip_empty" ? c.zipEmpty(f.name)
            : r.reason === "zip_broken" ? c.zipBroken(f.name)
            : r.reason === "video_failed" ? c.videoFailed(f.name)
            : c.tooBig(f.name, r.limit ?? "4MB"),
            { description: c.limits },
          );
          continue;
        }
        if (used + attachmentChars(r.att) > MAX_MESSAGE_CHARS) {
          toast.error(c.tooMuch);
          continue;
        }
        used += attachmentChars(r.att);
        onReady(r.att);
        if (r.note?.kind === "video") toast.success(c.videoDone(r.note.length, r.note.moments), { description: c.videoSound[r.note.sound] });
        else if (r.note?.kind === "zip") toast.success(c.zipDone(r.note.files, r.note.skipped));
        else if (r.note?.kind === "trimmed") toast(c.trimmed(f.name));
      } catch {
        toast.error(c.tooBig(f.name, "4MB"), { description: c.limits });
      }
    }
    setPrep(null);
  }

  return { prep, prepare };
}

/** The tile shown while a file is being prepared: a ring that fills up, the name on hover. */
export function PrepTile({ prep }: { prep: Prep }) {
  const { lang } = useI18n();
  if (!prep) return null;
  const pct = Math.round(Math.min(1, Math.max(0, prep.progress)) * 100);
  const label = LARGE_FILE_COPY[lang].reading(prep.name);
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      title={label}
      className="relative grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-primary/40 bg-secondary/60"
    >
      <svg viewBox="0 0 36 36" className="absolute inset-2 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3" className="text-border" />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${pct} 100`}
          className="text-primary transition-[stroke-dasharray] duration-300"
        />
      </svg>
      {pct > 0 ? (
        <span className="text-[11px] font-bold tabular-nums text-foreground">{pct}%</span>
      ) : (
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
      )}
    </span>
  );
}
