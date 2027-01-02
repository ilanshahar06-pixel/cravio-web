import { useRef, useState, type ClipboardEvent } from "react";
import { FileText, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useWindowFileDrop } from "@/components/DropOverlay";
import { toast } from "sonner";
import { AttachmentChip, FileKindIcon } from "@/components/Composer";
import { ImageLightbox, PlayBadge } from "@/components/chat/SentImages";
import { fileLabel } from "@/lib/file-tile";
import { uploadProblemText } from "@/lib/chat-uploads";
import { MAX_ADVISORY_FILE_BYTES, MAX_ADVISORY_FILES, type AdvisoryAttachment } from "@/lib/advisory-chat";
import {
  ADVISORY_FILE_ACCEPT,
  AdvisoryFileError,
  attachmentSrc,
  readAdvisoryFile,
} from "@/lib/advisory-files";
import { VideoCard } from "@/components/chat/VideoCard";
import type { AdvisoryCopy } from "./copy";

/** Files waiting to be sent with the next advisory message: picking, pasting, dropping and the chips. */
export function useAdvisoryAttachments(copy: AdvisoryCopy, canAttach: () => boolean) {
  const { lang } = useI18n();
  const [pending, setPending] = useState<AdvisoryAttachment[]>([]);
  const [reading, setReading] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const countRef = useRef(0);
  countRef.current = pending.length;

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0 || !canAttach()) return;
    const room = MAX_ADVISORY_FILES - countRef.current;
    if (files.length > room) toast(copy.tooManyFiles);
    const take = files.slice(0, Math.max(0, room));
    if (take.length === 0) return;
    setReading((n) => n + take.length);
    for (const file of take) {
      try {
        const attachment = await readAdvisoryFile(file);
        setPending((list) => (list.length < MAX_ADVISORY_FILES ? [...list, attachment] : list));
      } catch (error) {
        const name = error instanceof AdvisoryFileError ? error.fileName : file.name;
        toast.error(
          error instanceof AdvisoryFileError && error.upload
            ? uploadProblemText(lang, error.upload, name, MAX_ADVISORY_FILE_BYTES / (1024 * 1024))
          : error instanceof AdvisoryFileError && error.reason === "too_big"
            ? copy.fileTooBig(name)
            : copy.fileUnsupported(name),
        );
      } finally {
        setReading((n) => n - 1);
      }
    }
  }

  const dragging = useWindowFileDrop((list) => void addFiles(list));

  return {
    pending,
    reading,
    dragging,
    clear: () => setPending([]),
    pick: () => {
      if (canAttach()) inputRef.current?.click();
    },
    /** Files chosen from the composer's + menu (photos, camera or files). */
    add: (list: File[]) => void addFiles(list),
    accept: ADVISORY_FILE_ACCEPT,
    onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
      const files = Array.from(e.clipboardData.files);
      if (files.length === 0) return;
      e.preventDefault();
      void addFiles(files);
    },
    /** Kept for callers; dropping anywhere on the window is handled by useWindowFileDrop. */
    dropProps: {},
    input: (
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ADVISORY_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void addFiles(e.target.files);
          e.target.value = "";
        }}
      />
    ),
    chips:
      pending.length > 0 || reading > 0 ? (
        <>
          {pending.map((f, i) => (
            <AttachmentChip
              key={`${f.name}-${i}`}
              name={f.name}
              mime={f.mediaType}
              video={!!f.parts}
              videoId={f.video}
              image={attachmentSrc(f) ?? undefined}
              removeLabel={copy.removeFile}
              onRemove={() => setPending((list) => list.filter((_, j) => j !== i))}
            />
          ))}
          {reading > 0 && (
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-secondary/60">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </span>
          )}
        </>
      ) : undefined,
  };
}

/** A sent file in the chat: the picture itself, or a name card (also for pictures from an earlier visit). */
export function AttachmentView({ file }: { file: AdvisoryAttachment }) {
  const src = attachmentSrc(file);
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  if (src) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} aria-label={file.name} title={file.name} className="relative block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          <img src={src} alt={file.name} className="max-h-56 max-w-[16rem] rounded-2xl border border-border object-cover transition hover:border-primary/60" />
          {file.video && <PlayBadge />}
        </button>
        {open && <ImageLightbox image={{ name: file.name, mime: file.mediaType, dataUrl: src, ...(file.video ? { video: file.video } : {}) }} lang={lang} onClose={() => setOpen(false)} />}
      </>
    );
  }
  // A video from an earlier visit: its still is gone, but the video may still be on this device.
  if (file.video) return <VideoCard id={file.video} name={file.name} />;
  return (
    <span className="flex h-16 max-w-[14rem] items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-3 text-sm" title={file.name}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
        <FileKindIcon name={file.name} mime={file.mediaType} className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium" dir="auto">
          {file.name}
        </span>
        <span className="block text-xs uppercase text-muted-foreground">{file.kind === "pdf" ? "PDF" : fileLabel(file.name)}</span>
      </span>
    </span>
  );
}

