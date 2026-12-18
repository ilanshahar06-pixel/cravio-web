// "Plan first" mode: before any credits are spent, Cravio proposes a short roadmap and asks a few
// one-tap questions. The approved plan and answers then go with the prompt to the real build.
import type { Lang } from "../i18n";

export type PlanQuestion = { q: string; options: string[] };
export type BuildPlan = { steps: string[]; questions: PlanQuestion[] };

export const MIN_PLAN_INPUT = 4;
export const MAX_PLAN_INPUT = 2000;

const LANG_NAME: Record<Lang, string> = {
  he: "Hebrew",
  en: "English",
  ar: "Arabic",
  ru: "Russian",
  es: "Spanish",
};

export function planSystem(lang: Lang): string {
  return `You are Cravio's product planner. The user describes an app, game or page they want built.
Reply with ONLY a JSON object, no markdown, in this exact shape:
{"steps":["...","...","..."],"questions":[{"q":"...","options":["...","...","..."]}]}
Rules:
- "steps": exactly 3 short roadmap steps (max 90 characters each), in build order, concrete to this idea.
- "questions": 2 or 3 clarification questions that would most change the result (style, audience, key feature). Each has 2 to 4 short options (max 30 characters each).
- Write everything in ${LANG_NAME[lang] ?? "English"}.
- Never mention AI companies or models.`;
}

const clip = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Reads the planner's answer, tolerating fences and stray text. Null when there is no usable plan. */
export function parsePlan(text: string): BuildPlan | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  const o = raw as { steps?: unknown; questions?: unknown };
  const steps = (Array.isArray(o.steps) ? o.steps : [])
    .map((s) => clip(s, 120))
    .filter(Boolean)
    .slice(0, 3);
  if (steps.length < 2) return null;
  const questions = (Array.isArray(o.questions) ? o.questions : [])
    .map((x) => {
      const q = x as { q?: unknown; question?: unknown; options?: unknown };
      const options = (Array.isArray(q.options) ? q.options : [])
        .map((s) => clip(s, 40))
        .filter(Boolean);
      return { q: clip(q.q ?? q.question, 140), options: [...new Set(options)].slice(0, 4) };
    })
    .filter((q) => q.q && q.options.length >= 2)
    .slice(0, 3);
  return { steps, questions };
}

/** The prompt sent to the build once the plan is approved. */
export function composePlannedPrompt(
  prompt: string,
  plan: BuildPlan,
  answers: Record<number, string>,
  labels: { planLabel: string; answersLabel: string },
): string {
  const lines = [
    prompt.trim(),
    "",
    labels.planLabel,
    ...plan.steps.map((s, i) => `${i + 1}. ${s}`),
  ];
  const picked = plan.questions
    .map((q, i) => (answers[i] ? `- ${q.q} → ${answers[i]}` : ""))
    .filter(Boolean);
  if (picked.length) lines.push("", labels.answersLabel, ...picked);
  return lines.join("\n");
}
