import { describe, expect, test } from "bun:test";
import { activeStep, buildStepKind, stepCount } from "./build-steps";
import { creationLink } from "./creation-link";

describe("build steps", () => {
  test("kind follows the build", () => {
    expect(buildStepKind(null, false)).toBe("resume");
    expect(buildStepKind({ prompt: "x", autoFixErrors: "boom" }, false)).toBe("fix");
    expect(buildStepKind({ prompt: "a todo app", engine: "music" }, false)).toBe("music");
    expect(buildStepKind({ prompt: "a todo app", engine: "slides" }, false)).toBe("apps");
    expect(buildStepKind({ prompt: "make it faster", engine: "auto" }, true)).toBe("music");
    expect(buildStepKind({ prompt: "a todo app" }, false)).toBe("apps");
  });
  test("steps move with time and the last one waits for the real end", () => {
    expect(activeStep("apps", 0, 10_000)).toBe(0);
    expect(activeStep("apps", 2_000, 10_000)).toBe(1);
    expect(activeStep("apps", 5_000, 10_000)).toBe(2);
    expect(activeStep("apps", 9_000, 10_000)).toBe(3);
    expect(activeStep("apps", 600_000, 10_000)).toBe(stepCount("apps") - 1);
    expect(activeStep("fix", -5, 10_000)).toBe(0);
    expect(activeStep("resume", 1_000, 0)).toBe(0);
  });
});

describe("creation link", () => {
  const base = {
    id: "p1",
    name: "n",
    is_published: false,
    publish_slug: null,
    share_id: "a+b/c=",
    share_permission: "none",
  };
  test("published page first, then share link, then the private builder", () => {
    expect(
      creationLink({ ...base, is_published: true, publish_slug: "neon-run" }, "https://x.app"),
    ).toEqual({ url: "https://x.app/p/neon-run", isPublic: true });
    expect(creationLink({ ...base, share_permission: "view" }, "https://x.app")).toEqual({
      url: "https://x.app/s/a%2Bb%2Fc%3D",
      isPublic: true,
    });
    expect(creationLink(base, "https://x.app")).toEqual({
      url: "https://x.app/build/p1",
      isPublic: false,
    });
  });
});
