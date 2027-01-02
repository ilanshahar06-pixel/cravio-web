import { useCallback, useEffect, useRef, useState } from "react";
import { limitText } from "@/lib/ai-limits";
import { uploadErrorText, uploadProblemText } from "@/lib/chat-uploads";
import { Camera, CameraOff, FileText, Mic, MicOff, Paperclip, Square, SwitchCamera, Volume2, VolumeX, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import type { Lang } from "@/lib/i18n";
import { liveVoiceChat } from "@/lib/projects.functions";
import { readAloud, transcribeLive } from "@/lib/voice/voice.functions";
import { voiceCopy } from "@/lib/voice/copy";
import { hasVoiceSource, naturalClip, SILENCE, stopReading, type Clip } from "@/lib/voice/read-aloud";
import { VOICE_SPEEDS, providerVoice } from "@/lib/voice/voices";
import { readUiPrefs } from "@/lib/ui-prefs";
import {
  BARGE_KEY,
  bargeStep,
  BUILD_COUNTDOWN,
  buildAction,
  isPersona,
  levelOf,
  nextSentences,
  firstChunk,
  NATURAL_WAIT_MS,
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
import { MAX_ADVISORY_FILE_BYTES, MAX_ADVISORY_FILES, type AdvisoryAttachment } from "@/lib/advisory-chat";
import { ADVISORY_FILE_ACCEPT, AdvisoryFileError, attachmentSrc, readAdvisoryFile } from "@/lib/advisory-files";
import {
  FRAME_QUALITY,
  frameAttachment,
  frameSize,
  LIVE_EXTRA_COPY,
  liveTurnFiles,
  otherFacing,
  type Facing,
} from "@/lib/voice/camera";
import { isQuietEnd, needsRecorder, recorderMimeType, restartDelay, resumeAudio } from "@/lib/voice/mic";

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
 * read by the voice chosen in the settings (or the best browser voice), lets the person cut in at any time,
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
  const x = LIVE_EXTRA_COPY[lang];
  // Live camera (like a video call): a frame goes with each spoken question while it is on.
  const [cameraOn, setCameraOn] = useState(false);
  const [facing, setFacing] = useState<Facing>("environment");
  const [cameraLive, setCameraLive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const cameraOnRef = useRef(false);
  cameraOnRef.current = cameraOn && cameraLive;
  // Files and pictures attached for the next question.
  const [attached, setAttached] = useState<AdvisoryAttachment[]>([]);
  const attachedRef = useRef<AdvisoryAttachment[]>([]);
  attachedRef.current = attached;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  // Set once the natural voice fails: the browser voice then reads the rest of the call.
  const neuralOffRef = useRef(false);
  // The browser voice used in this call, chosen once.
  const browserVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const firstClipRef = useRef<Promise<Clip> | null>(null);
  // The last thing sent as a question, so a late "final" transcript is not asked twice.
  const askedRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<{ text: string; audio: Promise<Clip> }[]>([]);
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
      // "he-IL-HilaNeural" → "Hila": the same kind of voice as the chosen one, when there is one.
      const like = providerVoice("azure", readUiPrefs().voice, lang).split("-").pop()!.replace("Neural", "");
      const v = (browserVoiceRef.current ??= pickVoice(synth.getVoices(), lang, [like]));
      if (v) u.voice = v;
      u.rate = PERSONAS[personaRef.current].rate * VOICE_SPEEDS[readUiPrefs().voiceSpeed];
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.speak(u);
    });

  /** Plays one natural line; false when the browser refused to play it. */
  const playAudio = (clip: NonNullable<Clip>, gen: number) =>
    new Promise<boolean>((resolve) => {
      if (gen !== genRef.current) return resolve(true);
      const a = audioRef.current ?? (audioRef.current = new Audio());
      a.onended = a.onerror = a.onpause = null;
      a.src = `data:${clip.mime};base64,${clip.audio}`;
      a.playbackRate = PERSONAS[personaRef.current].rate * VOICE_SPEEDS[readUiPrefs().voiceSpeed];
      a.onended = () => resolve(true);
      a.onerror = () => resolve(false);
      a.onpause = () => resolve(true);
      a.play().catch(() => resolve(false));
    });

  /** Plays the speech queue in order; neural audio is fetched ahead while the last line plays. */
  const pump = useCallback(async () => {
    if (playingRef.current) return;
    playingRef.current = true;
    const gen = genRef.current;
    while (queueRef.current.length && gen === genRef.current) {
      const item = queueRef.current.shift()!;
      const clip = neuralOffRef.current
        ? null
        : await Promise.race([item.audio, new Promise<null>((r) => window.setTimeout(() => r(null), NATURAL_WAIT_MS))]);
      if (gen !== genRef.current) break;
      setState("speaking");
      if (clip && (await playAudio(clip, gen))) continue;
      if (gen !== genRef.current) break;
      neuralOffRef.current = true;
      await speakBrowser(item.text, gen);
    }
    if (gen === genRef.current) {
      playingRef.current = false;
      if (stateRef.current === "speaking" && !replyStreamingRef.current) setState("listening");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const replyStreamingRef = useRef(false);

  const enqueue = (sentence: string) => {
    const text = speakable(sentence).slice(0, 900);
    if (!text || mutedRef.current) return;
    const fetchClip = () => naturalClip(readAloud)(text, lang, readUiPrefs().voice).catch(() => null);
    let audio: Promise<Clip> = Promise.resolve(null);
    if (!neuralOffRef.current) {
      // Until someone has read a line, the next lines wait for it, to be read by the same voice.
      audio = hasVoiceSource() || !firstClipRef.current ? fetchClip() : firstClipRef.current.then(fetchClip);
      firstClipRef.current ??= audio;
    }
    queueRef.current.push({ text, audio });
    void pump();
  };

  /** A resized JPEG of what the camera shows right now, or null when there is no picture yet. */
  const captureFrame = (): AdvisoryAttachment | null => {
    const v = videoRef.current;
    if (!v || v.readyState < 2 || !v.videoWidth) return null;
    const { width, height } = frameSize(v.videoWidth, v.videoHeight);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.drawImage(v, 0, 0, width, height);
      return frameAttachment(canvas.toDataURL("image/jpeg", FRAME_QUALITY));
    } catch {
      return null;
    }
  };

  /** One spoken question: stream the reply, speak it sentence by sentence, then offer the build. */
  const ask = useCallback(
    async (text: string) => {
      const said = text.trim();
      if (!said) return;
      hush();
      askedRef.current = said;
      const gen = genRef.current;
      setHeard(said);
      setReply("");
      setError(null);
      turnsRef.current.push({ role: "user", content: said });
      setState("thinking");
      replyStreamingRef.current = true;
      // What the camera sees right now, plus any attached files, go with this question.
      const files = liveTurnFiles(cameraOnRef.current ? captureFrame() : null, attachedRef.current);
      if (attachedRef.current.length) setAttached([]);
      let full = "";
      try {
        const res = await liveVoiceChat({
          data: {
            projectId,
            persona: personaRef.current,
            lang,
            messages: recentTurns(turnsRef.current),
            ...(files ? { files } : {}),
          },
        });
        const reader = (res.stream as ReadableStream<string>).getReader();
        let offset = 0;
        let started = false;
        const say = (t: string) => {
          enqueue(t);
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
          // The browser's voice starts on the first few words; the natural one gets whole sentences.
          if (!started && neuralOffRef.current) {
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
      } catch (err) {
        if (gen === genRef.current) {
          setError(limitText(err instanceof Error ? err.message : "", lang) ?? uploadErrorText(err instanceof Error ? err.message : "", lang) ?? c.failed);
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
    resumeAudio(ctxRef.current);
    const type = recorderMimeType(MediaRecorder.isTypeSupported?.bind(MediaRecorder));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    } catch {
      setError(c.failed);
      return;
    }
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
    try {
      rec.start();
    } catch {
      recorderRef.current = null;
      setError(c.failed);
      return;
    }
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
      // iOS Safari starts audio suspended until a tap; resume now and on the next touch.
      resumeAudio(ctx);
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
      // Restarts after unexpected ends wait a little longer each time (reset once words arrive).
      let failures = 0;
      const toRecorder = () => {
        recRef.current = null;
        if (activeRef.current) setFallback(true);
      };
      const startRec = () => {
        if (!activeRef.current) return;
        let rec: Recognition;
        try {
          rec = new Rec();
        } catch {
          return toRecorder();
        }
        rec.lang = locales[localeIndex] ?? SPEECH_LANG[lang];
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (e) => {
          failures = 0;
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
          // Recognition blocked or offline (iOS Safari, in-app browsers): tap-to-talk recording
          // with server transcription takes over; the microphone itself still works.
          if (e.error === "not-allowed" || needsRecorder(e.error) || e.error === "language-not-supported") {
            toRecorder();
            return;
          }
          if (!isQuietEnd(e.error)) failures += 1;
        };
        // Recognition stops by itself after a while; keep the call going, backing off on errors.
        rec.onend = () => {
          if (activeRef.current && recRef.current === rec) window.setTimeout(startRec, restartDelay(failures));
        };
        recRef.current = rec;
        try {
          rec.start();
        } catch {
          // InvalidStateError: a previous session is still closing. Abort it and try again shortly.
          try {
            rec.abort();
          } catch {
            /* gone */
          }
          failures += 1;
          if (failures > 6) return toRecorder();
          window.setTimeout(() => {
            if (activeRef.current && recRef.current === rec) startRec();
          }, restartDelay(failures));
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

  // The live camera: opened while on, every track stopped when turned off, flipped or closed.
  useEffect(() => {
    if (!cameraOn) return;
    let alive = true;
    setCameraLive(false);
    (async () => {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        if (alive) {
          toast.error(x.cameraDenied);
          setCameraOn(false);
        }
        return;
      }
      if (!alive) return stream.getTracks().forEach((t) => t.stop());
      camStreamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        v.play().catch(() => {});
      }
      setCameraLive(true);
    })();
    return () => {
      alive = false;
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraLive(false);
    };
  }, [cameraOn, facing, x.cameraDenied]);

  const onPickFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!files.length) return;
    const room = MAX_ADVISORY_FILES - attachedRef.current.length;
    if (files.length > room) toast.error(x.tooMany);
    const read: AdvisoryAttachment[] = [];
    for (const f of files.slice(0, Math.max(0, room))) {
      try {
        read.push(await readAdvisoryFile(f));
      } catch (e) {
        if (e instanceof AdvisoryFileError && e.upload) toast.error(uploadProblemText(lang, e.upload, f.name, MAX_ADVISORY_FILE_BYTES / (1024 * 1024)));
        else toast.error(`${e instanceof AdvisoryFileError && e.reason === "too_big" ? x.fileTooBig : x.fileUnsupported}: ${f.name}`);
      }
    }
    if (read.length) setAttached((a) => [...a, ...read].slice(0, MAX_ADVISORY_FILES));
  };

  // Opening the call is a tap: silence played now lets phones play the voice later. It also stops
  // an answer being read aloud.
  useEffect(() => {
    stopReading();
    const a = (audioRef.current ??= new Audio());
    a.src = SILENCE;
    void a.play().catch(() => {});
  }, []);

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
        onPointerDown={() => resumeAudio(ctxRef.current)}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[#0c0817]/95 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-[0_30px_80px_-20px_rgba(124,58,237,.55)] backdrop-blur-2xl sm:rounded-3xl"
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

        {/* Live camera preview */}
        {cameraOn && (
          <div className="relative mx-auto mt-4 w-full overflow-hidden rounded-2xl border border-white/10 bg-black/60 shadow-[0_0_30px_-10px_rgba(34,211,238,.5)]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              aria-label={x.cameraHint}
              className={`block aspect-[4/3] max-h-[34dvh] w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`}
            />
            {!cameraLive && <div className="absolute inset-0 grid place-items-center"><Camera className="h-6 w-6 animate-pulse text-white/50" /></div>}
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
              <span className="min-w-0 truncate rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white/85 backdrop-blur">
                <span className="me-1 inline-block h-1.5 w-1.5 rounded-full bg-rose-500 align-middle" /> {x.cameraHint}
              </span>
              <button
                type="button"
                onClick={() => setFacing(otherFacing)}
                aria-label={x.flip}
                title={x.flip}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur transition hover:bg-black/70"
              >
                <SwitchCamera size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Orb */}
        <div className={`relative mx-auto grid place-items-center ${cameraOn ? "my-4 h-24 w-24 [&_.live-orb]:h-16 [&_.live-orb]:w-16" : "my-6 h-44 w-44"}`} aria-live="polite">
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
          {error && <p className="text-xs text-amber-700 dark:text-amber-300">{error}</p>}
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

        {/* Files attached for the next question */}
        {attached.length > 0 && (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1.5">
              {attached.map((f, i) => {
                const src = attachmentSrc(f);
                return (
                  <span key={`${f.name}-${i}`} className="flex max-w-[11rem] items-center gap-1.5 rounded-full border border-white/10 bg-white/10 py-0.5 pe-1 ps-1 text-xs text-white/90">
                    {src ? <img src={src} alt="" className="h-6 w-6 rounded-full object-cover" /> : <FileText size={14} className="ms-1 shrink-0 text-cyan-200" />}
                    <bdi className="min-w-0 truncate">{f.name}</bdi>
                    <button
                      type="button"
                      onClick={() => setAttached((a) => a.filter((_, j) => j !== i))}
                      aria-label={`${x.remove} ${f.name}`}
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/15 hover:text-white"
                    >
                      <X size={12} />
                    </button>
                  </span>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] text-white/45">{x.attachedHint}</p>
          </div>
        )}

        {/* Controls */}
        <div className="mt-4 flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ADVISORY_FILE_ACCEPT}
            className="hidden"
            onChange={(e) => void onPickFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label={x.attach}
            title={x.attach}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <Paperclip size={16} />
          </button>
          <button
            type="button"
            onClick={() => setCameraOn((on) => !on)}
            aria-pressed={cameraOn}
            aria-label={cameraOn ? x.cameraOff : x.camera}
            title={cameraOn ? x.cameraOff : x.camera}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition ${cameraOn ? "border-cyan-400/50 bg-cyan-400/20 text-cyan-100 shadow-[0_0_14px_-4px_rgba(34,211,238,.8)]" : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"}`}
          >
            {cameraOn ? <CameraOff size={16} /> : <Camera size={16} />}
          </button>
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
