import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";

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
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const SPEECH_LANG: Record<Lang, string> = {
  he: "he-IL",
  en: "en-US",
  ar: "ar-SA",
  ru: "ru-RU",
  es: "es-ES",
};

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
    const recognition = new Recognition();
    recognition.lang = SPEECH_LANG[lang];
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
      if (text.trim()) onTextRef.current(text.trim());
    };
    const done = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    recognition.onend = done;
    recognition.onerror = done;
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }, [lang]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return { supported, listening, toggle, stop };
}
