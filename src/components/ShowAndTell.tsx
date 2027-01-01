// "Show and tell": record the screen while talking, and the recording joins the message as a
// video, so Cravio sees what you point at and hears what to change. Phones can't record their
// screen from a browser, so there the camera opens instead.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, MicOff, Square, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { localized, type Lang } from "@/lib/langs";
import { clock } from "@/lib/large-files";

export const MAX_RECORD_SECONDS = 300;

export const RECORD_COPY: Record<Lang, { menu: string; prompt: string; recording: string; done: string; cancel: string; noMic: string; failed: string; limit: string }> = localized({
  he: { menu: "הקלט והראה", prompt: "צפה בסרטון שצירפתי ועשה את מה שאני מראה ומבקש בו.", recording: "מקליט. דברו והראו מה לשנות", done: "סיום וצירוף", cancel: "ביטול ההקלטה", noMic: "אין גישה למיקרופון, אז המסך מוקלט בלי קול", failed: "ההקלטה לא הצליחה. נסו שוב.", limit: "ההקלטה הגיעה ל־5 דקות ונעצרה" },
  en: { menu: "Record and show", prompt: "Watch the video I attached and do what I show and ask for in it.", recording: "Recording. Talk and show what to change", done: "Finish and attach", cancel: "Cancel the recording", noMic: "No microphone access, so the screen is recorded without sound", failed: "The recording didn't work. Try again.", limit: "The recording reached 5 minutes and stopped" },
  ar: { menu: "سجّل وأرِنا", prompt: "شاهد الفيديو الذي أرفقته ونفّذ ما أعرضه وأطلبه فيه.", recording: "جارٍ التسجيل. تكلّم وأرِنا ما يجب تغييره", done: "إنهاء وإرفاق", cancel: "إلغاء التسجيل", noMic: "لا يوجد إذن للميكروفون، لذا تُسجَّل الشاشة بلا صوت", failed: "لم ينجح التسجيل. حاول مجددًا.", limit: "بلغ التسجيل 5 دقائق وتوقف" },
  ru: { menu: "Записать и показать", prompt: "Посмотри приложенное видео и сделай то, что я в нём показываю и прошу.", recording: "Идёт запись. Говорите и показывайте, что изменить", done: "Завершить и прикрепить", cancel: "Отменить запись", noMic: "Нет доступа к микрофону, экран записывается без звука", failed: "Запись не удалась. Попробуйте ещё раз.", limit: "Запись достигла 5 минут и остановилась" },
  es: { menu: "Graba y muestra", prompt: "Mira el video que adjunté y haz lo que muestro y pido en él.", recording: "Grabando. Habla y muestra qué cambiar", done: "Terminar y adjuntar", cancel: "Cancelar la grabación", noMic: "Sin acceso al micrófono: la pantalla se graba sin sonido", failed: "La grabación no funcionó. Inténtalo de nuevo.", limit: "La grabación llegó a 5 minutos y se detuvo" },
});

type Session = { recorder: MediaRecorder; release: () => void; keep: boolean };

const FORMATS = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];

export function useShowAndTell(onFile: (f: File) => void) {
  const { lang, dir } = useI18n();
  const c = RECORD_COPY[lang];
  const session = useRef<Session | null>(null);
  const starting = useRef(false);
  const gone = useRef(false);
  const camera = useRef<HTMLInputElement>(null);
  const deliver = useRef(onFile);
  deliver.current = onFile;
  const [live, setLive] = useState<{ mic: boolean } | null>(null);
  const [seconds, setSeconds] = useState(0);

  const finish = (keep: boolean) => {
    const s = session.current;
    if (!s || s.recorder.state === "inactive") return;
    s.keep = keep;
    s.recorder.stop();
  };

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      finish(false);
    };
  }, []);

  useEffect(() => {
    if (!live) return;
    const from = Date.now();
    const t = setInterval(() => {
      const s = Math.floor((Date.now() - from) / 1000);
      setSeconds(s);
      if (s >= MAX_RECORD_SECONDS) {
        clearInterval(t);
        toast(c.limit);
        finish(true);
      }
    }, 250);
    return () => clearInterval(t);
  }, [live, c.limit]);

  async function start() {
    if (session.current || starting.current) return;
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") {
      camera.current?.click();
      return;
    }
    starting.current = true;
    const tracks: MediaStreamTrack[] = [];
    let mixer: AudioContext | null = null;
    const release = () => {
      tracks.forEach((t) => t.stop());
      void mixer?.close().catch(() => {});
    };
    try {
      // preferCurrentTab: the builder's own tab is offered first, where the creation is.
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: true, preferCurrentTab: true } as DisplayMediaStreamOptions);
      tracks.push(...screen.getTracks());
      let mic: MediaStream | null = null;
      try {
        mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        tracks.push(...mic.getTracks());
      } catch {
        toast(c.noMic);
      }
      const picture = screen.getVideoTracks()[0]!;
      // The person left, or stopped sharing while the microphone was being asked for.
      if (gone.current || picture.readyState === "ended") return release();

      const sounds = [screen, mic].filter((s): s is MediaStream => !!s?.getAudioTracks().length);
      let sound = sounds[0]?.getAudioTracks()[0];
      if (sounds.length > 1) {
        mixer = new AudioContext();
        const out = mixer.createMediaStreamDestination();
        for (const s of sounds) mixer.createMediaStreamSource(s).connect(out);
        sound = out.stream.getAudioTracks()[0];
      }
      const type = FORMATS.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(new MediaStream(sound ? [picture, sound] : [picture]), {
        ...(type ? { mimeType: type } : {}),
        videoBitsPerSecond: 2_500_000,
        audioBitsPerSecond: 64_000,
      });
      const chunks: Blob[] = [];
      const s: Session = { recorder, release, keep: true };
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        release();
        session.current = null;
        if (gone.current) return;
        setLive(null);
        if (!s.keep) return;
        const mime = (recorder.mimeType || "video/webm").split(";")[0]!;
        const blob = new Blob(chunks, { type: mime });
        if (!blob.size) return void toast.error(c.failed);
        deliver.current(new File([blob], `screen-recording.${mime.includes("mp4") ? "mp4" : "webm"}`, { type: mime }));
      };
      // "Stop sharing" in the browser's own bar finishes the recording too.
      picture.addEventListener("ended", () => finish(true));
      recorder.start(1000);
      session.current = s;
      setSeconds(0);
      setLive({ mic: !!mic });
    } catch (e) {
      release();
      // Closing the browser's picker is a change of mind, not an error.
      if ((e as DOMException)?.name !== "NotAllowedError" && (e as DOMException)?.name !== "AbortError") toast.error(c.failed);
    } finally {
      starting.current = false;
    }
  }

  const ui = (
    <>
      <input
        ref={camera}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) deliver.current(f);
        }}
      />
      {live && createPortal(
        <div
          dir={dir}
          role="status"
          className="fixed inset-x-0 top-[calc(.75rem+env(safe-area-inset-top))] z-[120] mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-2.5 rounded-full border border-border bg-popover/95 py-1.5 pe-1.5 ps-4 text-sm text-popover-foreground shadow-2xl backdrop-blur-xl"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500 motion-safe:animate-pulse" aria-hidden />
          <span className="font-mono font-semibold tabular-nums" dir="ltr">{clock(seconds)}</span>
          {live.mic ? <Mic className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /> : <MicOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
          <span className="hidden truncate text-muted-foreground sm:inline">{c.recording}</span>
          <button type="button" onClick={() => finish(true)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 font-semibold text-primary-foreground transition hover:opacity-90">
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden /> {c.done}
          </button>
          <button type="button" onClick={() => finish(false)} aria-label={c.cancel} title={c.cancel} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>,
        document.body,
      )}
    </>
  );

  return { start: () => void start(), ui };
}
