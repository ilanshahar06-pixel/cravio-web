import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowUp,
  Bug,
  Gamepad2,
  LayoutDashboard,
  LogIn,
  Mic,
  Palette,
  RotateCcw,
  Rocket,
  Sparkles,
  Square,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader, fetchAppHeaderUser } from "@/components/AppHeader";
import Markdown from "@/components/advisory/Markdown";
import { ADVISORY_COPY, type SuggestionIcon } from "@/components/advisory/copy";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { useI18n } from "@/lib/i18n";
import { createProject, generalAdvisoryChat } from "@/lib/projects.functions";
import { browserCreationStorage, saveCreationHandoff } from "@/lib/creation-handoff";
import {
  buildPromptFromChat,
  loadAdvisoryChat,
  messagesForRequest,
  projectNameFromChat,
  saveAdvisoryChat,
  MAX_ADVISORY_MESSAGE_CHARS,
  type AdvisoryMsg,
} from "@/lib/advisory-chat";

export const Route = createFileRoute("/advisory")({
  head: () => ({
    meta: [
      { title: "Cravio Advisory · Plan before you build" },
      {
        name: "description",
        content:
          "Free AI advice, planning and brainstorming for your next app or game — no credits used.",
      },
      { property: "og:title", content: "Cravio Advisory · Plan before you build" },
      {
        property: "og:description",
        content: "Free AI advice, planning and brainstorming for your next app or game.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdvisoryPage,
});

const SUGGESTION_ICONS: Record<SuggestionIcon, LucideIcon> = {
  game: Gamepad2,
  app: LayoutDashboard,
  bug: Bug,
  design: Palette,
};

function browserStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function AdvisoryPage() {
  const { lang, dir } = useI18n();
  const copy = ADVISORY_COPY[lang] ?? ADVISORY_COPY.he;
  const navigate = useNavigate();
  const chatFn = useServerFn(generalAdvisoryChat);
  const createFn = useServerFn(createProject);
  const user = useQuery({
    queryKey: ["app-header-user"],
    queryFn: fetchAppHeaderUser,
    staleTime: 30_000,
  });

  const [messages, setMessages] = useState<AdvisoryMsg[]>([]);
  const [restored, setRestored] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [building, setBuilding] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  // Restore the last conversation after hydration (localStorage is browser-only).
  useEffect(() => {
    setMessages(loadAdvisoryChat(browserStorage()));
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) saveAdvisoryChat(messages, browserStorage());
  }, [messages, restored]);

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

  async function request(history: AdvisoryMsg[]) {
    const id = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const res = await chatFn({ data: { messages: messagesForRequest(history) } });
      if (id !== requestId.current) return;
      setMessages([...history, { role: "assistant", content: res.reply }]);
    } catch (error) {
      if (id !== requestId.current) return;
      setFailed(true);
      toast.error(error instanceof Error && error.message ? error.message : copy.error);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  function send(raw: string) {
    const text = raw.trim().slice(0, MAX_ADVISORY_MESSAGE_CHARS);
    if (!text || loading) return;
    if (user.isPending) return;
    if (!user.data) {
      setInput(text);
      setNeedsSignIn(true);
      return;
    }
    speech.stop();
    const next: AdvisoryMsg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    void request(next);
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

  function newChat() {
    requestId.current++;
    setMessages([]);
    setLoading(false);
    setFailed(false);
    setInput("");
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function buildNow() {
    if (building) return;
    const prompt = buildPromptFromChat(messages);
    if (!prompt) return;
    setBuilding(true);
    try {
      const name = projectNameFromChat(messages);
      const row = await createFn({ data: name ? { name } : {} });
      saveCreationHandoff(
        row.id,
        { prompt, attachments: [], tier: "fast" },
        browserCreationStorage(),
      );
      await navigate({ to: "/build/$projectId", params: { projectId: row.id } });
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : copy.buildFailed);
      setBuilding(false);
    }
  }

  const name = user.data?.name ?? copy.guestName;
  const empty = messages.length === 0;
  const last = messages[messages.length - 1];
  const canBuild = !loading && !failed && last?.role === "assistant" && !!user.data;

  return (
    <div
      dir={dir}
      lang={lang}
      className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground"
    >
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="home-orb absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div
          className="home-orb absolute bottom-[-10rem] end-[-6rem] h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
        <div className="home-grid absolute inset-0" />
      </div>

      <div className="relative z-10">
        <AppHeader />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-col px-4 pb-64 sm:px-6">
        {empty ? (
          <section className="flex flex-col items-center pt-8 text-center sm:pt-14">
            <div className="home-float relative mb-6 grid h-16 w-16 place-items-center rounded-2xl home-send">
              <span
                aria-hidden
                className="absolute inset-0 animate-ping rounded-2xl bg-primary/30 motion-reduce:animate-none"
              />
              <Sparkles className="relative h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="home-fade-up font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              {copy.greeting(name).split(name)[0]}
              <span className="home-gradient-text">{name}</span>
              {copy.greeting(name).split(name)[1]}
            </h1>
            <p
              className="home-fade-up mt-3 flex flex-wrap items-center justify-center gap-2 text-base text-muted-foreground sm:text-lg"
              style={{ animationDelay: ".1s" }}
            >
              {copy.subtitle}
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {copy.freeBadge}
              </span>
            </p>

            <div className="mt-9 grid w-full gap-3 sm:grid-cols-2">
              {copy.suggestions.map((s, i) => {
                const Icon = SUGGESTION_ICONS[s.icon];
                return (
                  <button
                    key={s.icon}
                    type="button"
                    onClick={() => send(s.prompt)}
                    disabled={loading}
                    className="home-glass home-fade-up group flex items-start gap-3 rounded-2xl p-4 text-start transition hover:-translate-y-0.5 hover:border-primary/50 disabled:opacity-60"
                    style={{ animationDelay: `${0.15 + i * 0.06}s` }}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:scale-110">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="pt-1 text-sm font-medium leading-snug text-foreground/90">
                      {s.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-6 pt-4" aria-live="polite">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={newChat}
                className="home-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm text-muted-foreground transition hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4" />
                {copy.newChat}
              </button>
            </div>

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-ee-md bg-primary/90 px-4 py-2.5 text-[15px] leading-7 text-primary-foreground shadow-[0_8px_30px_-12px_var(--primary)]">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex gap-3">
                  <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl home-send">
                    <Sparkles className="h-4 w-4 text-primary-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Markdown source={m.content} copyLabel={copy.copy} copiedLabel={copy.copied} />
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

            {failed && !loading && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
                <span>{copy.error}</span>
                <button
                  type="button"
                  onClick={() => void request(messages)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-medium transition hover:bg-secondary"
                >
                  <RotateCcw className="h-4 w-4" />
                  {copy.retry}
                </button>
              </div>
            )}

            {canBuild && (
              <button
                type="button"
                onClick={() => void buildNow()}
                disabled={building}
                className="home-fade-up group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-primary/40 bg-primary/10 p-4 text-start transition hover:-translate-y-0.5 hover:border-primary/70 disabled:opacity-70"
              >
                <span className="home-shimmer absolute inset-0" />
                <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl home-send">
                  <Rocket className="h-5 w-5 text-primary-foreground transition group-hover:-translate-y-0.5" />
                </span>
                <span className="relative min-w-0">
                  <span className="block font-display text-base font-bold">
                    {building ? copy.building : copy.buildTitle}
                  </span>
                  <span className="block text-sm text-muted-foreground">{copy.buildSub}</span>
                </span>
              </button>
            )}
          </section>
        )}
        <div ref={endRef} />
      </main>

      {/* Composer: floats above the bottom navigation. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 sm:px-6">
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          {needsSignIn && !user.data && (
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
            className="home-glass flex items-end gap-2 rounded-[1.75rem] p-2 ps-4 focus-within:border-primary/60"
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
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
              disabled={loading}
              aria-label={copy.send}
              className={`home-send grid h-11 w-11 shrink-0 place-items-center rounded-full text-primary-foreground transition disabled:opacity-60 ${input.trim() ? "scale-105" : ""}`}
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">{copy.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}
