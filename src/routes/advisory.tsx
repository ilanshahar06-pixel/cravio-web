import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowUp,
  FileText,
  Loader2,
  LogIn,
  Paperclip,
  Mic,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Sparkles,
  Square,
  SquarePen,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader, fetchAppHeaderUser } from "@/components/AppHeader";
import { cravioConfirm } from "@/components/ConfirmHost";
import Markdown from "@/components/advisory/Markdown";
import { ChatSidebar } from "@/components/advisory/ChatSidebar";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { useI18n } from "@/lib/i18n";
import { generalAdvisoryChat } from "@/lib/projects.functions";
import {
  fallbackTitle,
  loadConversations,
  messagesForRequest,
  newConversationId,
  saveConversations,
  sortConversations,
  MAX_ADVISORY_FILES,
  MAX_ADVISORY_MESSAGE_CHARS,
  type AdvisoryAttachment,
  type AdvisoryConversation,
  type AdvisoryMsg,
} from "@/lib/advisory-chat";
import {
  ADVISORY_FILE_ACCEPT,
  AdvisoryFileError,
  attachmentSrc,
  readAdvisoryFile,
} from "@/lib/advisory-files";

export const Route = createFileRoute("/advisory")({
  head: () => ({
    meta: [
      { title: "Cravio Advisory · Your personal AI assistant" },
      {
        name: "description",
        content: "A free personal AI assistant for questions, ideas and advice — no credits used.",
      },
      { property: "og:title", content: "Cravio Advisory · Your personal AI assistant" },
      {
        property: "og:description",
        content: "A free personal AI assistant for questions, ideas and advice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdvisoryPage,
});

const SIDEBAR_KEY = "cravio_advisory_sidebar";
const NO_MESSAGES: AdvisoryMsg[] = [];
const DESKTOP_QUERY = "(min-width: 1024px)";

function browserStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function AdvisoryPage() {
  const { lang, dir } = useI18n();
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.he;
  const chatFn = useServerFn(generalAdvisoryChat);
  const user = useQuery({
    queryKey: ["app-header-user"],
    queryFn: fetchAppHeaderUser,
    staleTime: 30_000,
  });
  const userId = user.data?.id ?? null;

  const [conversations, setConversations] = useState<AdvisoryConversation[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [opener, setOpener] = useState<number | null>(null);
  const [pending, setPending] = useState<AdvisoryAttachment[]>([]);
  const [reading, setReading] = useState(0);
  const [dragging, setDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? NO_MESSAGES;
  const loading = loadingId !== null && loadingId === activeId;
  const failed = failedId !== null && failedId === activeId;

  // Load this user's saved conversations after hydration (localStorage is browser-only).
  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setActiveId(null);
      setLoadedFor(null);
      return;
    }
    setConversations(loadConversations(userId, browserStorage()));
    setActiveId(null);
    setLoadedFor(userId);
  }, [userId]);

  useEffect(() => {
    if (userId && loadedFor === userId) saveConversations(userId, conversations, browserStorage());
  }, [conversations, userId, loadedFor]);

  // A random opening line after hydration, then a new one every few seconds.
  useEffect(() => {
    const count = copy.openers.length;
    setOpener(Math.floor(Math.random() * count));
    const timer = window.setInterval(() => setOpener((i) => ((i ?? 0) + 1) % count), 6000);
    return () => window.clearInterval(timer);
  }, [copy.openers.length]);

  // The computer panel remembers whether it was hidden.
  useEffect(() => {
    if (browserStorage()?.getItem(SIDEBAR_KEY) === "closed") setDesktopOpen(false);
  }, []);

  useEffect(() => {
    if (messages.length > 0 || loading)
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, failed]);

  // Grow the textarea with its content, up to a cap.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const speech = useSpeechInput(lang, (text) =>
    setInput((prev) => (prev ? `${prev.trimEnd()} ${text}` : text)),
  );

  const updateConversation = useCallback(
    (id: string, change: (c: AdvisoryConversation) => AdvisoryConversation) => {
      setConversations((list) => sortConversations(list.map((c) => (c.id === id ? change(c) : c))));
    },
    [],
  );

  async function request(id: string, history: AdvisoryMsg[], wantTitle: boolean) {
    setLoadingId(id);
    setFailedId((f) => (f === id ? null : f));
    try {
      const res = await chatFn({ data: { messages: messagesForRequest(history), wantTitle } });
      updateConversation(id, (c) => ({
        ...c,
        title: res.title || c.title,
        messages: [...history, { role: "assistant", content: res.reply }],
        updatedAt: Date.now(),
      }));
    } catch (error) {
      setFailedId(id);
      toast.error(error instanceof Error && error.message ? error.message : copy.error);
    } finally {
      setLoadingId((l) => (l === id ? null : l));
    }
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0) return;
    if (!userId) {
      setNeedsSignIn(true);
      return;
    }
    const room = MAX_ADVISORY_FILES - pending.length;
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
          error instanceof AdvisoryFileError && error.reason === "too_big"
            ? copy.fileTooBig(name)
            : copy.fileUnsupported(name),
        );
      } finally {
        setReading((n) => n - 1);
      }
    }
    textareaRef.current?.focus();
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(e.clipboardData.files);
    if (files.length === 0) return;
    e.preventDefault();
    void addFiles(files);
  }

  function onDragOver(e: DragEvent) {
    if (!Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    setDragging(true);
  }

  function onDrop(e: DragEvent) {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    setDragging(false);
    void addFiles(e.dataTransfer.files);
  }

  function send(raw: string) {
    const text = raw.trim().slice(0, MAX_ADVISORY_MESSAGE_CHARS);
    if ((!text && pending.length === 0) || loading || reading > 0 || user.isPending) return;
    if (!userId) {
      setInput(text);
      setNeedsSignIn(true);
      return;
    }
    speech.stop();
    setInput("");
    const userMsg: AdvisoryMsg =
      pending.length > 0
        ? { role: "user", content: text, files: pending }
        : { role: "user", content: text };
    setPending([]);
    if (active) {
      const history = [...active.messages, userMsg];
      updateConversation(active.id, (c) => ({ ...c, messages: history, updatedAt: Date.now() }));
      void request(active.id, history, false);
      return;
    }
    // First message of a new chat: save it right away under a temporary name.
    const id = newConversationId();
    const history = [userMsg];
    setConversations((list) =>
      sortConversations([
        { id, title: fallbackTitle(history), messages: history, updatedAt: Date.now() },
        ...list,
      ]),
    );
    setActiveId(id);
    void request(id, history, true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  }

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  function toggleSidebar() {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setDesktopOpen((open) => {
        browserStorage()?.setItem(SIDEBAR_KEY, open ? "closed" : "open");
        return !open;
      });
    } else {
      setMobileOpen((open) => !open);
    }
  }

  /** The current chat is already saved; this just opens an empty one. */
  function newChat() {
    setActiveId(null);
    setInput("");
    setPending([]);
    setMobileOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function selectChat(id: string) {
    setActiveId(id);
    setMobileOpen(false);
  }

  async function deleteChat(id: string) {
    if (!(await cravioConfirm(copy.deleteConfirm))) return;
    setConversations((list) => list.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  }

  const SidebarIcon = dir === "rtl" ? PanelRight : PanelLeft;
  const firstName = user.data?.name.trim().split(/\s+/)[0] || copy.guestName;
  const panelPadding = desktopOpen ? "lg:ps-80" : "";

  return (
    <div
      dir={dir}
      lang={lang}
      className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground"
      onDragOver={onDragOver}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.relatedTarget) setDragging(false);
      }}
      onDrop={onDrop}
    >
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-[70] grid place-items-center rounded-3xl border-2 border-dashed border-primary/70 bg-background/70 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-lg font-semibold text-primary">
            <Paperclip className="h-5 w-5" />
            {copy.dropFiles}
          </div>
        </div>
      )}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="home-orb absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div
          className="home-orb absolute bottom-[-10rem] end-[-6rem] h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
        <div className="home-grid absolute inset-0" />
      </div>

      <div className="relative z-40">
        <AppHeader />
      </div>

      {userId && (
        <ChatSidebar
          copy={copy}
          conversations={conversations}
          activeId={activeId}
          mobileOpen={mobileOpen}
          desktopOpen={desktopOpen}
          onCloseMobile={closeMobile}
          onSelect={selectChat}
          onNewChat={newChat}
          onDelete={(id) => void deleteChat(id)}
        />
      )}

      <div className={`relative z-10 ${userId ? panelPadding : ""}`}>
        <main className="mx-auto flex w-full max-w-3xl flex-col px-4 pb-64 sm:px-6">
          {userId && (
            <div className="sticky top-0 z-10 -mx-1 flex items-center gap-2 px-1 py-2">
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={mobileOpen ? copy.closeSidebar : copy.openSidebar}
                className="home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
              >
                <SidebarIcon className="h-5 w-5" />
              </button>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground/80">
                {active?.title}
              </span>
              {active && (
                <button
                  type="button"
                  onClick={newChat}
                  aria-label={copy.newChat}
                  title={copy.newChat}
                  className="home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
                >
                  <SquarePen className="h-5 w-5" />
                </button>
              )}
            </div>
          )}

          {messages.length === 0 && (
            <section className="flex min-h-[48vh] flex-col items-center justify-center px-2 text-center">
              <p className="home-fade-up text-lg font-medium text-muted-foreground sm:text-xl">
                {copy.hello("\u0000").split("\u0000")[0]}
                <span className="home-gradient-text font-semibold">{firstName}</span>
                {copy.hello("\u0000").split("\u0000")[1]}
              </p>
              {opener !== null && (
                <h1
                  key={`${lang}-${opener}`}
                  className="home-placeholder mt-2 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
                >
                  {copy.openers[opener % copy.openers.length]}
                </h1>
              )}
            </section>
          )}

          {messages.length > 0 && (
            <section className="space-y-6 pt-2" aria-live="polite">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex flex-col items-end gap-2">
                    {m.files && m.files.length > 0 && (
                      <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
                        {m.files.map((f, j) => (
                          <AttachmentView key={j} file={f} />
                        ))}
                      </div>
                    )}
                    {m.content && (
                      <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-ee-md bg-primary/90 px-4 py-2.5 text-[15px] leading-7 text-primary-foreground shadow-[0_8px_30px_-12px_var(--primary)]">
                        {m.content}
                      </div>
                    )}
                  </div>
                ) : (
                  <div key={i} className="flex gap-3">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl home-send">
                      <Sparkles className="h-4 w-4 text-primary-foreground" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Markdown
                        source={m.content}
                        copyLabel={copy.copy}
                        copiedLabel={copy.copied}
                      />
                    </div>
                  </div>
                ),
              )}

              {loading && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl home-send">
                    <Sparkles className="h-4 w-4 animate-pulse text-primary-foreground" />
                  </span>
                  <span className="flex items-center gap-1" aria-label={copy.thinking}>
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                  </span>
                  {copy.thinking}
                </div>
              )}

              {failed && !loading && active && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
                  <span>{copy.error}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void request(
                        active.id,
                        active.messages,
                        active.messages.every((m) => m.role === "user"),
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-medium transition hover:bg-secondary"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.retry}
                  </button>
                </div>
              )}
            </section>
          )}
          <div ref={endRef} />
        </main>
      </div>

      {/* Composer: floats above the bottom navigation. */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 ${userId ? panelPadding : ""}`}
      >
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          {needsSignIn && !userId && (
            <div className="home-glass home-fade-up mb-3 flex items-center gap-3 rounded-2xl p-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <LogIn className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{copy.signInTitle}</div>
                <div className="text-xs text-muted-foreground">{copy.signInBody}</div>
              </div>
              <Link
                to="/auth"
                className="home-send shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                {copy.signIn}
              </Link>
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className="home-glass rounded-[1.75rem] p-2 focus-within:border-primary/60"
          >
            {(pending.length > 0 || reading > 0) && (
              <div className="flex flex-wrap gap-2 px-1 pb-2 pt-1">
                {pending.map((f, i) => (
                  <AttachmentView
                    key={`${f.name}-${i}`}
                    file={f}
                    removeLabel={copy.removeFile}
                    onRemove={() => setPending((list) => list.filter((_, j) => j !== i))}
                  />
                ))}
                {reading > 0 && (
                  <span className="grid h-16 w-16 place-items-center rounded-2xl border border-border bg-secondary/40">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </span>
                )}
              </div>
            )}
            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ADVISORY_FILE_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) void addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => (userId ? fileInputRef.current?.click() : setNeedsSignIn(true))}
                aria-label={copy.attach}
                title={copy.attach}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground"
              >
                <Paperclip className="h-5 w-5" />
              </button>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                rows={1}
                maxLength={MAX_ADVISORY_MESSAGE_CHARS}
                placeholder={speech.listening ? copy.listening : copy.placeholder}
                aria-label={copy.placeholder}
                className="max-h-[180px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => (speech.supported ? speech.toggle() : toast(copy.micUnsupported))}
                aria-label={speech.listening ? copy.micStop : copy.mic}
                aria-pressed={speech.listening}
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition ${speech.listening ? "border-destructive/60 bg-destructive/15 text-destructive" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {speech.listening ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
              <button
                type="submit"
                disabled={loading || reading > 0}
                aria-label={copy.send}
                className={`home-send grid h-11 w-11 shrink-0 place-items-center rounded-full text-primary-foreground transition disabled:opacity-60 ${input.trim() || pending.length ? "scale-105" : ""}`}
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/** A picture shows as a thumbnail; other files (or pictures from an earlier visit) as a name chip. */
function AttachmentView({
  file,
  onRemove,
  removeLabel,
}: {
  file: AdvisoryAttachment;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const src = attachmentSrc(file);
  return (
    <span className="relative inline-flex">
      {src ? (
        <img
          src={src}
          alt={file.name}
          className={`${onRemove ? "h-16 w-16" : "max-h-56 max-w-[16rem]"} rounded-2xl border border-border object-cover`}
        />
      ) : (
        <span className="flex h-16 max-w-[14rem] items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-3 text-sm">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
            <FileText className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium" dir="auto">
              {file.name}
            </span>
            <span className="block text-xs uppercase text-muted-foreground">
              {file.kind === "pdf"
                ? "PDF"
                : file.kind === "image"
                  ? "IMG"
                  : (file.name.split(".").pop() ?? "TXT")}
            </span>
          </span>
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className="absolute -end-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full border border-border bg-background text-muted-foreground shadow transition hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </span>
  );
}
