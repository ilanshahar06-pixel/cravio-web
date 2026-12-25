// Microphone reliability helpers shared by the prompt mic and Cravio Live: what a speech error
// means, when to switch to recording + server transcription, how long to wait before restarting,
// and friendly messages. Pure, browser- and Node-safe.

import { localized, type Lang } from "@/lib/langs";

export type MicIssue = "denied" | "no-speech" | "no-mic" | "network" | "blocked" | "failed";

/** What a Web Speech API error (or a getUserMedia error name) means for the person. */
export function micIssue(error: string | undefined | null): MicIssue {
  switch (error) {
    case "not-allowed":
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "no-speech":
    case "aborted":
      return "no-speech";
    case "audio-capture":
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "no-mic";
    case "network":
      return "network";
    case "service-not-allowed":
    case "language-not-supported":
      return "blocked";
    default:
      return "failed";
  }
}

/**
 * Whether to switch from live recognition to recording + server transcription. Speech
 * recognition that is missing, blocked by the browser (iOS Safari, in-app browsers) or can't
 * reach its service still leaves the microphone itself usable.
 */
export function needsRecorder(error: string | undefined | null): boolean {
  return error === "service-not-allowed" || error === "network" || error === "unsupported";
}

/** An error that just means "nothing was said": quietly listen again, no message. */
export function isQuietEnd(error: string | undefined | null): boolean {
  return error === "no-speech" || error === "aborted";
}

/** Wait before restarting recognition after it ended unexpectedly: 150ms doubling, max 4s. */
export function restartDelay(failures: number): number {
  return Math.min(4000, 150 * 2 ** Math.max(0, Math.min(failures, 5)));
}

/** Best recording format the browser supports, or undefined for its default. */
export function recorderMimeType(
  isSupported: ((type: string) => boolean) | undefined,
): string | undefined {
  if (!isSupported) return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => {
    try {
      return isSupported(t);
    } catch {
      return false;
    }
  });
}

export type MicCopy = Record<MicIssue, string> & {
  listening: string;
  recording: string;
  transcribing: string;
  tapToStop: string;
};

export const MIC_COPY = localized<MicCopy>({
  he: {
    denied: "אין גישה למיקרופון. אפשר אותה בהגדרות הדפדפן ונסה שוב.",
    "no-speech": "לא שמעתי כלום. נסה לדבר שוב.",
    "no-mic": "לא נמצא מיקרופון במכשיר.",
    network: "זיהוי הדיבור לא זמין כרגע. עוברים להקלטה.",
    blocked: "הדפדפן חוסם זיהוי דיבור. עוברים להקלטה.",
    failed: "המיקרופון לא הצליח. נסה שוב.",
    listening: "מקשיב…",
    recording: "מקליט… הקש לסיום",
    transcribing: "מתמלל…",
    tapToStop: "הקש לסיום",
  },
  en: {
    denied: "Microphone access is blocked. Allow it in your browser settings and try again.",
    "no-speech": "I didn't hear anything. Try speaking again.",
    "no-mic": "No microphone was found on this device.",
    network: "Speech recognition isn't available right now. Switching to recording.",
    blocked: "This browser blocks speech recognition. Switching to recording.",
    failed: "The microphone didn't work. Please try again.",
    listening: "Listening…",
    recording: "Recording… tap to finish",
    transcribing: "Transcribing…",
    tapToStop: "Tap to finish",
  },
  ar: {
    denied: "الوصول إلى الميكروفون محظور. اسمح به في إعدادات المتصفح وحاول مجددًا.",
    "no-speech": "لم أسمع شيئًا. حاول التحدث مرة أخرى.",
    "no-mic": "لم يتم العثور على ميكروفون في هذا الجهاز.",
    network: "التعرّف على الكلام غير متاح الآن. ننتقل إلى التسجيل.",
    blocked: "هذا المتصفح يحظر التعرّف على الكلام. ننتقل إلى التسجيل.",
    failed: "لم يعمل الميكروفون. حاول مرة أخرى.",
    listening: "أستمع…",
    recording: "جارٍ التسجيل… اضغط للإنهاء",
    transcribing: "جارٍ التفريغ…",
    tapToStop: "اضغط للإنهاء",
  },
  ru: {
    denied: "Доступ к микрофону запрещён. Разрешите его в настройках браузера и попробуйте снова.",
    "no-speech": "Я ничего не услышал. Попробуйте сказать ещё раз.",
    "no-mic": "На устройстве не найден микрофон.",
    network: "Распознавание речи сейчас недоступно. Переключаюсь на запись.",
    blocked: "Этот браузер блокирует распознавание речи. Переключаюсь на запись.",
    failed: "Микрофон не сработал. Попробуйте ещё раз.",
    listening: "Слушаю…",
    recording: "Запись… нажмите, чтобы закончить",
    transcribing: "Расшифровка…",
    tapToStop: "Нажмите, чтобы закончить",
  },
  es: {
    denied: "El acceso al micrófono está bloqueado. Permítelo en los ajustes del navegador y vuelve a intentarlo.",
    "no-speech": "No escuché nada. Intenta hablar de nuevo.",
    "no-mic": "No se encontró ningún micrófono en este dispositivo.",
    network: "El reconocimiento de voz no está disponible ahora. Cambiando a grabación.",
    blocked: "Este navegador bloquea el reconocimiento de voz. Cambiando a grabación.",
    failed: "El micrófono no funcionó. Inténtalo de nuevo.",
    listening: "Escuchando…",
    recording: "Grabando… toca para terminar",
    transcribing: "Transcribiendo…",
    tapToStop: "Toca para terminar",
  },
});

/** Resumes a suspended AudioContext (iOS Safari starts it suspended until a tap). Never throws. */
export function resumeAudio(ctx: { state: string; resume(): Promise<void> } | null | undefined): void {
  if (!ctx || ctx.state !== "suspended") return;
  try {
    void ctx.resume().catch(() => {});
  } catch {
    /* closed */
  }
}
