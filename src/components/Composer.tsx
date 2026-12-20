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
import { createPortal } from "react-dom";
import {
  ArrowUp,
  Camera,
  File,
  FolderOpen,
  Images,
  LoaderCircle,
  Mic,
  Plus,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n, type Lang } from "@/lib/i18n";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { createCtrlTap, promptShortcut } from "@/lib/prompt-shortcuts";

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
> = {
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
};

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
}) {
  const { lang } = useI18n();
  const copy = COMPOSER_COPY[lang] ?? COMPOSER_COPY.he;
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const ref = textareaRef ?? ownRef;
  const ctrlTap = useRef(createCtrlTap());
  const [focused, setFocused] = useState(false);
  const [placeholder, setPlaceholder] = useState(0);
  const [attachMenu, setAttachMenu] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!attachMenu) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAttachMenu(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [attachMenu]);
  const picked = (input: HTMLInputElement) => {
    const list = input.files ? Array.from(input.files) : [];
    input.value = "";
    if (list.length) onAttachFiles?.(list);
  };
  const choose = (input: HTMLInputElement | null) => {
    setAttachMenu(false);
    input?.click();
  };
  const valueRef = useRef(value);
  valueRef.current = value;

  const speech = useSpeechInput(lang, (text) => {
    const prev = valueRef.current;
    onChange(prev ? `${prev.trimEnd()} ${text}` : text);
  });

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
                {speech.listening ? (
                  <span className="text-primary">{copy.listening}</span>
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
                    ref={photoInput}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => picked(e.currentTarget)}
                  />
                  <input
                    ref={cameraInput}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    hidden
                    onChange={(e) => picked(e.currentTarget)}
                  />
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
              {(onAttach || onAttachFiles) && (
                <span className="relative">
                  <button
                    type="button"
                    aria-haspopup={onAttachFiles ? "menu" : undefined}
                    aria-expanded={onAttachFiles ? attachMenu : undefined}
                    onClick={() => (onAttachFiles ? setAttachMenu((o) => !o) : onAttach?.())}
                    title={copy.attach}
                    aria-label={copy.attach}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition hover:rotate-90 sm:h-10 sm:w-10 hover:border-primary/50 hover:text-foreground"
                  >
                    <Plus
                      className={`h-4 w-4 transition-transform sm:h-5 sm:w-5 ${attachMenu ? "rotate-45" : ""}`}
                    />
                  </button>
                  {attachMenu && (
                    <AttachMenu
                      copy={copy}
                      onClose={() => setAttachMenu(false)}
                      onPhotos={() => choose(photoInput.current)}
                      onCamera={() => choose(cameraInput.current)}
                      onFiles={() => choose(fileInput.current)}
                    />
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={() => (speech.supported ? speech.toggle() : toast.error(copy.noVoice))}
                title={speech.listening ? copy.stopRecord : copy.record}
                aria-label={speech.listening ? copy.stopRecord : copy.record}
                aria-pressed={speech.listening}
                className={`relative flex h-8 shrink-0 items-center justify-center gap-2 rounded-full border transition sm:h-10 ${speech.listening ? "home-neon border-accent/50 bg-accent/15 px-3 text-accent" : "w-8 border-border sm:w-10 bg-secondary/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}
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
                  className="grid h-9 w-9 place-items-center rounded-full border border-destructive/50 sm:h-11 sm:w-11 bg-destructive/15 text-destructive transition hover:bg-destructive/25"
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
                  className={`group relative grid h-9 w-9 place-items-center sm:h-11 sm:w-11 overflow-hidden rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${canSend ? "home-send text-primary-foreground hover:scale-105 active:scale-95" : "cursor-not-allowed bg-muted text-muted-foreground/50"}`}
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

/** A file waiting to be sent: a small picture or a file icon, its name, and a remove button. */
export function AttachmentChip({
  name,
  image,
  removeLabel,
  onRemove,
  annotateLabel,
  onAnnotate,
}: {
  name: string;
  image?: string;
  removeLabel: string;
  onRemove: () => void;
  /** Images can be drawn on before they are sent. */
  annotateLabel?: string;
  onAnnotate?: () => void;
}) {
  return (
    <span className="flex items-center gap-2 rounded-xl border border-border bg-secondary/60 py-1.5 pe-1.5 ps-2 text-xs text-muted-foreground">
      {image ? (
        <img src={image} alt="" className="h-6 w-6 rounded-md object-cover" />
      ) : (
        <File className="h-3.5 w-3.5 text-primary" />
      )}
      <span className="max-w-36 truncate" dir="auto">
        {name}
      </span>
      {image && onAnnotate && annotateLabel && (
        <button
          type="button"
          onClick={onAnnotate}
          className="whitespace-nowrap rounded-lg border border-purple-400/50 bg-purple-500/15 px-2 py-0.5 text-[11px] font-semibold text-purple-100 shadow-[0_0_10px_rgba(168,85,247,.35)] transition hover:bg-purple-500/30"
        >
          {annotateLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="grid h-5 w-5 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={removeLabel}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

/**
 * The + menu. Phones: a dark-glass action sheet from the bottom of the visible screen (it never
 * covers the text being written). Bigger screens: a small popover right above the + button.
 */
function AttachMenu({
  copy,
  onClose,
  onPhotos,
  onCamera,
  onFiles,
}: {
  copy: { photos: string; camera: string; files: string; cancel: string; attach: string };
  onClose: () => void;
  onPhotos: () => void;
  onCamera: () => void;
  onFiles: () => void;
}) {
  const items = [
    { id: "photos", label: copy.photos, icon: Images, run: onPhotos },
    { id: "camera", label: copy.camera, icon: Camera, run: onCamera },
    { id: "files", label: copy.files, icon: FolderOpen, run: onFiles },
  ];
  const row =
    "flex w-full items-center gap-3 px-4 text-start text-white/90 transition hover:bg-white/[0.06] focus-visible:bg-white/[0.08] focus-visible:outline-none";
  return (
    <>
      {/* Phones: action sheet (on <body>, so no blurred parent can trap it). */}
      {createPortal(
        <div className="fixed inset-0 z-[90] sm:hidden" role="presentation">
          <button
            type="button"
            aria-label={copy.cancel}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <div
            role="menu"
            aria-label={copy.attach}
            className="absolute inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] space-y-2"
          >
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-background/80 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl">
              {items.map(({ id, label, icon: Icon, run }, i) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  onClick={run}
                  className={`${row} h-14 text-[16px] ${i ? "border-t border-white/[0.07]" : ""}`}
                >
                  <Icon className="h-5 w-5 text-purple-300" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-14 w-full rounded-2xl border border-white/10 bg-background/85 text-[16px] font-semibold text-white shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl"
            >
              {copy.cancel}
            </button>
          </div>
        </div>,
        document.body,
      )}
      {/* Bigger screens: popover above +. */}
      <div className="fixed inset-0 z-40 hidden sm:block" role="presentation" onClick={onClose} />
      <div
        role="menu"
        aria-label={copy.attach}
        className="absolute bottom-full start-0 z-50 mb-2 hidden w-52 overflow-hidden rounded-2xl border border-white/10 bg-background/80 py-1 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl sm:block"
      >
        {items.map(({ id, label, icon: Icon, run }) => (
          <button
            key={id}
            type="button"
            role="menuitem"
            onClick={run}
            className={`${row} h-10 text-sm`}
          >
            <Icon className="h-4 w-4 text-purple-300" aria-hidden />
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
