import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createProject } from "@/lib/projects.functions";
import { getConnectorState, importFigmaFrame, removeWebhook, saveWebhook } from "@/lib/connectors/connectors.functions";
import { liveConnectorCopy } from "@/lib/connectors/connectors-copy";
import { webhookKind } from "@/lib/connectors/webhooks";
import { parseFigmaUrl } from "@/lib/connectors/figma";
import { browserCreationStorage, saveCreationHandoff } from "@/lib/creation-handoff";
import * as Dialog from "@radix-ui/react-dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Database, Figma, Github, Loader2, Slack, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type ConnectorId = "github" | "google" | "slack" | "discord" | "supabase" | "figma";

/** Google's "G", in its colors (Lucide has no Google mark). */
export function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24z"
      />
      <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
      />
    </svg>
  );
}

/** Discord's mark (Lucide has none). */
function DiscordMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#5865F2" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.6.2 18.1a19.8 19.8 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.2-.9-9.7-3.5-13.7zM8 15.4c-1.2 0-2.1-1.1-2.1-2.4S6.8 10.6 8 10.6s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm8 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/>
    </svg>
  );
}

/** The small mark of each connector, in its own color. */
export function ConnectorIcon({
  id,
  className = "h-4 w-4",
}: {
  id: ConnectorId;
  className?: string;
}) {
  if (id === "google") return <GoogleMark className={className} />;
  if (id === "github") return <Github className={`${className} text-white`} />;
  if (id === "slack") return <Slack className={`${className} text-[#E01E5A]`} />;
  if (id === "figma") return <Figma className={`${className} text-[#A259FF]`} />;
  if (id === "discord") return <DiscordMark className={className} />;
  return <Database className={`${className} text-[#3ECF8E]`} />;
}

export const CONNECTOR_ORDER: ConnectorId[] = ["github", "google", "slack", "discord", "supabase", "figma"];

type Copy = {
  title: string;
  sub: string;
  close: string;
  connected: string;
  connect: string;
  linkFailed: string;
  names: Record<ConnectorId, string>;
  about: Record<ConnectorId, string>;
};

const COPY: Record<Lang, Copy> = localized({
  he: {
    title: "חיבור הכלים שלך",
    sub: "חברו שירותים כדי ש-Cravio יעבוד איתם ביצירות שלכם.",
    close: "סגירה",
    connected: "מחובר",
    connect: "חיבור",
    linkFailed: "לא הצלחנו לחבר את Google כרגע. נסו שוב מאוחר יותר.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      discord: "Discord",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "שמירת הקוד של יצירות במאגרים שלך",
      google: "התחברות מהירה עם חשבון Google",
      slack: "התראות על בניות ופרסומים בערוץ שלך",
      discord: "התראות על בניות ופרסומים בשרת שלך",
      supabase: "מסד הנתונים והאחסון של Cravio, מובנה",
      figma: "ייבוא עיצובים ישירות ליצירה",
    },
  },
  en: {
    title: "Connect your tools",
    sub: "Connect services so Cravio can work with them in your creations.",
    close: "Close",
    connected: "Connected",
    connect: "Connect",
    linkFailed: "Couldn't connect Google right now. Please try again later.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      discord: "Discord",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Save your creations' code to your repositories",
      google: "Fast sign-in with your Google account",
      slack: "Build and publish alerts in your channel",
      discord: "Build and publish alerts in your server",
      supabase: "Cravio's database and storage, built in",
      figma: "Bring designs straight into a creation",
    },
  },
  ar: {
    title: "اربط أدواتك",
    sub: "اربط الخدمات ليعمل Cravio معها في إبداعاتك.",
    close: "إغلاق",
    connected: "متصل",
    connect: "ربط",
    linkFailed: "تعذّر ربط Google الآن. حاول مرة أخرى لاحقًا.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      discord: "Discord",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "احفظ كود إبداعاتك في مستودعاتك",
      google: "تسجيل دخول سريع بحساب Google",
      slack: "تنبيهات البناء والنشر في قناتك",
      discord: "تنبيهات البناء والنشر في خادمك",
      supabase: "قاعدة بيانات وتخزين Cravio، مدمجة",
      figma: "استورد التصاميم مباشرة إلى الإبداع",
    },
  },
  ru: {
    title: "Подключите свои инструменты",
    sub: "Подключите сервисы, чтобы Cravio работал с ними в ваших творениях.",
    close: "Закрыть",
    connected: "Подключено",
    connect: "Подключить",
    linkFailed: "Не удалось подключить Google. Попробуйте позже.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      discord: "Discord",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Сохраняйте код творений в своих репозиториях",
      google: "Быстрый вход через Google",
      slack: "Уведомления о сборках и публикациях в канале",
      discord: "Уведомления о сборках и публикациях на вашем сервере",
      supabase: "База данных и хранилище Cravio, встроены",
      figma: "Переносите дизайны прямо в творение",
    },
  },
  es: {
    title: "Conecta tus herramientas",
    sub: "Conecta servicios para que Cravio trabaje con ellos en tus creaciones.",
    close: "Cerrar",
    connected: "Conectado",
    connect: "Conectar",
    linkFailed: "No se pudo conectar Google ahora. Inténtalo más tarde.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      discord: "Discord",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Guarda el código de tus creaciones en tus repositorios",
      google: "Inicio de sesión rápido con Google",
      slack: "Avisos de compilaciones y publicaciones en tu canal",
      discord: "Avisos de compilaciones y publicaciones en tu servidor",
      supabase: "La base de datos y el almacenamiento de Cravio, integrados",
      figma: "Lleva diseños directo a una creación",
    },
  },
});

type Status = "connected" | "connect" | "setup" | "hint";

/** Connectors and their state for this account. Only real connections show as connected. */
export function ConnectorsModal({
  open,
  onOpenChange,
  lang,
  dir,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lang: Lang;
  dir: "rtl" | "ltr";
}) {
  const c = COPY[lang] ?? COPY.en;
  const lc = liveConnectorCopy(lang);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const stateFn = useServerFn(getConnectorState);
  const saveFn = useServerFn(saveWebhook);
  const removeFn = useServerFn(removeWebhook);
  const figmaFn = useServerFn(importFigmaFrame);
  const createFn = useServerFn(createProject);
  const [linking, setLinking] = useState(false);
  const [openId, setOpenId] = useState<ConnectorId | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const identities = useQuery({
    queryKey: ["connector-identities"],
    enabled: open,
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      return { signedIn: !!user, providers: (user?.identities ?? []).map((i) => i.provider) };
    },
  });
  const signedIn = identities.data?.signedIn ?? false;
  const providers = identities.data?.providers ?? [];
  const live = useQuery({
    queryKey: ["connector-state"],
    enabled: open && signedIn,
    staleTime: 30_000,
    queryFn: () => stateFn(),
  });
  const hooks = live.data?.hooks ?? {};

  const statusOf = (id: ConnectorId): Status => {
    if (id === "supabase") return "connected";
    if (id === "google") return providers.includes("google") ? "connected" : "connect";
    if (id === "slack" || id === "discord") return hooks[id] ? "connected" : "setup";
    if (id === "figma") return "setup";
    return "hint";
  };

  async function connectGoogle() {
    setLinking(true);
    try {
      // Links Google to this account; it never signs in as someone else.
      const { error } = await supabase.auth.linkIdentity({
        provider: "google",
        options: { redirectTo: window.location.href },
      });
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["connector-identities"] });
    } catch {
      toast.error(c.linkFailed);
    } finally {
      setLinking(false);
    }
  }

  function toggleRow(id: ConnectorId) {
    setOpenId((cur) => (cur === id ? null : id));
    setDraft("");
  }

  async function saveHook(kind: "slack" | "discord") {
    if (webhookKind(draft) !== kind) return void toast.error(lc.badUrl);
    setBusy(true);
    try {
      await saveFn({ data: { kind, url: draft.trim(), lang } });
      toast.success(lc.saved);
      setDraft("");
      await qc.invalidateQueries({ queryKey: ["connector-state"] });
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      toast.error(m === "WEBHOOK_NOT_READY" ? lc.notReady : m === "WEBHOOK_BAD_URL" ? lc.badUrl : lc.unreachable);
    } finally {
      setBusy(false);
    }
  }

  async function dropHook(kind: "slack" | "discord") {
    setBusy(true);
    try {
      await removeFn({ data: { kind } });
      toast.success(lc.removed);
      await qc.invalidateQueries({ queryKey: ["connector-state"] });
    } finally {
      setBusy(false);
    }
  }

  /** Figma frame → picture → a new creation that starts building it (the person pressed Import). */
  async function importFigma() {
    if (!parseFigmaUrl(draft)) return void toast.error(lc.figmaErrors.bad);
    setBusy(true);
    try {
      const frame = await figmaFn({ data: { url: draft.trim(), lang } });
      const row = await createFn({ data: { name: frame.name } });
      saveCreationHandoff(row.id, { prompt: frame.prompt, attachments: [frame.attachment], tier: "fast" }, browserCreationStorage());
      onOpenChange(false);
      await navigate({ to: "/build/$projectId", params: { projectId: row.id } });
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      const fe = lc.figmaErrors;
      toast.error(m === "FIGMA_BAD_URL" ? fe.bad : m === "FIGMA_NO_ACCESS" ? fe.noAccess : m === "FIGMA_TOO_BIG" ? fe.tooBig : m === "FIGMA_NOT_CONFIGURED" ? lc.figmaSetup : fe.failed);
    } finally {
      setBusy(false);
    }
  }

  const field = "min-w-0 flex-1 rounded-xl border border-foreground/15 bg-black/20 px-3 py-2 text-base text-foreground outline-none placeholder:text-muted-foreground/80 focus:border-purple-400/60 md:text-sm";
  const actionBtn = "flex shrink-0 items-center gap-1.5 rounded-full bg-purple-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_14px_rgba(168,85,247,0.6)] transition hover:bg-purple-400 disabled:opacity-60";

  function panel(id: ConnectorId) {
    if (!signedIn) return <p className="text-xs text-muted-foreground">{lc.signIn}</p>;
    if (id === "slack" || id === "discord") {
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{lc.howTo[id]}</p>
          {hooks[id] && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3 py-2 text-xs">
              <span className="truncate font-mono text-emerald-300" dir="ltr">{hooks[id]}</span>
              <button type="button" disabled={busy} onClick={() => dropHook(id)} className="shrink-0 font-semibold text-red-300 hover:text-red-200">{lc.remove}</button>
            </div>
          )}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void saveHook(id); }}>
            <input dir="ltr" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={lc.webhookPlaceholder[id]} aria-label={c.names[id]} className={field} />
            <button type="submit" disabled={busy || !draft.trim()} className={actionBtn}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{lc.save}</button>
          </form>
        </div>
      );
    }
    if (id === "figma") {
      if (!live.data?.figmaReady) return <p className="text-xs leading-relaxed text-muted-foreground">{lc.figmaSetup}</p>;
      return (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void importFigma(); }}>
          <input dir="ltr" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={lc.figmaPlaceholder} aria-label="Figma" className={field} />
          <button type="submit" disabled={busy || !draft.trim()} className={actionBtn}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{lc.importBtn}</button>
        </form>
      );
    }
    return null;
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          className="fixed left-1/2 top-1/2 z-[81] flex max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl border border-foreground/10 bg-[#0e0919]/90 p-5 text-foreground shadow-[0_20px_70px_rgba(168,85,247,0.25)] outline-none backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:p-6"
        >
          <div className="mb-1 flex items-start justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold">⚡ {c.title}</Dialog.Title>
            <Dialog.Close
              aria-label={c.close}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-foreground/10 bg-foreground/5 text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mb-4 text-sm text-muted-foreground">{c.sub}</Dialog.Description>
          <ul className="-mx-1 flex flex-col gap-2 overflow-y-auto px-1 pb-1">
            {CONNECTOR_ORDER.map((id) => {
              const status = statusOf(id);
              const expandable = id === "slack" || id === "discord" || id === "figma";
              const expanded = expandable && openId === id;
              return (
                <li
                  key={id}
                  className={`rounded-2xl border p-3 transition ${status === "connected" ? "border-emerald-400/25 bg-emerald-400/[0.06]" : "border-foreground/10 bg-foreground/[0.04] hover:border-foreground/20"}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-foreground/10 bg-foreground/5">
                      <ConnectorIcon id={id} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold" dir="ltr">{c.names[id]}</span>
                      <span className="block text-xs text-muted-foreground">{id === "github" ? lc.githubHint : c.about[id]}</span>
                    </span>
                    {status === "connected" && !expandable ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> {c.connected}
                      </span>
                    ) : status === "connect" ? (
                      <button type="button" onClick={connectGoogle} disabled={linking || identities.isPending} className={actionBtn}>
                        {linking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {c.connect}
                      </button>
                    ) : expandable ? (
                      <button
                        type="button"
                        onClick={() => toggleRow(id)}
                        aria-expanded={expanded}
                        className={status === "connected" ? "flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300" : "shrink-0 rounded-full border border-purple-400/40 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/20"}
                      >
                        {status === "connected" ? <><Check className="h-3.5 w-3.5" /> {lc.manage}</> : lc.setUp}
                      </button>
                    ) : null}
                  </div>
                  {expanded && <div className="mt-3 border-t border-foreground/10 pt-3">{panel(id)}</div>}
                </li>
              );
            })}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
