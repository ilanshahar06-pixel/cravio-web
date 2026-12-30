import { describe, expect, it } from "vitest";
import { PROGRESS_COPY, progressKind, progressView, stepLabel, type ProgressEvents } from "./build-progress";

const ev = (o: Partial<ProgressEvents> = {}): ProgressEvents => ({ sent: false, planned: false, written: false, check: "waiting", failed: false, ...o });
const states = (e: ProgressEvents) => progressView(e).steps.map((s) => `${s.id}:${s.state}`);

describe("build progress card", () => {
  it("a step with no real event is left out", () => {
    expect(progressView(ev()).steps.map((s) => s.id)).toEqual(["understood", "writing", "checking", "ready"]);
    expect(progressView(ev({ planned: true })).steps.map((s) => s.id)).toEqual(["understood", "planned", "writing", "checking", "ready"]);
    expect(progressView(ev({ check: "none" })).steps.map((s) => s.id)).toEqual(["understood", "writing", "ready"]);
  });

  it("follows the real events in order, never ahead of them", () => {
    expect(states(ev())).toEqual(["understood:active", "writing:waiting", "checking:waiting", "ready:waiting"]);
    expect(states(ev({ sent: true, planned: true }))).toEqual(["understood:done", "planned:done", "writing:active", "checking:waiting", "ready:waiting"]);
    expect(progressView(ev({ sent: true, planned: true }))).toMatchObject({ done: 2, total: 5, finished: false });
    expect(states(ev({ sent: true, written: true }))).toEqual(["understood:done", "writing:done", "checking:active", "ready:waiting"]);
    expect(states(ev({ sent: true, written: true, check: "running" }))).toEqual(["understood:done", "writing:done", "checking:active", "ready:waiting"]);
    const end = progressView(ev({ sent: true, written: true, check: "done" }));
    expect(end).toMatchObject({ done: 4, total: 4, finished: true, failedAt: null });
    expect(progressView(ev({ sent: true, written: true, check: "none" })).finished).toBe(true);
  });

  it("shows where a failed build stopped", () => {
    const v = progressView(ev({ sent: true, failed: true }));
    expect(v.failedAt).toBe("writing");
    expect(states(ev({ sent: true, failed: true }))).toEqual(["understood:done", "writing:failed", "checking:waiting", "ready:waiting"]);
    expect(progressView(ev({ failed: true })).failedAt).toBe("understood");
  });

  it("words the writing step for the creation's kind", () => {
    expect(progressKind({ studio: "apps", prompt: "a snake game" })).toBe("game");
    expect(progressKind({ studio: "apps", prompt: "משחק זיכרון" })).toBe("game");
    expect(progressKind({ studio: "apps", prompt: "a todo list" })).toBe("app");
    expect(progressKind({ studio: "apps", prompt: "add a button", codeIsGame: true })).toBe("game");
    expect(progressKind({ studio: "music" })).toBe("song");
    expect(progressKind({ studio: "apps", engine: "slides" })).toBe("slides");
    expect(progressKind({ studio: "apps", fix: true })).toBe("fix");
    expect(stepLabel(PROGRESS_COPY.he, "writing", "game")).toBe("כותב את המשחק");
    expect(stepLabel(PROGRESS_COPY.he, "understood", "game")).toBe("הבנתי את הרעיון");
  });

  it("has copy in the core languages with the count placeholders", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(PROGRESS_COPY[l].count).toContain("{done}");
      expect(PROGRESS_COPY[l].count).toContain("{total}");
      expect(PROGRESS_COPY[l].stoppedAt).toContain("{step}");
      for (const v of Object.values(PROGRESS_COPY[l].writing)) expect(v.trim()).not.toBe("");
    }
  });
});
