import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Maximize, Minimize, Repeat2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ARCADE_COPY, type ArcadeGame } from "@/lib/arcade-catalog";
import { arcadeGameHtml } from "@/lib/arcade/games";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";

/** Plays an Arcade game full screen, right on the page (the game runs in a sandboxed frame). */
export function ArcadePlayer({
  game,
  onClose,
  onRemix,
  remixing,
}: {
  game: ArcadeGame;
  onClose: () => void;
  onRemix: (g: ArcadeGame) => void;
  remixing?: boolean;
}) {
  const { lang, dir } = useI18n();
  const c = ARCADE_COPY[lang] ?? ARCADE_COPY.en;
  const html = useMemo(() => arcadeGameHtml(game, lang), [game, lang]);
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const store = useCreationStorage(frame, `arcade:${game.id}`, game.id);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.fullscreenElement && onClose();
    const fs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void root.current?.requestFullscreen?.().catch(() => {});
  };
  const btn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white";
  return createPortal(
    <div ref={root} dir={dir} role="dialog" aria-label={game.name} className="fixed inset-0 z-[90] bg-[#07040f]">
      <iframe
        ref={frame}
        title={game.name}
        srcDoc={store.ready ? withStorage(html, `arcade:${game.id}`, store.seed) : undefined}
        sandbox="allow-scripts"
        allow="autoplay; fullscreen; gamepad"
        onLoad={() => frame.current?.focus()}
        className="absolute inset-0 h-full w-full border-0"
      />
      <div
        className="absolute end-2 top-2 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0716]/70 p-1 sm:ps-3 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl"
        style={{ marginTop: "env(safe-area-inset-top)" }}
      >
        <span className="max-w-[40vw] truncate pe-1 font-display text-sm font-bold text-white max-sm:hidden">{game.name}</span>
        <button
          type="button"
          onClick={() => onRemix(game)}
          disabled={remixing}
          aria-label={c.remix}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-3 text-xs font-bold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,.9)] disabled:opacity-60"
        >
          {remixing ? <Loader2 size={14} className="animate-spin" /> : <Repeat2 size={14} />}
          <span className="max-sm:hidden">{c.remix}</span>
        </button>
        <button type="button" onClick={toggleFull} className={btn} aria-label="Fullscreen">
          {full ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
        <button type="button" onClick={onClose} className={btn} aria-label={c.close}>
          <X size={17} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
