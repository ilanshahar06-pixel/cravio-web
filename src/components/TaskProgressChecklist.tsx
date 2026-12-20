import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import { activeStep, stepCount, type StepKind } from "@/lib/build-steps";
import { planActiveStep } from "@/lib/build-plan";

const COPY: Record<
  Lang,
  {
    title: string;
    collapse: string;
    expand: string;
    done: string;
    steps: Record<StepKind, string[]>;
  }
> = {
  he: {
    title: "משימות",
    collapse: "כיווץ המשימות",
    expand: "הרחבת המשימות",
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
    collapse: "Collapse tasks",
    expand: "Expand tasks",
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
    collapse: "طي المهام",
    expand: "توسيع المهام",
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
    collapse: "Свернуть задачи",
    expand: "Развернуть задачи",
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
    collapse: "Contraer tareas",
    expand: "Expandir tareas",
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
};

/** How long the all-done state stays on screen after a build succeeds. */
const DONE_HOLD_MS = 1800;

function StepIcon({ state }: { state: "pending" | "active" | "done" }) {
  if (state === "done") {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-purple-500/20 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,.75)] ring-1 ring-purple-300/50">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="grid h-5 w-5 shrink-0 place-items-center">
        <span className="h-4 w-4 rounded-full border-2 border-purple-400/25 border-t-purple-400 text-purple-400 shadow-[0_0_12px_rgba(192,132,252,0.55)] motion-safe:animate-spin" />
      </span>
    );
  }
  return (
    <span className="grid h-5 w-5 shrink-0 place-items-center">
      <span className="h-4 w-4 rounded-full border border-dashed border-white/20" />
    </span>
  );
}

/**
 * A compact "Tasks" panel that follows a running build step by step.
 * It shows while `running` is true, then shows every step done for a moment
 * when the build succeeds, and hides when it fails (the error box takes over).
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
  const c = COPY[lang] ?? COPY.he;
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(true);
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

  return (
    <section
      dir={dir}
      aria-label={c.title}
      className={`rounded-2xl border border-white/10 bg-[#0e0919]/80 text-white shadow-[0_12px_40px_-18px_rgba(124,58,237,0.6)] backdrop-blur-xl ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? c.collapse : c.expand}
        className="flex w-full items-center gap-2 rounded-2xl px-3.5 py-2.5 text-start transition hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-white/60">
          {c.title}
        </span>
        <span
          dir="ltr"
          className="rounded-full bg-white/[0.06] px-1.5 py-px text-[10px] tabular-nums text-white/50"
        >
          {doneCount}/{count}
        </span>
        {!open && (
          <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-white/80">
            <StepIcon state={holdDone ? "done" : "active"} />
            <span className="truncate">{currentLabel}</span>
          </span>
        )}
        <ChevronDown
          className={`ms-auto h-4 w-4 shrink-0 text-white/40 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ol className="space-y-1.5 px-3.5 pb-3">
          {labels.map((label, i) => {
            const state = i < current ? "done" : i === current ? "active" : "pending";
            return (
              <li
                key={label}
                className="flex items-center gap-2.5"
                {...(state === "active" ? { "aria-current": "step" as const } : {})}
              >
                <StepIcon state={state} />
                <span
                  className={`text-sm transition-colors ${
                    state === "done"
                      ? "text-white/45"
                      : state === "active"
                        ? "font-medium text-white"
                        : "text-white/40"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {/* Screen readers hear each new step once. */}
      <span role="status" aria-live="polite" className="sr-only">
        {currentLabel}
      </span>
    </section>
  );
}
