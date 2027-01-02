// The window for watching a video that was attached to a message: Cravio's own frame and controls,
// in both themes. The file is on the device it was sent from; elsewhere the still is shown, with a
// line that says why.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Clapperboard, ImagePlus, Loader2, Maximize, Pause, Play, Repeat, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { clock } from "@/lib/large-files";
import { CHAT_IMAGE_COPY } from "@/lib/chat-images";
import { findVideo } from "@/lib/video-store";

export const VIDEO_VIEW_COPY = localized({
  he: { watch: "צפייה בסרטון", loading: "טוען את הסרטון…", missing: "הסרטון המלא כבר לא שמור במכשיר הזה. סרטונים נשמרים רק במכשיר שממנו נשלחו.", play: "נגן", pause: "השהה", again: "נגן שוב", mute: "השתק", unmute: "בטל השתקה", full: "מסך מלא", speed: "מהירות", loop: "ניגון חוזר", seek: "מיקום בסרטון" },
  en: { watch: "Watch video", loading: "Loading the video…", missing: "The full video isn't saved on this device. Videos are kept only on the device they were sent from.", play: "Play", pause: "Pause", again: "Play again", mute: "Mute", unmute: "Unmute", full: "Full screen", speed: "Speed", loop: "Repeat", seek: "Position in the video" },
  ar: { watch: "مشاهدة الفيديو", loading: "جارٍ تحميل الفيديو…", missing: "الفيديو الكامل غير محفوظ على هذا الجهاز. تُحفظ الفيديوهات فقط على الجهاز الذي أُرسلت منه.", play: "تشغيل", pause: "إيقاف مؤقت", again: "تشغيل مرة أخرى", mute: "كتم الصوت", unmute: "إلغاء الكتم", full: "ملء الشاشة", speed: "السرعة", loop: "تكرار", seek: "الموضع في الفيديو" },
  ru: { watch: "Смотреть видео", loading: "Загружаем видео…", missing: "Полного видео нет на этом устройстве. Видео хранятся только на том устройстве, с которого отправлены.", play: "Воспроизвести", pause: "Пауза", again: "Ещё раз", mute: "Выключить звук", unmute: "Включить звук", full: "Во весь экран", speed: "Скорость", loop: "Повтор", seek: "Позиция в видео" },
  es: { watch: "Ver video", loading: "Cargando el video…", missing: "El video completo no está guardado en este dispositivo. Los videos se guardan solo en el dispositivo desde el que se enviaron.", play: "Reproducir", pause: "Pausar", again: "Ver de nuevo", mute: "Silenciar", unmute: "Activar sonido", full: "Pantalla completa", speed: "Velocidad", loop: "Repetir", seek: "Posición en el video" },
});

const SPEEDS = [1, 1.5, 2, 0.5];
const ICON_BTN = "grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground/75 transition hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60";

export function VideoWindow({ id, name, still, lang, onClose, onReuse }: {
  id: string;
  name: string;
  still?: string;
  lang: Lang;
  onClose: () => void;
  onReuse?: () => void;
}) {
  const { dir } = useI18n();
  const c = VIDEO_VIEW_COPY[lang];
  const ic = CHAT_IMAGE_COPY[lang] ?? CHAT_IMAGE_COPY.en;
  return (
    <Dialog.Root open onOpenChange={(o) => { if (!o) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-background/70 backdrop-blur-xl animate-in fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          dir={dir}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[91] flex max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-primary/25 bg-card text-foreground shadow-[0_30px_80px_-20px_rgba(124,58,237,.5)] outline-none animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
        >
          <span aria-hidden className="h-1 shrink-0 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400" />
          <header className="flex shrink-0 items-center gap-3 px-3 py-2.5 sm:px-4">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <Clapperboard className="h-5 w-5" />
            </span>
            <Dialog.Title className="min-w-0 flex-1 truncate text-sm font-bold" title={name}>
              <bdi>{name}</bdi>
            </Dialog.Title>
            <Dialog.Close aria-label={ic.close} title={ic.close} className={`${ICON_BTN} bg-foreground/5`}>
              <X className="h-5 w-5" />
            </Dialog.Close>
          </header>
          <Player id={id} name={name} still={still} copy={c} />
          {onReuse && (
            <footer className="flex shrink-0 justify-center px-4 pb-4">
              <button type="button" onClick={onReuse} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/85 transition hover:bg-foreground/5">
                <ImagePlus className="h-4 w-4" aria-hidden /> {ic.reuse}
              </button>
            </footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Player({ id, name, still, copy: c }: { id: string; name: string; still?: string; copy: (typeof VIDEO_VIEW_COPY)["en"] }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  // A browser recording has no length written in it: jumping past its end reveals it, then it starts.
  const measuring = useRef(false);

  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    void findVideo(id).then((file) => {
      if (!alive) return;
      if (!file) return setMissing(true);
      url = URL.createObjectURL(file);
      setSrc(url);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  // A smooth bar while playing (timeupdate alone moves it four times a second).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      if (ref.current && !measuring.current) setTime(ref.current.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const start = useCallback(() => void ref.current?.play().catch(() => {}), []);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) start();
    else v.pause();
  };
  const seek = (to: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(0, to), length || to);
    setTime(v.currentTime);
    setEnded(false);
  };
  const full = () => {
    const v = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!v) return;
    if (v.requestFullscreen) void v.requestFullscreen().catch(() => {});
    else v.webkitEnterFullscreen?.(); // iPhone
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("button, input")) return;
    if (e.key === " ") toggle();
    else if (e.key === "ArrowRight") seek(time + 5);
    else if (e.key === "ArrowLeft") seek(time - 5);
    else return;
    e.preventDefault();
  };

  if (missing)
    return (
      <div className="flex min-h-0 flex-col items-center gap-4 px-4 pb-5">
        {still && <img src={still} alt={name} className="min-h-0 max-w-full shrink rounded-2xl object-contain" />}
        <p role="status" className="max-w-md shrink-0 text-center text-sm text-muted-foreground">{c.missing}</p>
      </div>
    );
  const mainLabel = playing ? c.pause : ended ? c.again : c.play;
  const MainIcon = playing ? Pause : ended ? RotateCcw : Play;
  const done = length > 0 ? Math.min(100, (time / length) * 100) : 0;
  return (
    <>
      {/* The picture itself always sits on black, in both themes. */}
      <div tabIndex={0} role="group" aria-label={name} onKeyDown={onKey} className="relative mx-3 flex min-h-40 shrink items-center justify-center overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/60 sm:mx-4" style={{ background: "#000" }}>
        {src ? (
          <video
            ref={ref}
            src={src}
            poster={still}
            playsInline
            muted={muted}
            loop={loop}
            aria-label={name}
            onClick={toggle}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration)) {
                setLength(v.duration);
                start();
              } else {
                measuring.current = true;
                v.currentTime = 1e7;
              }
            }}
            onDurationChange={(e) => {
              const v = e.currentTarget;
              if (!Number.isFinite(v.duration)) return;
              setLength(v.duration);
              if (!measuring.current) return;
              measuring.current = false;
              v.currentTime = 0;
              start();
            }}
            onPlay={() => { setPlaying(true); setEnded(false); }}
            onPause={() => setPlaying(false)}
            onEnded={() => { if (!measuring.current) { setPlaying(false); setEnded(true); setTime(length); } }}
            onError={() => setMissing(true)}
            className="block max-h-[calc(100dvh-15rem)] w-full cursor-pointer object-contain"
          />
        ) : (
          <span role="status" aria-label={c.loading} className="py-16">
            <Loader2 className="h-8 w-8 animate-spin" style={{ color: "#fff" }} aria-hidden />
          </span>
        )}
        {src && !playing && (
          <button type="button" onClick={toggle} aria-label={mainLabel} className="absolute inset-0 m-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 shadow-[0_0_40px_rgba(168,85,247,.7)] transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 motion-reduce:transition-none" style={{ color: "#fff" }}>
            <MainIcon className={`h-7 w-7 ${ended ? "" : "fill-current"}`} />
          </button>
        )}
      </div>
      {/* Players run left to right in every language. */}
      <div dir="ltr" className="shrink-0 px-3 pb-3 pt-2 sm:px-4">
        <div className="relative flex h-6 items-center">
          <span aria-hidden className="absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-foreground/15">
            <span className="block h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400" style={{ width: `${done}%` }} />
          </span>
          <span aria-hidden className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 border-primary bg-card shadow" style={{ left: `calc(${done}% + ${8 - done * 0.16}px)` }} />
          <input type="range" min={0} max={length || 1} step="any" value={Math.min(time, length || 1)} disabled={!src || !length} onChange={(e) => seek(Number(e.target.value))} aria-label={c.seek} aria-valuetext={`${clock(time)} / ${clock(length)}`} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-primary/60" />
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={toggle} disabled={!src} aria-label={mainLabel} title={mainLabel} className={`${ICON_BTN} text-primary hover:text-primary`}>
            <MainIcon className={`h-5 w-5 ${ended && !playing ? "" : "fill-current"}`} />
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? c.unmute : c.mute} title={muted ? c.unmute : c.mute} className={ICON_BTN}>
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <span className="ms-1 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{clock(time)} / {clock(length)}</span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={() => {
              const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
              setSpeed(next);
              if (ref.current) ref.current.playbackRate = next;
            }}
            aria-label={`${c.speed}: ${speed}×`}
            title={c.speed}
            className={`${ICON_BTN} text-xs font-bold tabular-nums ${speed !== 1 ? "bg-primary/15 text-primary" : ""}`}
          >
            {speed}×
          </button>
          <button type="button" onClick={() => setLoop((l) => !l)} aria-pressed={loop} aria-label={c.loop} title={c.loop} className={`${ICON_BTN} ${loop ? "bg-primary/15 text-primary" : ""}`}>
            <Repeat className="h-5 w-5" />
          </button>
          <button type="button" onClick={full} disabled={!src} aria-label={c.full} title={c.full} className={ICON_BTN}>
            <Maximize className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
