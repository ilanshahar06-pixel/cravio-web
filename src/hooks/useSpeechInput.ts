import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { SPEECH_LANG, SPEECH_LOCALES } from "@/lib/langs";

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

/**
 * Voice input through the browser's Web Speech API (Chrome, Edge, Safari).
 * `onText` receives the final transcript of each recording.
 * In browsers without the API, `supported` is false and `toggle` does nothing.
 */
export function useSpeechInput(lang: Lang, onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const supported = getRecognition() !== null;

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const toggle = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const Recognition = getRecognition();
    if (!Recognition) return;
    // Some browsers don't know every locale (Cantonese, Nigerian Pidgin, Shahmukhi Punjabi):
    // on "language-not-supported" the next locale for the language is tried.
    const locales = SPEECH_LOCALES[lang] ?? [SPEECH_LANG[lang] ?? "en-US"];
    const begin = (attempt: number) => {
      const recognition = new Recognition();
      recognition.lang = locales[attempt] ?? "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
        if (text.trim()) onTextRef.current(text.trim());
      };
      let retrying = false;
      const done = () => {
        if (retrying) return;
        recognitionRef.current = null;
        setListening(false);
      };
      recognition.onend = done;
      recognition.onerror = (event) => {
        if (event?.error === "language-not-supported" && attempt + 1 < locales.length) {
          retrying = true;
          begin(attempt + 1);
          return;
        }
        done();
      };
      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        if (attempt + 1 < locales.length) {
          retrying = true;
          begin(attempt + 1);
        } else done();
      }
    };
    setListening(true);
    begin(0);
  }, [lang]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return { supported, listening, toggle, stop };
}
