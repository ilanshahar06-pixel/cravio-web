import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Square, Volume2, VolumeX, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";
import { liveVoiceChat } from "@/lib/projects.functions";
import { speakLive, transcribeLive } from "@/lib/voice/voice.functions";
import { voiceCopy } from "@/lib/voice/copy";
import {
  BARGE_KEY,
  bargeStep,
  BUILD_COUNTDOWN,
  buildAction,
  isPersona,
  levelOf,
  nextSentences,
  firstChunk,
  FIRST_AUDIO_WAIT_MS,
  sameUtterance,
  SILENCE_MS,
  PERSONA_IDS,
  PERSONA_KEY,
  PERSONAS,
  pickVoice,
  recentTurns,
  speakable,
  SPEECH_LANG,
  spokenPart,
  type PersonaId,
  type VoiceState,
  type VoiceTurn,
} from "@/lib/voice/live";
import { SPEECH_LOCALES } from "@/lib/langs";

/* Minimal Web Speech API typings (not in lib.dom.d.ts). */
type RecResult = { isFinal: boolean; 0: { transcript: string } };
type RecEvent = { resultIndex: number; results: ArrayLike<RecResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export type BuildResult = "sent" | "busy";

type Props = {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  dir: "rtl" | "ltr";
  projectId?: string;
  /** Sends a spoken build instruction to the builder (after the countdown). */
  onBuild?: (prompt: string) => BuildResult;
};

/**
 * Cravio Live: a hands-free voice call with Cravio. Listens with the browser's speech
 * recognition (or records and transcribes where that is missing), streams a short spoken reply
 * read by Cravio's neural voice (or the best browser voice), lets the person cut in at any time,
 * and turns build requests into a builder prompt after a short, cancellable countdown.
 * Everything audio starts only after the person opens the sheet, never during SSR.
 */
export function CravioLiveVoiceSheet({ open, onClose, lang, dir, projectId, onBuild }: Props) {
  if (!open) return null;
  return (
    <LiveVoice onClose={onClose} lang={lang} dir={dir} projectId={projectId} onBuild={onBuild} />
  );
}

function LiveVoice({ onClose, lang, dir, projectId, onBuild }: Omit<Props, "open">) {
  const c = voiceCopy(lang);
  const [state, setStateRaw] = useState<VoiceState>("idle");
  const [persona, setPersona] = useState<PersonaId>("warm");
  const [barge, setBarge] = useState(true);
  const [muted, setMuted] = useState(false);
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  // The microphone could not be opened: a friendly note and a "Try again" that asks again.
  const [micProblem, setMicProblem] = useState<"denied" | "missing" | null>(null);
  const [micAttempt, setMicAttempt] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState<{ text: string; left: number } | null>(null);

  // Live values for audio callbacks (which outlive renders).
  const stateRef = useRef<VoiceState>("idle");
  const setState = (s: VoiceState) => {
    stateRef.current = s;
    setStateRaw(s);
  };
  const personaRef = useRef(persona);
  personaRef.current = persona;
  const bargeRef = useRef(barge);
  bargeRef.current = barge;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const turnsRef = useRef<VoiceTurn[]>([]);
  const genRef = useRef(0);
  const sayingRef = useRef("");
  const activeRef = useRef(true);
  const neuralOffRef = useRef(false);
  // This reply is read by the browser voice (the neural voice was too slow for its first line).
  const browserReplyRef = useRef(false);
  // The last thing sent as a question, so a late "final" transcript is not asked twice.
  const askedRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<{ text: string; audio: Promise<string | null> }[]>([]);
  const playingRef = useRef(false);
  const recRef = useRef<Recognition | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);

  // Saved preferences (read after hydration only).
  useEffect(() => {
    try {
      const p = localStorage.getItem(PERSONA_KEY);
      if (isPersona(p)) setPersona(p);
      if (localStorage.getItem(BARGE_KEY) === "0") setBarge(false);
    } catch {
      /* private mode */
    }
  }, []);

  /** Stops everything Cravio is saying or about to say. */
  const hush = useCallback(() => {
    genRef.current++;
    queueRef.current = [];
    playingRef.current = false;
    sayingRef.current = "";
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* none */
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
  }, []);

  const interrupt = useCallback(() => {
    hush();
    setState("listening");
  }, [hush]);

  /** Speaks one sentence with the browser's own best voice. */
  const speakBrowser = (text: string, gen: number) =>
    new Promise<void>((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth || gen !== genRef.current) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH_LANG[lang];
      const v = pickVoice(synth.getVoices(), lang);
      if (v) u.voice = v;
      u.rate = PERSONAS[personaRef.current].rate;
      u.pitch = PERSONAS[personaRef.current].pitch;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.speak(u);
    });

  const playAudio = (b64: string, gen: number) =>
    new Promise<void>((resolve) => {
      if (gen !== genRef.current) return resolve();
      const a = audioRef.current ?? (audioRef.current = new Audio());
      a.src = `data:audio/mpeg;base64,${b64}`;
      a.playbackRate = PERSONAS[personaRef.current].rate;
      a.onended = () => resolve();
      a.onerror = () => resolve();
      a.onpause = () => resolve();
      a.play().catch(() => resolve());
    });

  /** Plays the speech queue in order; neural audio is fetched ahead while the last line plays. */
  const pump = useCallback(async () => {
    if (playingRef.current) return;
    playingRef.current = true;
    const gen = genRef.current;
    while (queueRef.current.length && gen === genRef.current) {
      const item = queueRef.current.shift()!;
      setState("speaking");
      const audio = await item.audio;
      if (gen !== genRef.current) break;
      if (audio) await playAudio(audio, gen);
      else await speakBrowser(item.text, gen);
    }
    if (gen === genRef.current) {
      playingRef.current = false;
      if (stateRef.current === "speaking" && !replyStreamingRef.current) setState("listening");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const replyStreamingRef = useRef(false);

  const enqueue = (sentence: string, first = false) => {
    const text = speakable(sentence);
    if (!text || mutedRef.current) return;
    const neural: Promise<string | null> =
      neuralOffRef.current || browserReplyRef.current
        ? Promise.resolve(null)
        : speakLive({
            data: { text: text.slice(0, 400), lang, voice: PERSONAS[personaRef.current].voice },
          })
            .then((r) => {
              if (!r.audio) neuralOffRef.current = true;
              return r.audio;
            })
            .catch(() => {
              neuralOffRef.current = true;
              return null;
            });
    // The first line never waits long: if the neural voice is slow, the browser voice reads
    // this whole reply, so speech starts within a few hundred milliseconds.
    const audio = first
      ? Promise.race([
          neural,
          new Promise<string | null>((res) =>
            window.setTimeout(() => {
              browserReplyRef.current = true;
              res(null);
            }, FIRST_AUDIO_WAIT_MS),
          ),
        ])
      : neural.then((a) => (browserReplyRef.current ? null : a));
    queueRef.current.push({ text, audio });
    void pump();
  };

  /** One spoken question: stream the reply, speak it sentence by sentence, then offer the build. */
  const ask = useCallback(
    async (text: string) => {
      const said = text.trim();
      if (!said) return;
      hush();
      askedRef.current = said;
      browserReplyRef.current = false;
      const gen = genRef.current;
      setHeard(said);
      setReply("");
      setError(null);
      turnsRef.current.push({ role: "user", content: said });
      setState("thinking");
      replyStreamingRef.current = true;
      let full = "";
      try {
        const res = await liveVoiceChat({
          data: {
            projectId,
            persona: personaRef.current,
            lang,
            messages: recentTurns(turnsRef.current),
          },
        });
        const reader = (res.stream as ReadableStream<string>).getReader();
        let offset = 0;
        let started = false;
        const say = (t: string) => {
          enqueue(t, !started);
          started = true;
        };
        for (;;) {
          const { done, value } = await reader.read();
          if (gen !== genRef.current) {
            void reader.cancel();
            return;
          }
          if (done) break;
          full += value;
          const spoken = spokenPart(full);
          setReply(spoken);
          sayingRef.current = norm(spoken);
          // Speech starts on the first few words, not the first full sentence.
          if (!started) {
            const cut = firstChunk(spoken);
            if (cut > 0 && !/[.!?…؟\n]/.test(spoken.slice(0, cut))) {
              say(spoken.slice(0, cut));
              offset = cut;
            }
          }
          const next = nextSentences(spoken, offset);
          offset = next.offset;
          next.sentences.forEach(say);
        }
        const spoken = spokenPart(full);
        nextSentences(spoken, offset, true).sentences.forEach(say);
        sayingRef.current = norm(spoken);
        setReply(spoken);
      } catch {
        if (gen === genRef.current) {
          setError(c.failed);
          setState("listening");
        }
        return;
      } finally {
        replyStreamingRef.current = false;
      }
      if (gen !== genRef.current) return;
      turnsRef.current.push({ role: "assistant", content: full });
      if (!queueRef.current.length && !playingRef.current) setState("listening");
      const build = buildAction(full);
      if (build && onBuild) setPending({ text: build, left: BUILD_COUNTDOWN });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hush, lang, projectId, onBuild],
  );
  const askRef = useRef(ask);
  askRef.current = ask;

  // Build countdown: the instruction goes to the builder unless the person cancels.
  useEffect(() => {
    if (!pending) return;
    if (pending.left <= 0) {
      const r = onBuild?.(pending.text);
      toast.success(r === "busy" ? c.buildBusy : c.buildSent);
      setPending(null);
      return;
    }
    const t = window.setTimeout(
      () => setPending((p) => (p ? { ...p, left: p.left - 1 } : p)),
      1000,
    );
    return () => window.clearTimeout(t);
  }, [pending, onBuild, c.buildBusy, c.buildSent]);

  /** Records one question (browsers without live recognition), then transcribes it. */
  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") return;
    hush();
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) =>
      MediaRecorder.isTypeSupported?.(t),
    );
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      setRecording(false);
      recorderRef.current = null;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      if (blob.size < 800 || !activeRef.current) return setState("listening");
      setState("thinking");
      const b64 = await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.readAsDataURL(blob);
      });
      try {
        const { text } = await transcribeLive({ data: { audio: b64, mediaType: blob.type, lang } });
        if (text) void askRef.current(text);
        else {
          setError(c.failed);
          setState("listening");
        }
      } catch {
        setError(c.failed);
        setState("listening");
      }
    };
    recorderRef.current = rec;
    rec.start();
    window.setTimeout(() => rec.state === "recording" && rec.stop(), 45000);
    setRecording(true);
    setState("listening");
  }, [hush, lang, c.failed]);

  // The call: mic, level meter, recognition. Starts when the sheet opens; all stops on close.
  useEffect(() => {
    activeRef.current = true;
    let raf = 0;
    let silence = 0;
    let bargeState = { frames: 0 };
    (async () => {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (err) {
        const name = (err as { name?: string } | null)?.name ?? "";
        if (activeRef.current)
          setMicProblem(
            /NotFound|DevicesNotFound|Overconstrained/.test(name) ? "missing" : "denied",
          );
        return;
      }
      if (!activeRef.current) return stream.getTracks().forEach((t) => t.stop());
      setMicProblem(null);
      streamRef.current = stream;
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      let smooth = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        const level = levelOf(buf);
        smooth = smooth * 0.75 + level * 0.25;
        orbRef.current?.style.setProperty("--lvl", smooth.toFixed(3));
        // Without live recognition, a loud voice over Cravio's speech is the barge-in signal.
        if (!recRef.current) {
          const r = bargeStep(bargeState, {
            enabled: bargeRef.current,
            speaking: stateRef.current === "speaking",
            level,
          });
          bargeState = r.state;
          if (r.interrupt) startRecording();
        }
        raf = requestAnimationFrame(tick);
      };
      tick();

      const Rec = recognitionCtor();
      if (!Rec) {
        setFallback(true);
        setState("idle");
        return;
      }
      // A browser that rejects the locale (Cantonese, Pidgin, Shahmukhi) moves on to the next one.
      const locales = SPEECH_LOCALES[lang] ?? [SPEECH_LANG[lang]];
      let localeIndex = 0;
      const startRec = () => {
        if (!activeRef.current) return;
        const rec = new Rec();
        rec.lang = locales[localeIndex] ?? SPEECH_LANG[lang];
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (e) => {
          let interim = "";
          let final = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) final += t;
            else interim += t;
          }
          const busy = stateRef.current === "speaking" || stateRef.current === "thinking";
          const words = norm(final || interim);
          // Cravio hearing its own voice is not the person talking.
          const echo = !!words && sayingRef.current.includes(words);
          if (busy) {
            if (!bargeRef.current || echo || words.length < 2) return;
            interrupt();
          }
          if (interim) setHeard(interim);
          window.clearTimeout(silence);
          if (final.trim()) {
            // Already sent early from the interim words: don't ask again.
            if (sameUtterance(final, askedRef.current)) return;
            void askRef.current(final);
          } else if (interim.trim()) {
            // Phones can take 2-3 s to mark speech final; 600 ms of quiet is enough.
            silence = window.setTimeout(() => {
              if (!activeRef.current || sameUtterance(interim, askedRef.current)) return;
              void askRef.current(interim);
              // Start a fresh recognition, so the old words don't come back as "final".
              try {
                rec.abort();
              } catch {
                /* gone */
              }
            }, SILENCE_MS);
          }
        };
        rec.onerror = (e) => {
          if (e.error === "language-not-supported" && localeIndex + 1 < locales.length) {
            localeIndex += 1; // onend restarts with the next locale
            return;
          }
          if (e.error === "not-allowed" || e.error === "service-not-allowed") {
            activeRef.current && setFallback(true);
            recRef.current = null;
          }
        };
        // Recognition stops by itself after a while; keep the call going.
        rec.onend = () => {
          if (activeRef.current && recRef.current === rec) window.setTimeout(startRec, 150);
        };
        recRef.current = rec;
        try {
          rec.start();
        } catch {
          /* already running */
        }
      };
      startRec();
      setState("listening");
    })();

    return () => {
      activeRef.current = false;
      window.clearTimeout(silence);
      cancelAnimationFrame(raf);
      genRef.current++;
      const rec = recRef.current;
      recRef.current = null;
      try {
        rec?.abort();
      } catch {
        /* gone */
      }
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      try {
        window.speechSynthesis?.cancel();
      } catch {
        /* none */
      }
      audioRef.current?.pause();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void ctxRef.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, micAttempt]);

  // Escape closes; the browser's voices load lazily.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    window.speechSynthesis?.getVoices();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const choosePersona = (p: PersonaId) => {
    setPersona(p);
    try {
      localStorage.setItem(PERSONA_KEY, p);
    } catch {
      /* private mode */
    }
  };
  const toggleBarge = () => {
    setBarge((b) => {
      try {
        localStorage.setItem(BARGE_KEY, b ? "0" : "1");
      } catch {
        /* private mode */
      }
      return !b;
    });
  };
  const toggleMute = () => {
    setMuted((m) => {
      if (!m) hush();
      return !m;
    });
  };

  const orbTone =
    state === "speaking"
      ? "from-fuchsia-400 via-purple-500 to-cyan-400"
      : state === "thinking"
        ? "from-purple-500 via-indigo-500 to-fuchsia-500"
        : state === "listening"
          ? "from-cyan-300 via-sky-500 to-purple-500"
          : "from-purple-600/70 via-indigo-600/60 to-cyan-500/60";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={c.title}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#0c0817]/95 p-5 text-white shadow-[0_30px_80px_-20px_rgba(124,58,237,.55)] backdrop-blur-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden />
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg leading-tight">{c.title}</h2>
            <p className="text-xs text-white/55">{c.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? c.unmute : c.mute}
            title={muted ? c.unmute : c.mute}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        {/* Persona */}
        <div
          role="radiogroup"
          aria-label={c.persona}
          className="mt-4 flex flex-wrap justify-center gap-1.5"
        >
          {PERSONA_IDS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={persona === p}
              onClick={() => choosePersona(p)}
              className={`rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-xl transition ${
                persona === p
                  ? "border-cyan-400/40 bg-cyan-400/15 text-cyan-100 shadow-[0_0_14px_-4px_rgba(34,211,238,.7)]"
                  : "border-white/10 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              {c.personas[p]}
            </button>
          ))}
        </div>

        {/* Orb */}
        <div className="relative mx-auto my-6 grid h-44 w-44 place-items-center" aria-live="polite">
          <div
            ref={orbRef}
            data-state={state}
            className="live-orb relative h-32 w-32 [--lvl:0]"
            style={{ transform: "scale(calc(1 + var(--lvl) * 0.45))" }}
          >
            <div
              className={`absolute -inset-6 rounded-full bg-gradient-to-br ${orbTone} opacity-40 blur-2xl transition-colors duration-500`}
            />
            <div
              className={`absolute inset-0 rounded-full bg-gradient-to-br ${orbTone} transition-colors duration-500 ${
                state === "thinking"
                  ? "animate-spin [animation-duration:2.4s]"
                  : state === "speaking"
                    ? "animate-pulse"
                    : ""
              }`}
            />
            <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,.55),rgba(255,255,255,0)_60%)]" />
          </div>
          <span className="absolute -bottom-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/70">
            {recording ? c.recording : c.states[state]}
          </span>
        </div>

        {/* Live captions */}
        <div className="min-h-[96px] space-y-2 overflow-y-auto text-sm">
          {heard ? (
            <p dir="auto">
              <span className="me-1.5 text-[11px] font-semibold uppercase tracking-wide text-cyan-300/80">
                {c.you}
              </span>
              <span className="text-white/85">{heard}</span>
            </p>
          ) : (
            <p className="text-center text-xs text-white/45">{c.hint}</p>
          )}
          {reply && (
            <p dir="auto">
              <span className="me-1.5 text-[11px] font-semibold uppercase tracking-wide text-fuchsia-300/80">
                {c.cravio}
              </span>
              <span className="text-purple-100">{reply}</span>
            </p>
          )}
          {micProblem && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3 py-2"
            >
              <p className="min-w-0 flex-1 text-xs leading-relaxed text-amber-100">
                🎙️ {micProblem === "missing" ? c.micMissing : c.micDenied}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMicProblem(null);
                  setError(null);
                  // Runs the call again, which asks for the microphone again.
                  setMicAttempt((n) => n + 1);
                }}
                className="shrink-0 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_0_14px_rgba(168,85,247,.6)] transition hover:brightness-110"
              >
                {c.retry}
              </button>
            </div>
          )}
          {error && <p className="text-xs text-amber-300">{error}</p>}
          {fallback && !error && <p className="text-xs text-white/45">{c.unsupported}</p>}
        </div>

        {/* Build action countdown */}
        {pending && (
          <div className="mt-3 rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-fuchsia-200">
              <Wand2 size={13} /> {c.buildTitle}
            </div>
            <p dir="auto" className="mt-1 line-clamp-3 text-sm text-white/90">
              {pending.text}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex-1 text-xs text-white/60">{c.buildIn(pending.left)}</span>
              <button
                type="button"
                onClick={() => setPending(null)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80 hover:bg-white/10"
              >
                {c.cancel}
              </button>
              <button
                type="button"
                onClick={() => setPending((p) => (p ? { ...p, left: 0 } : p))}
                className="rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-1 text-xs font-semibold text-white"
              >
                {c.buildNow}
              </button>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="mt-4 flex items-center gap-3">
          <label
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2"
            title={c.bargeInTip}
          >
            <button
              type="button"
              role="switch"
              aria-checked={barge}
              onClick={toggleBarge}
              className={`relative h-5 w-9 shrink-0 rounded-full border transition ${barge ? "border-cyan-400/50 bg-cyan-400/30" : "border-white/15 bg-white/10"}`}
            >
              <span
                className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-all ${barge ? "start-[18px]" : "start-0.5"}`}
              />
            </button>
            <span className="truncate text-xs text-white/70">{c.bargeIn}</span>
          </label>
          {(state === "speaking" || state === "thinking") && (
            <button
              type="button"
              onClick={interrupt}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/85 hover:bg-white/10"
            >
              <Square size={12} /> {c.stop}
            </button>
          )}
          {fallback && (
            <button
              type="button"
              onClick={() => (recording ? recorderRef.current?.stop() : startRecording())}
              aria-label={recording ? c.sendRecording : c.tapToTalk}
              className={`grid h-11 w-11 place-items-center rounded-full text-white transition ${
                recording
                  ? "bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,.7)]"
                  : "bg-gradient-to-br from-purple-600 to-cyan-500"
              }`}
            >
              {recording ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
