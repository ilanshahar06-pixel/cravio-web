/**
 * The steps shown in the Tasks checklist while a build runs.
 *
 * A build is one request to the server, which answers once at the end, so the
 * steps in between follow the expected build time. The last step stays in
 * progress until the server really answers; nothing is shown as done early.
 */
import { detectEngine, type EngineId } from "./engines";

export type StepKind = "apps" | "music" | "fix" | "resume";

/** When each step starts, as a share of the expected build time. */
const STARTS: Record<StepKind, number[]> = {
  apps: [0, 0.12, 0.35, 0.85],
  music: [0, 0.15, 0.45, 0.8],
  fix: [0, 0.25, 0.85],
  resume: [0, 0.9],
};

export function stepCount(kind: StepKind): number {
  return STARTS[kind].length;
}

/** Which kind of build this is, for its step names. */
export function buildStepKind(
  vars: { prompt?: string; autoFixErrors?: string; engine?: EngineId } | null,
  creationIsSong: boolean,
): StepKind {
  if (!vars) return "resume";
  if (vars.autoFixErrors) return "fix";
  if (vars.engine && vars.engine !== "auto") return vars.engine === "music" ? "music" : "apps";
  if (creationIsSong) return "music";
  return detectEngine(vars.prompt ?? "") === "music" ? "music" : "apps";
}

/**
 * The index of the step in progress. Steps before it are done. It never passes the
 * last step, which stays in progress until the build really ends.
 */
export function activeStep(kind: StepKind, elapsedMs: number, expectedMs: number): number {
  const starts = STARTS[kind];
  const share = expectedMs > 0 ? Math.max(0, elapsedMs) / expectedMs : 0;
  let index = 0;
  for (let i = 0; i < starts.length; i++) if (share >= starts[i]!) index = i;
  return index;
}
