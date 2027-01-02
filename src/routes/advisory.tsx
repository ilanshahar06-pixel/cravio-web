import { createFileRoute, Link } from "@tanstack/react-router";
import { DraftChip, useOfflineDraft } from "@/components/offline/DraftChip";
import { DropOverlay } from "@/components/DropOverlay";
import { draftScope } from "@/lib/offline-drafts";
import { limitText } from "@/lib/ai-limits";
import { uploadErrorText } from "@/lib/chat-uploads";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Globe, LogIn, PanelLeft, PanelRight, RotateCcw, Sparkles, SquarePen } from "lucide-react";
import { NameSkeleton, useAccountView } from "@/components/AuthSkeleton";
import { AppHeader, fetchAppHeaderUser } from "@/components/AppHeader";
import { cravioConfirm } from "@/components/ConfirmHost";
import { Composer } from "@/components/Composer";
import { ChatTimelineNav, MESSAGE_INDEX_ATTR } from "@/components/ChatTimelineNav";
import {
  AttachmentView,
  useAdvisoryAttachments,
} from "@/components/advisory/attachments";
import Markdown from "@/components/advisory/Markdown";
import { BuildOfferCard } from "@/components/advisory/BuildOfferCard";
import { extractBuildOffer } from "@/lib/build-offer";
import { createProject } from "@/lib/projects.functions";
import { browserCreationStorage, saveCreationHandoff } from "@/lib/creation-handoff";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ReadAloudButton } from "@/components/ReadAloudButton";
import { ChatSidebar } from "@/components/advisory/ChatSidebar";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import { useI18n } from "@/lib/i18n";
import { WEB_SEARCH_KEY, webSearchCopy } from "@/lib/web-search";
import { ChatJumpButton, useChatScroll } from "@/hooks/useChatScroll";
import { CHATS_CLEARED_EVENT, chatSavingOn } from "@/lib/device-prefs";
import { chatChanges, forUpload, lastChatSync, markChatSync, mergeConversations } from "@/lib/chat-sync";
import { listConversationsSync, saveConversationsSync } from "@/lib/sync.functions";
import {
  fallbackTitle,
  loadConversations,
  newConversationId,
  saveConversations,
  sortConversations,
  toConversation,
  MAX_ADVISORY_MESSAGE_CHARS,
  type AdvisoryConversation,
  type AdvisoryMsg,
} from "@/lib/advisory-chat";
import {
  clearAdvisoryError,
  generalAdvisoryKey,
  onAdvisoryFinished,
  startGeneralAdvisory,
  useGeneralAdvisoryJob,
} from "@/lib/background-jobs";

export const Route = createFileRoute("/advisory")({
  // ?chat=<id> opens that saved chat (used by the "Cravio answered you" notification).
  validateSearch: (search: Record<string, unknown>): { chat?: string } =>
    typeof search.chat === "string" ? { chat: search.chat } : {},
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
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.en;
  const account = useQuery({
    queryKey: ["app-header-user"],
    queryFn: fetchAppHeaderUser,
    staleTime: 30_000,
  });
  const { data: user, pending: accountLoading } = useAccountView(account);
  const userId = user?.id ?? null;

  const [conversations, setConversations] = useState<AdvisoryConversation[]>([]);
  const { chat: chatToOpen } = Route.useSearch();
  const navigate = Route.useNavigate();
  const chatParam = useRef(chatToOpen);
  chatParam.current = chatToOpen;
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  // "Build this now": a new creation starts building the advisor's prompt right away.
  const createFn = useServerFn(createProject);
  const [startingBuild, setStartingBuild] = useState(false);
  const buildOffer = useCallback(
    async (prompt: string) => {
      if (startingBuild) return;
      if (!userId) {
        setNeedsSignIn(true);
        return;
      }
      setStartingBuild(true);
      try {
        const row = await createFn({ data: { name: prompt.slice(0, 80) } });
        saveCreationHandoff(row.id, { prompt, attachments: [], tier: "fast" }, browserCreationStorage());
        await navigate({ to: "/build/$projectId", params: { projectId: row.id } });
      } catch (e) {
        toast.error(e instanceof Error && e.message ? e.message : copy.error);
        setStartingBuild(false);
      }
    },
    [startingBuild, userId, createFn, navigate, copy.error],
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [opener, setOpener] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  // Answers are written by the background job store, so they go on when this page is closed.
  const job = useGeneralAdvisoryJob(activeId);
  const loading = job?.status === "running";
  const failed = job?.status === "error";
  const messages = useMemo(
    () =>
      job?.status === "running" || job?.status === "error"
        ? job.reply
          ? [...job.history, { role: "assistant" as const, content: job.reply }]
          : job.history
        : (active?.messages ?? NO_MESSAGES),
    [job, active],
  );

  // ---- Account sync: the same chats on every device. ----
  const convRef = useRef<AdvisoryConversation[]>([]);
  /** What the account holds (id → updatedAt), or null before it answered or when it can't keep chats yet. */
  const knownRef = useRef<Map<string, number> | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  async function pullFromAccount(uid: string, wanted: string | null) {
    if (!chatSavingOn()) return;
    try {
      const res = await listConversationsSync();
      if (!res.available) return;
      const remote = res.conversations.map(toConversation).filter((c): c is AdvisoryConversation => c !== null);
      const storage = browserStorage();
      const { list, upload } = mergeConversations(convRef.current, remote, lastChatSync(uid, storage));
      knownRef.current = new Map(res.conversations.map((c) => [c.id, c.updatedAt]));
      convRef.current = list;
      setConversations(list);
      if (wanted && list.some((c) => c.id === wanted)) setActiveId(wanted);
      if (upload.length === 0) markChatSync(uid, Date.now(), storage);
      else schedulePush(uid);
    } catch {
      // Offline: this device's chats still work and sync next time.
    }
  }

  function schedulePush(uid: string) {
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      const known = knownRef.current;
      if (!known || !chatSavingOn()) return;
      const list = convRef.current;
      const startedAt = Date.now();
      const { upsert, remove } = chatChanges(known, list);
      if (upsert.length === 0 && remove.length === 0) return;
      try {
        const res = await saveConversationsSync({ data: { upsert: upsert.map(forUpload), remove } });
        if (!res.stored) return;
        for (const c of upsert) known.set(c.id, c.updatedAt);
        for (const id of remove) known.delete(id);
        markChatSync(uid, startedAt, browserStorage());
      } catch {
        // Tried again on the next change.
      }
    }, 1200);
  }

  // Load this user's saved conversations after hydration (localStorage is browser-only).
  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setActiveId(null);
      setLoadedFor(null);
      return;
    }
    const list = loadConversations(userId, browserStorage());
    setConversations(list);
    convRef.current = list;
    knownRef.current = null;
    // Opened from a "Cravio answered you" notification: show that chat.
    const wanted = chatParam.current;
    setActiveId(wanted && list.some((c) => c.id === wanted) ? wanted : null);
    setLoadedFor(userId);
    void pullFromAccount(userId, wanted ?? null);
  }, [userId]);

  useEffect(() => {
    convRef.current = conversations;
    // With chat saving off, conversations live only while the page is open.
    if (userId && loadedFor === userId && chatSavingOn()) {
      saveConversations(userId, conversations, browserStorage());
      schedulePush(userId);
    }
  }, [conversations, userId, loadedFor]);

  // Chats from other devices arrive when coming back to this tab.
  useEffect(() => {
    if (!userId) return;
    let last = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
      last = Date.now();
      void pullFromAccount(userId, null);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [userId]);

  // "Delete all chat history" in settings empties this page too.
  useEffect(() => {
    const clear = () => {
      setConversations([]);
      setActiveId(null);
    };
    window.addEventListener(CHATS_CLEARED_EVENT, clear);
    return () => window.removeEventListener(CHATS_CLEARED_EVENT, clear);
  }, []);

  // Once the requested chat is open, take ?chat= out of the address.
  useEffect(() => {
    if (chatToOpen && loadedFor) void navigate({ search: {}, replace: true, resetScroll: false });
  }, [chatToOpen, loadedFor, navigate]);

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

  // Follow the person's messages; a new answer opens at its first line; reading further up is never interrupted.
  const { jump, jumpTo } = useChatScroll({
    scrollRef: null,
    endRef,
    listRef,
    shape: { count: messages.length, lastRole: messages.at(-1)?.role ?? null, loading },
    chatKey: activeId,
  });

  const updateConversation = useCallback(
    (id: string, change: (c: AdvisoryConversation) => AdvisoryConversation) => {
      setConversations((list) => sortConversations(list.map((c) => (c.id === id ? change(c) : c))));
    },
    [],
  );

  // A finished answer (even one finished while this page was closed) lands in the chat.
  useEffect(
    () =>
      onAdvisoryFinished((key, finished, title) => {
        if (!key.startsWith("general:")) return;
        const id = key.slice("general:".length);
        updateConversation(id, (c) => ({
          ...c,
          title: title || c.title,
          messages: finished,
          updatedAt: Date.now(),
        }));
      }),
    [updateConversation],
  );

  // Web search: remembered on this device; when on, answers use fresh results and list their sources.
  const [webOn, setWebOn] = useState(false);
  useEffect(() => {
    setWebOn(localStorage.getItem(WEB_SEARCH_KEY) === "1");
  }, []);
  const toggleWeb = () =>
    setWebOn((v) => {
      try {
        localStorage.setItem(WEB_SEARCH_KEY, v ? "0" : "1");
      } catch {
        // Private mode: the choice lasts for this visit.
      }
      return !v;
    });
  const wc = webSearchCopy(lang);

  function request(id: string, history: AdvisoryMsg[], wantTitle: boolean) {
    if (!userId) return;
    clearAdvisoryError(generalAdvisoryKey(id));
    startGeneralAdvisory({ userId, conversationId: id, history, wantTitle, webSearch: webOn, lang: lang as "he" });
  }

  const files = useAdvisoryAttachments(copy, () => {
    if (!userId) setNeedsSignIn(true);
    return !!userId;
  });
  const pending = files.pending;
  const reading = files.reading;

  const offline = useOfflineDraft(draftScope("advisory"), input, setInput);
  function send(raw: string) {
    const text = raw.trim().slice(0, MAX_ADVISORY_MESSAGE_CHARS);
    if ((!text && pending.length === 0) || loading || reading > 0 || account.isPending) return;
    if (!userId) {
      setInput(text);
      setNeedsSignIn(true);
      return;
    }
    setInput("");
    offline.sent();
    const userMsg: AdvisoryMsg =
      pending.length > 0
        ? { role: "user", content: text, files: pending }
        : { role: "user", content: text };
    files.clear();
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
    files.clear();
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
    clearAdvisoryError(generalAdvisoryKey(id));
    if (id === activeId) setActiveId(null);
  }

  const SidebarIcon = dir === "rtl" ? PanelRight : PanelLeft;
  const firstName = user?.name.trim().split(/\s+/)[0] || copy.guestName;
  // Room for the side list; while the account loads, only when this browser holds a sign-in.
  const panelPadding = userId ? (desktopOpen ? "lg:ps-80" : "") : accountLoading ? "[html[data-session=in]_&]:lg:ps-80" : "";

  return (
    <div
      dir={dir}
      lang={lang}
      className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground"
      {...files.dropProps}
    >
      <DropOverlay show={files.dragging} />
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="home-orb absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div
          className="home-orb absolute bottom-[-10rem] end-[-6rem] h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
        <div className="home-grid absolute inset-0" />
      </div>

      {/* Under the iPhone status bar (clock, battery): a cover, so scrolled messages never show there. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-background/85 backdrop-blur-xl" style={{ height: "env(safe-area-inset-top)" }} />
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

      {messages.length > 0 && (
        <ChatTimelineNav
          key={activeId ?? "new"}
          messages={messages}
          containerRef={listRef}
          className={`start-0 ${userId && desktopOpen ? "lg:start-[20.75rem]" : "lg:start-4"}`}
        />
      )}

      <div className={`relative z-10 ${panelPadding}`}>
        <main className="mx-auto flex w-full max-w-3xl flex-col px-4 pb-64 sm:px-6">
          {/* Room for the bar below while the account loads, when this browser holds a sign-in. */}
          {accountLoading && <div aria-hidden className="hidden h-[calc(max(0.5rem,env(safe-area-inset-top))+3rem+1px)] shrink-0 [html[data-session=in]_&]:block" />}
          {userId && (
            // Opaque enough that messages scrolling behind it never show through the clock and battery.
            <div
              className={`sticky top-0 z-10 -mx-4 flex items-center gap-2 border-b border-border/40 bg-background/85 px-5 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl sm:-mx-6 sm:px-7 ${
                // Nothing scrolls behind it before a chat starts: on a wide screen it would be a cut-out box.
                messages.length === 0 ? "md:border-transparent md:bg-transparent md:backdrop-blur-none" : ""
              }`}
            >
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={mobileOpen ? copy.closeSidebar : copy.openSidebar}
                className="home-glass grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
              >
                <SidebarIcon className="h-5 w-5" />
              </button>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground/80">
                {job?.title || active?.title}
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
                {accountLoading ? <NameSkeleton /> : <span className="home-gradient-text font-semibold">{firstName}</span>}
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
            <section ref={listRef} className="space-y-6 pt-2" aria-live="polite">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div
                    key={i}
                    {...{ [MESSAGE_INDEX_ATTR]: i }}
                    className="flex scroll-mt-24 flex-col items-end gap-2"
                  >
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
                  <div key={i} {...{ [MESSAGE_INDEX_ATTR]: i }} className="flex scroll-mt-24 gap-3">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl home-send">
                      <Sparkles className="h-4 w-4 text-primary-foreground" />
                    </span>
                    <div className="min-w-0 flex-1">
                      {(() => {
                        const { content, offer } = extractBuildOffer(m.content);
                        return (
                          <>
                            <Markdown source={content} copyLabel={copy.copy} copiedLabel={copy.copied} />
                            {userId && !(loading && i === messages.length - 1) && (
                              <ReadAloudButton
                                content={content}
                                className="mt-1 grid h-9 w-9 place-items-center rounded-lg text-muted-foreground outline-none transition hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
                              />
                            )}
                            {offer && !(loading && i === messages.length - 1) && (
                              <BuildOfferCard lang={lang} prompt={offer} busy={startingBuild} onBuild={(p) => void buildOffer(p)} />
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ),
              )}

              {loading && messages.at(-1)?.role !== "assistant" && (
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
                  <span>{limitText(job?.error, lang) ?? uploadErrorText(job?.error, lang) ?? copy.error}</span>
                  <button
                    type="button"
                    onClick={() =>
                      request(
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
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6 ${panelPadding}`}
      >
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          <div className="mb-2 flex justify-center">
            <ChatJumpButton jump={jump} onJump={jumpTo} lang={lang} />
          </div>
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

          {files.input}
          <div className="mb-1.5 flex px-1">
            <button
              type="button"
              onClick={toggleWeb}
              aria-pressed={webOn}
              title={webOn ? wc.on : wc.off}
              className={`cravio-chip inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${webOn ? "on-accent border-cyan-300/60 bg-gradient-to-r from-violet-500 to-cyan-500 text-white shadow-[0_0_16px_-4px_rgba(34,211,238,.8)]" : "border-foreground/15 bg-foreground/[0.05] text-muted-foreground hover:text-foreground"}`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden />
              {wc.label}
            </button>
            {webOn && loading && <span className="ms-2 self-center text-xs text-muted-foreground animate-pulse">{wc.searching}</span>}
          </div>
          <DraftChip offer={offline.offer} onRestore={offline.restore} onDiscard={offline.discard} className="mb-2" />
          <Composer
            compact
            value={input}
            onChange={setInput}
            onSubmit={() => send(input)}
            canSend={!loading && reading === 0 && (input.trim().length > 0 || pending.length > 0)}
            busy={loading}
            placeholders={[copy.placeholder]}
            textareaRef={textareaRef}
            maxLength={MAX_ADVISORY_MESSAGE_CHARS}
            onAttach={files.pick}
            onAttachFiles={files.add}
            attachAccept={files.accept}
            onPaste={files.onPaste}
            files={files.chips}
          />
        </div>
      </div>
    </div>
  );
}
