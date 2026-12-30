// The builder chat's progress card: which steps a build shows and which are done, driven only by
// real events from the build (never a timer). A step with no real event behind it is left out.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type ProgressStepId = "understood" | "planned" | "writing" | "checking" | "ready";
export type ProgressState = "done" | "active" | "waiting" | "failed";
/** What the creation is, for the wording of the "writing" step. */
export type ProgressKind = "game" | "app" | "song" | "video" | "slides" | "3d" | "podcast" | "fix";

/** The real events of one build, as the page sees them. */
export type ProgressEvents = {
  /** The request was prepared and sent to the server (or the server reports the build running). */
  sent: boolean;
  /** The build started from a plan the person approved ("Plan first"). False: no plan step. */
  planned: boolean;
  /** The server answered with the new code saved. */
  written: boolean;
  /**
   * The automatic playtest after the build: "none" when this kind of creation has none (the step
   * is left out), "waiting" before it starts, "running", or "done".
   */
  check: "none" | "waiting" | "running" | "done";
  /** The build stopped with an error. */
  failed: boolean;
};

export type ProgressStep = { id: ProgressStepId; state: ProgressState };
export type ProgressView = {
  steps: ProgressStep[];
  /** Steps finished, for "2 of 5". */
  done: number;
  total: number;
  /** Every step is done. */
  finished: boolean;
  /** The step the build stopped at, when it failed. */
  failedAt: ProgressStepId | null;
};

/** The steps and their states for a build's events. */
export function progressView(ev: ProgressEvents): ProgressView {
  const ids: ProgressStepId[] = ["understood", ...(ev.planned ? (["planned"] as const) : []), "writing", ...(ev.check !== "none" ? (["checking"] as const) : []), "ready"];
  const isDone = (id: ProgressStepId): boolean => {
    switch (id) {
      case "understood":
        return ev.sent || ev.written;
      case "planned":
        return ev.planned;
      case "writing":
        return ev.written;
      case "checking":
        return ev.check === "done";
      case "ready":
        return ev.written && (ev.check === "none" || ev.check === "done");
    }
  };
  // The first step not done is the one in progress (or the one that failed).
  const firstOpen = ids.findIndex((id) => !isDone(id));
  const steps: ProgressStep[] = ids.map((id, i) => ({
    id,
    state: isDone(id) ? "done" : i === firstOpen ? (ev.failed ? "failed" : "active") : "waiting",
  }));
  // "Ready" is the end itself: it turns active only when there is nothing left before it.
  const done = steps.filter((s) => s.state === "done").length;
  return {
    steps,
    done,
    total: steps.length,
    finished: firstOpen === -1,
    failedAt: ev.failed && firstOpen !== -1 ? ids[firstOpen]! : null,
  };
}

const GAME_WORDS = /\b(game|games|play|player|shooter|platformer|arcade|puzzle|racing)\b|משחק|שחקן|لعبة|ألعاب|игр|juego/i;

/** The creation's kind, from its studio, engine and prompt (or its current code's own guess). */
export function progressKind(o: { studio: string; engine?: string | null; prompt?: string; fix?: boolean; codeIsGame?: boolean }): ProgressKind {
  if (o.fix) return "fix";
  const s = o.engine && o.engine !== "auto" && o.engine !== "apps" ? o.engine : o.studio;
  if (s === "music") return "song";
  if (s === "video" || s === "slides" || s === "3d" || s === "podcast") return s;
  return GAME_WORDS.test(o.prompt ?? "") || o.codeIsGame ? "game" : "app";
}

export type ProgressCopy = {
  title: string;
  /** "{done} of {total}". */
  count: string;
  finished: string;
  failed: string;
  stoppedAt: string;
  retry: string;
  show: string;
  hide: string;
  steps: Record<Exclude<ProgressStepId, "writing">, string>;
  writing: Record<ProgressKind, string>;
};

export const PROGRESS_COPY: Record<Lang, ProgressCopy> = localized({
  he: {
    title: "מה קורה עכשיו",
    count: "{done} מתוך {total}",
    finished: "מוכן! כל השלבים הושלמו",
    failed: "הבנייה נעצרה",
    stoppedAt: "נעצר בשלב: {step}",
    retry: "נסה שוב",
    show: "הצג שלבים",
    hide: "הסתר שלבים",
    steps: { understood: "הבנתי את הרעיון", planned: "תכננתי", checking: "בודק שהכול עובד", ready: "מוכן" },
    writing: { game: "כותב את המשחק", app: "כותב את האפליקציה", song: "מלחין את השיר", video: "יוצר את הסרטון", slides: "בונה את המצגת", "3d": "מעצב את הדגם", podcast: "מקליט את הפודקאסט", fix: "מתקן את השגיאה" },
  },
  en: {
    title: "What's happening",
    count: "{done} of {total}",
    finished: "Ready! All steps done",
    failed: "The build stopped",
    stoppedAt: "Stopped at: {step}",
    retry: "Try again",
    show: "Show steps",
    hide: "Hide steps",
    steps: { understood: "Understood the idea", planned: "Planned it", checking: "Checking everything works", ready: "Ready" },
    writing: { game: "Writing the game", app: "Writing the app", song: "Composing the song", video: "Making the video", slides: "Building the slides", "3d": "Designing the model", podcast: "Recording the podcast", fix: "Fixing the error" },
  },
  ar: {
    title: "ما يحدث الآن",
    count: "{done} من {total}",
    finished: "جاهز! اكتملت كل الخطوات",
    failed: "توقف البناء",
    stoppedAt: "توقف عند: {step}",
    retry: "حاول مجددًا",
    show: "عرض الخطوات",
    hide: "إخفاء الخطوات",
    steps: { understood: "فهمت الفكرة", planned: "خططت", checking: "أتحقق من أن كل شيء يعمل", ready: "جاهز" },
    writing: { game: "أكتب اللعبة", app: "أكتب التطبيق", song: "ألحّن الأغنية", video: "أصنع الفيديو", slides: "أبني العرض التقديمي", "3d": "أصمم المجسّم", podcast: "أسجّل البودكاست", fix: "أصلح الخطأ" },
  },
  ru: {
    title: "Что происходит",
    count: "{done} из {total}",
    finished: "Готово! Все шаги выполнены",
    failed: "Сборка остановилась",
    stoppedAt: "Остановилось на шаге: {step}",
    retry: "Повторить",
    show: "Показать шаги",
    hide: "Скрыть шаги",
    steps: { understood: "Понял идею", planned: "Составил план", checking: "Проверяю, что всё работает", ready: "Готово" },
    writing: { game: "Пишу игру", app: "Пишу приложение", song: "Сочиняю песню", video: "Делаю видео", slides: "Собираю презентацию", "3d": "Создаю модель", podcast: "Записываю подкаст", fix: "Исправляю ошибку" },
  },
  es: {
    title: "Qué está pasando",
    count: "{done} de {total}",
    finished: "¡Listo! Todos los pasos completados",
    failed: "La creación se detuvo",
    stoppedAt: "Se detuvo en: {step}",
    retry: "Reintentar",
    show: "Ver pasos",
    hide: "Ocultar pasos",
    steps: { understood: "Entendí la idea", planned: "Lo planifiqué", checking: "Comprobando que todo funciona", ready: "Listo" },
    writing: { game: "Escribiendo el juego", app: "Escribiendo la app", song: "Componiendo la canción", video: "Creando el vídeo", slides: "Armando la presentación", "3d": "Diseñando el modelo", podcast: "Grabando el pódcast", fix: "Corrigiendo el error" },
  },
});

/** A step's label for this creation's kind. */
export const stepLabel = (c: ProgressCopy, id: ProgressStepId, kind: ProgressKind): string => (id === "writing" ? c.writing[kind] : c.steps[id]);
