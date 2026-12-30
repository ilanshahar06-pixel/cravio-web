import { useEffect, useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { useI18n } from "@/lib/i18n";
import {
  installDismissKey,
  installPlatform,
  type InstallPlatform,
} from "@/lib/native-export/install";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

/** Pull-up on phones: one-tap install on Android, the Share → Add to Home Screen guide on iOS. Once dismissed it stays away. */
export function InstallBanner({
  slug,
  name,
  iconUrl,
}: {
  slug: string;
  name: string;
  iconUrl: string;
}) {
  const { lang, dir } = useI18n();
  const c = GROWTH_COPY[lang];
  const [platform, setPlatform] = useState<InstallPlatform | null>(null);
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(installDismissKey(slug))) return;
    } catch {
      /* private mode */
    }
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    const p = installPlatform(navigator.userAgent, {
      standalone,
      maxTouchPoints: navigator.maxTouchPoints,
    });
    if (!p) return;
    setPlatform(p);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const t = window.setTimeout(() => setShown(true), 2500);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.clearTimeout(t);
    };
  }, [slug]);

  function dismiss() {
    setShown(false);
    try {
      localStorage.setItem(installDismissKey(slug), String(Date.now()));
    } catch {
      /* ignore */
    }
  }

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => ({ outcome: "dismissed" }));
    setPrompt(null);
    if (choice.outcome === "accepted") dismiss();
  }

  useEscape(!!platform && shown, () => dismiss());
  if (!platform || !shown) return null;
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 p-3 animate-in slide-in-from-bottom-8 fade-in duration-500"
      dir={dir}
      role="dialog"
      aria-label={c.installTitle}
    >
      <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-[#120b22]/90 p-4 text-white shadow-[0_-10px_50px_-10px_rgba(168,85,247,.6)] backdrop-blur-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
        <button
          onClick={dismiss}
          aria-label={c.close}
          className="absolute end-5 top-5 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
        <div className="flex items-center gap-3 pe-8">
          <img
            src={iconUrl}
            onError={(e) => {
              e.currentTarget.src = "/favicon.png";
            }}
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 rounded-2xl shadow-[0_0_18px_-4px_rgba(34,211,238,.7)]"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold">{name}</p>
            <p className="text-xs text-white/60">{c.installTitle}</p>
          </div>
        </div>
        {platform === "android" ? (
          <div className="mt-3">
            <p className="text-sm text-white/75">
              {prompt ? c.installAndroid : c.installAndroidManual}
            </p>
            {prompt && (
              <button
                onClick={install}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 py-3 text-sm font-bold shadow-[0_0_24px_-6px_rgba(168,85,247,.9)]"
              >
                <Download size={17} /> {c.installButton}
              </button>
            )}
          </div>
        ) : (
          <ol className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10">
                <Share size={16} className="text-cyan-300" />
              </span>
              {c.installIos1}
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10">
                <PlusSquare size={16} className="text-cyan-300" />
              </span>
              {c.installIos2}
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-xs font-bold text-cyan-300">
                ✓
              </span>
              {c.installIos3}
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
