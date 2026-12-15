import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Database, Figma, Github, Loader2, Slack, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";

export type ConnectorId = "github" | "google" | "slack" | "supabase" | "figma";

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
  return <Database className={`${className} text-[#3ECF8E]`} />;
}

export const CONNECTOR_ORDER: ConnectorId[] = ["github", "google", "slack", "supabase", "figma"];

type Copy = {
  title: string;
  sub: string;
  close: string;
  connected: string;
  connect: string;
  soon: string;
  soonToast: string;
  linkFailed: string;
  names: Record<ConnectorId, string>;
  about: Record<ConnectorId, string>;
};

const COPY: Record<Lang, Copy> = {
  he: {
    title: "חיבור הכלים שלך",
    sub: "חברו שירותים כדי ש-Cravio יעבוד איתם ביצירות שלכם.",
    close: "סגירה",
    connected: "מחובר",
    connect: "חיבור",
    soon: "בקרוב",
    soonToast: "החיבור הזה יגיע בקרוב, נעדכן אתכם ✨",
    linkFailed: "לא הצלחנו לחבר את Google כרגע. נסו שוב מאוחר יותר.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "שמירת הקוד של יצירות במאגרים שלך",
      google: "התחברות מהירה עם חשבון Google",
      slack: "התראות על בניות ופרסומים בערוץ שלך",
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
    soon: "Soon",
    soonToast: "This connection is coming soon, we'll let you know ✨",
    linkFailed: "Couldn't connect Google right now. Please try again later.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Save your creations' code to your repositories",
      google: "Fast sign-in with your Google account",
      slack: "Build and publish alerts in your channel",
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
    soon: "قريبًا",
    soonToast: "هذا الربط قادم قريبًا، سنخبرك ✨",
    linkFailed: "تعذّر ربط Google الآن. حاول مرة أخرى لاحقًا.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "احفظ كود إبداعاتك في مستودعاتك",
      google: "تسجيل دخول سريع بحساب Google",
      slack: "تنبيهات البناء والنشر في قناتك",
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
    soon: "Скоро",
    soonToast: "Это подключение скоро появится, мы сообщим ✨",
    linkFailed: "Не удалось подключить Google. Попробуйте позже.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Сохраняйте код творений в своих репозиториях",
      google: "Быстрый вход через Google",
      slack: "Уведомления о сборках и публикациях в канале",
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
    soon: "Pronto",
    soonToast: "Esta conexión llegará pronto, te avisaremos ✨",
    linkFailed: "No se pudo conectar Google ahora. Inténtalo más tarde.",
    names: {
      github: "GitHub",
      google: "Google",
      slack: "Slack",
      supabase: "Supabase · Cravio Cloud",
      figma: "Figma",
    },
    about: {
      github: "Guarda el código de tus creaciones en tus repositorios",
      google: "Inicio de sesión rápido con Google",
      slack: "Avisos de compilaciones y publicaciones en tu canal",
      supabase: "La base de datos y el almacenamiento de Cravio, integrados",
      figma: "Lleva diseños directo a una creación",
    },
  },
};

type Status = "connected" | "connect" | "soon";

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
  const c = COPY[lang] ?? COPY.he;
  const qc = useQueryClient();
  const [linking, setLinking] = useState(false);
  const identities = useQuery({
    queryKey: ["connector-identities"],
    enabled: open,
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return (data.user?.identities ?? []).map((i) => i.provider);
    },
  });
  const providers = identities.data ?? [];
  const statusOf = (id: ConnectorId): Status => {
    if (id === "supabase") return "connected";
    if (id === "google") return providers.includes("google") ? "connected" : "connect";
    return "soon";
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

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          className="fixed left-1/2 top-1/2 z-[81] flex max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl border border-white/10 bg-[#0e0919]/90 p-5 text-white shadow-[0_20px_70px_rgba(168,85,247,0.25)] outline-none backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:p-6"
        >
          <div className="mb-1 flex items-start justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold">⚡ {c.title}</Dialog.Title>
            <Dialog.Close
              aria-label={c.close}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mb-4 text-sm text-white/60">{c.sub}</Dialog.Description>
          <ul className="-mx-1 flex flex-col gap-2 overflow-y-auto px-1 pb-1">
            {CONNECTOR_ORDER.map((id) => {
              const status = statusOf(id);
              return (
                <li
                  key={id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 transition ${status === "connected" ? "border-emerald-400/25 bg-emerald-400/[0.06]" : "border-white/10 bg-white/[0.04] hover:border-white/20"}`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5">
                    <ConnectorIcon id={id} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold" dir="ltr">
                      {c.names[id]}
                    </span>
                    <span className="block text-xs text-white/55">{c.about[id]}</span>
                  </span>
                  {status === "connected" ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                      <Check className="h-3.5 w-3.5" /> {c.connected}
                    </span>
                  ) : status === "connect" ? (
                    <button
                      type="button"
                      onClick={connectGoogle}
                      disabled={linking || identities.isPending}
                      className="flex shrink-0 items-center gap-1.5 rounded-full bg-purple-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_14px_rgba(168,85,247,0.6)] transition hover:bg-purple-400 disabled:opacity-60"
                    >
                      {linking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {c.connect}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toast(c.soonToast)}
                      className="shrink-0 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/55 transition hover:border-white/30 hover:text-white/80"
                    >
                      {c.soon}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
