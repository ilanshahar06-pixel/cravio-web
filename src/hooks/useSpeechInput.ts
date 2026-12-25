import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { SPEECH_LANG, SPEECH_LOCALES } from "@/lib/langs";
import { isQuietEnd, MIC_COPY, micIssue, needsRecorder, recorderMimeType } from "@/lib/voice/mic";

/* Minimal Web Speech API typings (not part of lib.dom.d.ts). */
interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<{ readonly 0: { readonly transcript: string } }>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/** Speech locales per language, re-exported for callers that need the main one. */
export { SPEECH_LANG };

function getRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function canRecord(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

/** What the mic is doing right now, so the person always sees it. */
export type MicState = "idle" | "listening" | "recording" | "transcribing";

/** Longest fallback recording (the server accepts about 45 seconds). */
const MAX_RECORDING_MS = 40_000;

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

/**
 * Voice input. Uses the browser's live speech recognition (Chrome, Edge, Safari); when that is
 * missing, blocked (iOS Safari, in-app browsers) or can't reach its service, it switches to
 * recording with MediaRecorder and transcribing on Cravio's server.
 * `onText` receives the final transcript of each recording. `error` holds a friendly message.
 */
export function useSpeechInput(lang: Lang, onText: (text: string) => void) {
  const [state, setState] = useState<MicState>("idle");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  // Once live recognition fails in a way that will repeat, recording is used from then on.
  const recorderModeRef = useRef(false);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const copy = MIC_COPY[lang];
  const [supported, setSupported] = useState(false);
  // Known after hydration only, so the server and first render agree.
  useEffect(() => setSupported(getRecognition() !== null || canRecord()), []);

  const record = useCallback(async () => {
    if (!canRecord()) {
      setError(copy.failed);
      setState("idle");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      setError(copy[micIssue((err as { name?: string } | null)?.name)]);
      setState("idle");
      return;
    }
    const type = recorderMimeType(MediaRecorder.isTypeSupported?.bind(MediaRecorder));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setError(copy.failed);
      setState("idle");
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recorderRef.current = null;
      const blob = new Blob(chunks, { type: rec.mimeType || type || "audio/webm" });
      if (blob.size < 800) {
        setError(copy["no-speech"]);
        setState("idle");
        return;
      }
      setState("transcribing");
      try {
        const { transcribeLive } = await import("@/lib/voice/voice.functions");
        const { text } = await transcribeLive({ data: { audio: await blobToBase64(blob), mediaType: blob.type, lang } });
        if (text.trim()) onTextRef.current(text.trim());
        else setError(copy["no-speech"]);
      } catch {
        setError(copy.failed);
      }
      setState("idle");
    };
    recorderRef.current = rec;
    try {
      rec.start();
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      recorderRef.current = null;
      setError(copy.failed);
      setState("idle");
      return;
    }
    window.setTimeout(() => rec.state === "recording" && rec.stop(), MAX_RECORDING_MS);
    setState("recording");
  }, [lang, copy]);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* already stopped */
    }
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const toggle = useCallback(() => {
    if (recognitionRef.current || recorderRef.current) {
      stop();
      return;
    }
    if (state === "transcribing") return;
    setError(null);
    const Recognition = getRecognition();
    if (!Recognition || recorderModeRef.current) {
      void record();
      return;
    }
    // Some browsers don't know every locale (Cantonese, Nigerian Pidgin, Shahmukhi Punjabi):
    // on "language-not-supported" the next locale for the language is tried.
    const locales = SPEECH_LOCALES[lang] ?? [SPEECH_LANG[lang] ?? "en-US"];
    const begin = (attempt: number) => {
      let recognition: SpeechRecognitionLike;
      try {
        recognition = new Recognition();
      } catch {
        recorderModeRef.current = true;
        void record();
        return;
      }
      recognition.lang = locales[attempt] ?? "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
        if (text.trim()) onTextRef.current(text.trim());
      };
      let handedOver = false;
      const done = () => {
        if (handedOver) return;
        recognitionRef.current = null;
        setState("idle");
      };
      recognition.onend = done;
      recognition.onerror = (event) => {
        const code = event?.error;
        if (code === "language-not-supported" && attempt + 1 < locales.length) {
          handedOver = true;
          begin(attempt + 1);
          return;
        }
        if (needsRecorder(code) || code === "language-not-supported") {
          // Recognition can't work here; the microphone can. Record and transcribe instead.
          handedOver = true;
          recognitionRef.current = null;
          recorderModeRef.current = true;
          void record();
          return;
        }
        if (!isQuietEnd(code)) setError(copy[micIssue(code)]);
        else if (code === "no-speech") setError(copy["no-speech"]);
        done();
      };
      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        // InvalidStateError (already started) or a locale the browser refuses.
        if (attempt + 1 < locales.length) {
          handedOver = true;
          begin(attempt + 1);
        } else {
          handedOver = true;
          recognitionRef.current = null;
          void record();
        }
      }
    };
    setState("listening");
    begin(0);
  }, [lang, state, stop, record, copy]);

  useEffect(
    () => () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        /* gone */
      }
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    },
    [],
  );

  return {
    supported,
    /** True while the mic is taking speech (live or recording). */
    listening: state === "listening" || state === "recording",
    state,
    error,
    clearError: () => setError(null),
    toggle,
    stop,
  };
}
