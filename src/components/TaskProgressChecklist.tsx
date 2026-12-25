import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { formatElapsed } from "@/lib/elapsed";
import { useI18n, type Lang } from "@/lib/i18n";
import { activeStep, stepCount, type StepKind } from "@/lib/build-steps";
import { planActiveStep } from "@/lib/build-plan";
import { localized } from "@/lib/langs";

const COPY: Record<
  Lang,
  {
    title: string;
    now: string;
    done: string;
    steps: Record<StepKind, string[]>;
  }
> = localized({
  he: {
    title: "משימות",
    now: "עכשיו",
    done: "הושלם",
    steps: {
      apps: ["הבנת הבקשה", "תכנון המבנה והעיצוב", "כתיבת הקוד", "בדיקה ושמירה"],
      music: [
        "קריאת הסגנון והאווירה",
        "הלחנת אקורדים ומנגינה",
        "כתיבת המבנה והמילים",
        "בניית הנגן",
      ],
      fix: ["קריאת השגיאות", "תיקון הקוד", "בדיקה ושמירה"],
      resume: ["קרביו ממשיך לבנות בשרת", "בדיקה ושמירה"],
    },
  },
  en: {
    title: "Tasks",
    now: "Now",
    done: "Done",
    steps: {
      apps: [
        "Understand the request",
        "Plan the layout and design",
        "Write the code",
        "Check and save",
      ],
      music: [
        "Read the style and mood",
        "Compose chords and melody",
        "Write the structure and lyrics",
        "Build the player",
      ],
      fix: ["Read the errors", "Fix the code", "Check and save"],
      resume: ["Cravio keeps building on the server", "Check and save"],
    },
  },
  ar: {
    title: "المهام",
    now: "الآن",
    done: "اكتمل",
    steps: {
      apps: ["فهم الطلب", "تخطيط البنية والتصميم", "كتابة الكود", "الفحص والحفظ"],
      music: [
        "قراءة الأسلوب والأجواء",
        "تلحين الأكوردات واللحن",
        "كتابة البنية والكلمات",
        "بناء المشغّل",
      ],
      fix: ["قراءة الأخطاء", "إصلاح الكود", "الفحص والحفظ"],
      resume: ["كرافيو يواصل البناء على الخادم", "الفحص والحفظ"],
    },
  },
  ru: {
    title: "Задачи",
    now: "Сейчас",
    done: "Готово",
    steps: {
      apps: [
        "Понять запрос",
        "Спланировать структуру и дизайн",
        "Написать код",
        "Проверить и сохранить",
      ],
      music: [
        "Понять стиль и настроение",
        "Сочинить аккорды и мелодию",
        "Написать структуру и текст",
        "Собрать плеер",
      ],
      fix: ["Прочитать ошибки", "Исправить код", "Проверить и сохранить"],
      resume: ["Cravio продолжает сборку на сервере", "Проверить и сохранить"],
    },
  },
  es: {
    title: "Tareas",
    now: "Ahora",
    done: "Listo",
    steps: {
      apps: [
        "Entender la petición",
        "Planear la estructura y el diseño",
        "Escribir el código",
        "Revisar y guardar",
      ],
      music: [
        "Leer el estilo y el ambiente",
        "Componer acordes y melodía",
        "Escribir la estructura y la letra",
        "Construir el reproductor",
      ],
      fix: ["Leer los errores", "Arreglar el código", "Revisar y guardar"],
      resume: ["Cravio sigue creando en el servidor", "Revisar y guardar"],
    },
  },
});

/** How long the all-done state stays on screen after a build succeeds. */
const DONE_HOLD_MS = 1800;

/**
 * One compact line that follows a running build: the step happening now, a thin progress bar
 * and the time so far. It shows while `running` is true, says "done" for a moment when the
 * build succeeds, and hides when it fails (the error box takes over).
 */
export function TaskProgressChecklist({
  running,
  kind,
  startedAt,
  expectedSeconds,
  failed = false,
  steps,
  className = "",
}: {
  /** This build's own steps (from its prompt); the kind's generic steps otherwise. */
  steps?: string[];
  running: boolean;
  kind: StepKind;
  startedAt: number | null;
  expectedSeconds: number;
  failed?: boolean;
  className?: string;
}) {
  const { lang, dir } = useI18n();
  const c = COPY[lang] ?? COPY.en;
  const [now, setNow] = useState(() => Date.now());
  const [holdDone, setHoldDone] = useState(false);
  const wasRunning = useRef(running);
  // The kind of the build that just ended, so the done state keeps its step names.
  const shownKind = useRef(kind);
  const shownSteps = useRef(steps);
  if (running) {
    shownKind.current = kind;
    shownSteps.current = steps;
  }

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  // Before paint, so the finished checklist never blinks out for a frame.
  useLayoutEffect(() => {
    if (wasRunning.current && !running && !failed) {
      setHoldDone(true);
      const id = window.setTimeout(() => setHoldDone(false), DONE_HOLD_MS);
      wasRunning.current = running;
      return () => window.clearTimeout(id);
    }
    if (running) setHoldDone(false);
    wasRunning.current = running;
  }, [running, failed]);

  if (!running && !holdDone) return null;

  const k = shownKind.current;
  const own = shownSteps.current?.length ? shownSteps.current : null;
  const labels = own ?? c.steps[k];
  const count = own ? own.length : stepCount(k);
  const elapsed = now - (startedAt ?? now);
  const current = holdDone
    ? count
    : own
      ? planActiveStep(count, elapsed, expectedSeconds * 1000)
      : activeStep(k, elapsed, expectedSeconds * 1000);
  const doneCount = Math.min(current, count);
  const currentLabel = holdDone ? c.done : labels[current];

  const progress = holdDone ? 1 : Math.min(0.97, (doneCount + 0.5) / Math.max(1, count));

  return (
    <section
      dir={dir}
      aria-label={c.title}
      className={`overflow-hidden rounded-2xl border border-white/10 bg-[#0e0919]/80 text-white shadow-[0_12px_40px_-18px_rgba(124,58,237,0.6)] backdrop-blur-xl ${className}`}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-2">
        {holdDone ? (
          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-purple-500/20 text-purple-200 shadow-[0_0_10px_rgba(168,85,247,.75)] ring-1 ring-purple-300/50">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
        ) : (
          <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border-2 border-purple-400/25 border-t-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.55)] motion-safe:animate-spin" />
        )}
        <span className="min-w-0 flex-1 truncate text-sm">
          {!holdDone && <span className="font-semibold text-purple-200">{c.now}: </span>}
          <span className="text-white/85">{currentLabel}</span>
        </span>
        {startedAt && (
          <span className="shrink-0 text-[11px] tabular-nums text-white/40">{formatElapsed(elapsed, lang)}</span>
        )}
      </div>
      <div aria-hidden className="h-0.5 bg-white/[0.04]">
        <div
          className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-400 shadow-[0_0_8px_rgba(168,85,247,.8)] transition-[width] duration-700 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      {/* Screen readers hear each new step once. */}
      <span role="status" aria-live="polite" className="sr-only">
        {currentLabel}
      </span>
    </section>
  );
}
