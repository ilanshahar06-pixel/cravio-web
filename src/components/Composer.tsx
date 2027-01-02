import { continueList } from "@/lib/list-continuation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import {
  ArrowUp,
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  PenLine,
  Play,
  LoaderCircle,
  Mic,
  Paperclip,
  Plus,
  Square,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useI18n, type Lang } from "@/lib/i18n";
import { fileKind, fileLabel } from "@/lib/file-tile";
import { ImageLightbox } from "@/components/chat/SentImages";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { MIC_COPY } from "@/lib/voice/mic";
import { createCtrlTap, promptShortcut } from "@/lib/prompt-shortcuts";
import { useUiPrefs } from "@/lib/ui-prefs";
import { localized } from "@/lib/langs";

const COMPOSER_COPY: Record<
  Lang,
  {
    attach: string;
    record: string;
    stopRecord: string;
    listening: string;
    send: string;
    sending: string;
    stop: string;
    hint: string;
    noVoice: string;
    photos: string;
    camera: string;
    files: string;
    cancel: string;
  }
> = localized({
  he: {
    attach: "צירוף קבצים",
    record: "הקלטה קולית",
    stopRecord: "עצירת הקלטה",
    listening: "מקשיב…",
    send: "שליחה",
    sending: "שולח…",
    stop: "עצור",
    hint: "Enter לשליחה · Shift+Enter לשורה חדשה",
    noVoice: "הדפדפן לא תומך בהקלטה קולית",
    photos: "ספריית תמונות",
    camera: "צילום תמונה",
    files: "בחירת קבצים",
    cancel: "ביטול",
  },
  en: {
    attach: "Attach files",
    record: "Voice input",
    stopRecord: "Stop recording",
    listening: "Listening…",
    send: "Send",
    sending: "Sending…",
    stop: "Stop",
    hint: "Enter to send · Shift+Enter for new line",
    noVoice: "Voice input isn't supported in this browser",
    photos: "Photo Library",
    camera: "Take Photo",
    files: "Choose Files",
    cancel: "Cancel",
  },
  ar: {
    attach: "إرفاق ملفات",
    record: "إدخال صوتي",
    stopRecord: "إيقاف التسجيل",
    listening: "أستمع…",
    send: "إرسال",
    sending: "جارٍ الإرسال…",
    stop: "إيقاف",
    hint: "Enter للإرسال · Shift+Enter لسطر جديد",
    noVoice: "الإدخال الصوتي غير مدعوم في هذا المتصفح",
    photos: "مكتبة الصور",
    camera: "التقاط صورة",
    files: "اختيار ملفات",
    cancel: "إلغاء",
  },
  ru: {
    attach: "Прикрепить файлы",
    record: "Голосовой ввод",
    stopRecord: "Остановить запись",
    listening: "Слушаю…",
    send: "Отправить",
    sending: "Отправка…",
    stop: "Стоп",
    hint: "Enter — отправить · Shift+Enter — новая строка",
    noVoice: "Голосовой ввод не поддерживается этим браузером",
    photos: "Медиатека",
    camera: "Сделать фото",
    files: "Выбрать файлы",
    cancel: "Отмена",
  },
  es: {
    attach: "Adjuntar archivos",
    record: "Entrada de voz",
    stopRecord: "Detener grabación",
    listening: "Escuchando…",
    send: "Enviar",
    sending: "Enviando…",
    stop: "Detener",
    hint: "Enter para enviar · Shift+Enter para nueva línea",
    noVoice: "La entrada de voz no es compatible con este navegador",
    photos: "Fototeca",
    camera: "Hacer foto",
    files: "Elegir archivos",
    cancel: "Cancelar",
  },
});

/**
 * Cravio's one prompt bar, used on the home page, in the builder and in both advisories:
 * the text on top; + (files) and the mic on one side, the send button on the other.
 * Pages add their own pieces through `files` (chips above the text) and `extra` (e.g. the model picker).
 */
export function Composer({
  value,
  onChange,
  onSubmit,
  canSend,
  busy = false,
  placeholders,
  onAttach,
  onAttachFiles,
  attachAccept,
  onPaste,
  files,
  extra,
  loading = false,
  onStop,
  queueButton,
  textareaRef,
  compact = false,
  disabled = false,
  maxLength,
  autoFocus = false,
  plusActions,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  canSend: boolean;
  /** Shows a spinner on the send button. */
  busy?: boolean;
  /** One placeholder, or several that rotate while the bar is empty. */
  placeholders: string[];
  onAttach?: () => void;
  /**
   * With this, + opens Cravio's own menu (Photo Library, Take Photo, Choose Files): a dark-glass
   * action sheet on phones and a popover right above + on bigger screens.
   */
  onAttachFiles?: (files: File[]) => void;
  /** What "Choose Files" accepts. */
  attachAccept?: string;
  onPaste?: (e: ClipboardEvent<HTMLTextAreaElement>) => void;
  files?: ReactNode;
  extra?: ReactNode;
  /** While something runs, the send button becomes a stop button. */
  loading?: boolean;
  onStop?: () => void;
  queueButton?: ReactNode;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  /** A smaller version for side panels. */
  compact?: boolean;
  disabled?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  /**
   * More actions for the + button (e.g. scan a sketch, improve the idea). With them, + opens a
   * small menu: attach files first, then these. Without them, + opens the file picker directly.
   */
  plusActions?: { id: string; icon: ReactNode; label: string; onSelect: () => void; busy?: boolean }[];
}) {
  const { dir } = useI18n();
  const { lang } = useI18n();
  const copy = COMPOSER_COPY[lang] ?? COMPOSER_COPY.en;
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const ref = textareaRef ?? ownRef;
  const ctrlTap = useRef(createCtrlTap());
  const [focused, setFocused] = useState(false);
  const { enterKey } = useUiPrefs();
  const [placeholder, setPlaceholder] = useState(0);
  // + opens the device's own picker right away (on phones it offers photos, camera and files).
  const fileInput = useRef<HTMLInputElement>(null);
  const picked = (input: HTMLInputElement) => {
    const list = input.files ? Array.from(input.files) : [];
    input.value = "";
    if (list.length) onAttachFiles?.(list);
  };
  const valueRef = useRef(value);
  valueRef.current = value;

  const speech = useSpeechInput(lang, (text) => {
    const prev = valueRef.current;
    onChange(prev ? `${prev.trimEnd()} ${text}` : text);
  });

  // A mic problem is shown once, in plain words.
  useEffect(() => {
    if (!speech.error) return;
    toast.error(speech.error, { id: "cravio-mic" });
    speech.clearError();
  }, [speech.error, speech]);

  useEffect(() => {
    if (value || placeholders.length < 2) return;
    const id = window.setInterval(() => setPlaceholder((i) => (i + 1) % placeholders.length), 3200);
    return () => window.clearInterval(id);
  }, [value, placeholders.length]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, compact ? 180 : 240)}px`;
  }, [value, ref, compact]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus, ref]);

  function submit() {
    if (!canSend) return;
    speech.stop();
    onSubmit();
  }

  const shown = placeholders[placeholder % Math.max(1, placeholders.length)] ?? "";
  const pad = compact ? "px-4" : "px-5";
  const round = compact ? "rounded-[1.5rem]" : "rounded-[1.75rem]";

  return (
    <div className="relative w-full">
      {!compact && (
        <div
          className={`home-prompt-glow pointer-events-none absolute -inset-4 rounded-[2.5rem] blur-3xl transition-opacity duration-700 ${focused ? "opacity-100" : "opacity-50"}`}
        />
      )}
      <div
        className={`home-ring relative ${round} p-px transition-shadow ${focused ? "home-neon" : ""}`}
      >
        <div className={`relative ${round} bg-popover/90 backdrop-blur-2xl`}>
          {files && <div className={`flex flex-wrap gap-2 ${pad} pt-4`}>{files}</div>}
          <div className={`relative ${pad} ${compact ? "pt-3.5" : "pt-5"}`}>
            {!value && (
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-x-0 ${pad} ${compact ? "top-3.5 text-[15px]" : "top-5 text-base sm:text-lg"} text-muted-foreground/70`}
              >
                {speech.state !== "idle" ? (
                  <span className="text-primary">
                    {speech.state === "recording"
                      ? MIC_COPY[lang].recording
                      : speech.state === "transcribing"
                        ? MIC_COPY[lang].transcribing
                        : copy.listening}
                  </span>
                ) : (
                  <span key={placeholder} className="home-placeholder block truncate">
                    {shown}
                  </span>
                )}
              </div>
            )}
            <textarea
              ref={ref}
              value={value}
              rows={compact ? 1 : 3}
              disabled={disabled}
              maxLength={maxLength}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onPaste={onPaste}
              onKeyUp={(e) => {
                if (!ctrlTap.current.up(e.key)) return;
                const area = e.currentTarget;
                const start = area.selectionStart;
                onChange(`${value.slice(0, start)}\n${value.slice(area.selectionEnd)}`);
                requestAnimationFrame(() => {
                  area.selectionStart = area.selectionEnd = start + 1;
                });
              }}
              onKeyDown={(e) => {
                ctrlTap.current.down(e.key, e.repeat);
                // Lists continue like in notes apps; Enter on an empty item ends the list.
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.altKey
                ) {
                  const area = e.currentTarget;
                  const edit = continueList(value, area.selectionStart, area.selectionEnd);
                  if (edit) {
                    e.preventDefault();
                    onChange(edit.value);
                    requestAnimationFrame(() => {
                      area.selectionStart = area.selectionEnd = edit.caret;
                    });
                    return;
                  }
                }
                const action = promptShortcut({
                  key: e.key,
                  ctrlKey: e.ctrlKey,
                  metaKey: e.metaKey,
                  shiftKey: e.shiftKey,
                  altKey: e.altKey,
                  isComposing: e.nativeEvent.isComposing,
                  repeat: e.repeat,
                  isMobile: window.matchMedia("(pointer: coarse)").matches,
                  enterKey,
                });
                if (!action) return;
                e.preventDefault();
                if (action === "stop") {
                  if (loading) onStop?.();
                  return;
                }
                submit();
              }}
              aria-label={placeholders[0]}
              className={`block w-full resize-none bg-transparent leading-relaxed caret-primary outline-none placeholder:text-transparent disabled:opacity-60 ${compact ? "min-h-[28px] text-base sm:text-[15px]" : "min-h-[84px] text-base sm:text-lg"}`}
            />
          </div>
          <div
            className={`flex flex-nowrap items-center gap-1 sm:gap-1.5 ${compact ? "px-2 pb-2.5 pt-1.5 sm:px-2.5" : "px-2 pb-3 pt-2 sm:px-4"}`}
          >
            {/* Pinned start: attach and voice never scroll away. */}
            <div className="flex shrink-0 items-center gap-1.5">
              {onAttachFiles && (
                <>
                  <input
                    ref={fileInput}
                    type="file"
                    multiple
                    hidden
                    {...(attachAccept ? { accept: attachAccept } : {})}
                    onChange={(e) => picked(e.currentTarget)}
                  />
                </>
              )}
              {(onAttach || onAttachFiles) && plusActions?.length ? (
                <DropdownMenu dir={dir} modal={false}>
                  <DropdownMenuTrigger
                    title={copy.attach}
                    aria-label={copy.attach}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition hover:border-primary/50 hover:text-foreground data-[state=open]:rotate-45 data-[state=open]:border-primary/50 data-[state=open]:text-foreground"
                  >
                    <Plus className="h-5 w-5 transition-transform" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    side="top"
                    align="start"
                    sideOffset={8}
                    collisionPadding={12}
                    className="z-[80] w-60 max-w-[calc(100vw-24px)] rounded-2xl border border-white/10 bg-[#140d24]/95 p-1.5 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85),0_0_30px_-12px_rgba(168,85,247,0.45)] backdrop-blur-2xl"
                  >
                    <DropdownMenuItem
                      className="min-h-11 cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 text-sm text-white/85 focus:bg-white/10 focus:text-white sm:min-h-10"
                      onSelect={() => (onAttachFiles ? fileInput.current?.click() : onAttach?.())}
                    >
                      <Paperclip className="text-white/60" />
                      {copy.attach}
                    </DropdownMenuItem>
                    {plusActions.map((a) => (
                      <DropdownMenuItem
                        key={a.id}
                        disabled={a.busy}
                        className="min-h-11 cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 text-sm text-white/85 focus:bg-white/10 focus:text-white sm:min-h-10"
                        onSelect={a.onSelect}
                      >
                        {a.busy ? <LoaderCircle className="animate-spin text-white/60" /> : a.icon}
                        {a.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (onAttach || onAttachFiles) && (
                <span className="relative">
                  <button
                    type="button"
                    onClick={() => (onAttachFiles ? fileInput.current?.click() : onAttach?.())}
                    title={copy.attach}
                    aria-label={copy.attach}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition hover:rotate-90 hover:border-primary/50 hover:text-foreground"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => (speech.supported ? speech.toggle() : toast.error(copy.noVoice))}
                title={speech.listening ? copy.stopRecord : copy.record}
                aria-label={speech.listening ? copy.stopRecord : copy.record}
                aria-pressed={speech.listening}
                className={`relative flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border transition ${speech.listening ? "home-neon border-accent/50 bg-accent/15 px-3 text-accent" : "w-10 border-border bg-secondary/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}
              >
                {speech.listening ? (
                  <>
                    <span className="flex h-4 items-center gap-[3px]">
                      {[0, 0.15, 0.3, 0.45].map((delay) => (
                        <span
                          key={delay}
                          className="home-sound-bar block h-4 w-[3px] rounded-full bg-accent"
                          style={{ animationDelay: `${delay}s` }}
                        />
                      ))}
                    </span>
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </>
                ) : (
                  <Mic className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>
            {/* Between the pinned ends, the action chips slide sideways and never wrap. */}
            <div className="composer-slider flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto py-0.5 sm:gap-1.5 sm:px-0.5 scrollbar-none [&>*]:shrink-0">
              {extra}
            </div>
            {/* Pinned end: queue, stop and send. */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {!compact && (
                <span className="hidden whitespace-nowrap text-[11px] text-muted-foreground/60 xl:inline">
                  {copy.hint}
                </span>
              )}
              {queueButton}
              {loading && onStop ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={copy.stop}
                  title={copy.stop}
                  className="grid h-11 w-11 place-items-center rounded-full border border-destructive/50 bg-destructive/15 text-destructive transition hover:bg-destructive/25"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canSend}
                  aria-label={busy ? copy.sending : copy.send}
                  title={busy ? copy.sending : copy.send}
                  className={`group relative grid h-11 w-11 place-items-center overflow-hidden rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${canSend ? "home-send text-primary-foreground hover:scale-105 active:scale-95" : "cursor-not-allowed bg-muted text-muted-foreground/50"}`}
                >
                  {canSend && <span className="home-shimmer absolute inset-0" />}
                  {busy ? (
                    <LoaderCircle className="relative h-5 w-5 animate-spin" />
                  ) : (
                    <ArrowUp
                      className="relative h-5 w-5 transition group-hover:-translate-y-0.5"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The icon for a file that is not a picture. */
export function FileKindIcon({ name, mime, className = "h-5 w-5" }: { name: string; mime?: string; className?: string }) {
  const kind = fileKind(name, mime);
  const Icon =
    kind === "video" ? FileVideo
    : kind === "audio" ? FileAudio
    : kind === "archive" ? FileArchive
    : kind === "sheet" ? FileSpreadsheet
    : kind === "code" ? FileCode
    : kind === "image" ? FileImage
    : kind === "pdf" || kind === "text" ? FileText
    : File;
  return <Icon className={className} aria-hidden />;
}

/**
 * A file waiting to be sent. A picture shows only itself (tap to see it big, ✕ to remove, and the
 * markup button to draw on it); any other file is a small tile with its type, its name on hover.
 */
export function AttachmentChip({
  name,
  image,
  mime,
  video,
  videoId,
  removeLabel,
  onRemove,
  annotateLabel,
  onAnnotate,
}: {
  name: string;
  image?: string;
  mime?: string;
  /** The picture is a still of a video. */
  video?: boolean;
  /** The video itself, kept on this device: a tap plays it. */
  videoId?: string;
  removeLabel: string;
  onRemove: () => void;
  /** Images can be drawn on before they are sent. */
  annotateLabel?: string;
  onAnnotate?: () => void;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  // On a phone there is no hover, so ✕ is always shown; with a mouse it appears on hover or focus.
  const removeBtn = (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`${removeLabel}: ${name}`}
      title={removeLabel}
      className="absolute -end-1.5 -top-1.5 z-10 grid h-6 w-6 place-items-center rounded-full border border-border bg-popover text-foreground shadow-md transition hover:bg-destructive hover:text-destructive-foreground focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/att:opacity-100"
    >
      <X className="h-3.5 w-3.5" />
    </button>
  );
  if (image) {
    return (
      <span className="group/att relative block h-16 w-16 shrink-0" title={name}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={name}
          className="block h-16 w-16 overflow-hidden rounded-xl border border-border bg-secondary/60 shadow-sm transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          <img src={image} alt="" className="h-full w-full object-cover" />
          {video && (
            <span className="absolute inset-0 m-auto grid h-7 w-7 place-items-center rounded-full" style={{ background: "rgba(0,0,0,.6)", color: "#fff" }} aria-hidden>
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          )}
        </button>
        {onAnnotate && annotateLabel && (
          <button
            type="button"
            onClick={onAnnotate}
            aria-label={annotateLabel}
            title={annotateLabel}
            className="absolute bottom-1 start-1 grid h-6 w-6 place-items-center rounded-full border border-purple-400/60 bg-[#140d24]/85 text-purple-100 shadow-[0_0_10px_rgba(168,85,247,.5)] backdrop-blur transition hover:bg-purple-500/40"
          >
            <PenLine className="h-3 w-3" />
          </button>
        )}
        {removeBtn}
        {open && <ImageLightbox image={{ name, mime: mime ?? "image/*", dataUrl: image, ...(videoId ? { video: videoId } : {}) }} lang={lang} onClose={() => setOpen(false)} />}
      </span>
    );
  }
  return (
    <span
      className="group/att relative flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-secondary/60 text-primary"
      title={name}
    >
      <FileKindIcon name={name} mime={mime} />
      <span className="text-[10px] font-bold tracking-wide text-muted-foreground">{fileLabel(name)}</span>
      <span className="sr-only">{name}</span>
      {removeBtn}
    </span>
  );
}

