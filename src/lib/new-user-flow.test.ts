import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { afterSignInPath, FLOW_STEPS, nextFlowStep, welcomeDecision, type FlowEvent, type FlowStep } from "./new-user-flow";

describe("new-user flow", () => {
  test("the happy path: landing → auth → welcome → projects → create → build → publish", () => {
    const events: FlowEvent[] = ["start", "signedIn", "welcomeDone", "newCreation", "buildStarted", "publishOpened"];
    let step: FlowStep = "landing";
    const seen = [step];
    for (const e of events) seen.push((step = nextFlowStep(step, e)));
    expect(seen).toEqual([...FLOW_STEPS]);
  });

  test("returning people skip the welcome tour", () => {
    expect(nextFlowStep("auth", "signedIn", { welcomeSeen: true })).toBe("projects");
    expect(nextFlowStep("landing", "signedIn", { welcomeSeen: true })).toBe("projects");
  });

  test("events out of order change nothing; signing out always returns to the start", () => {
    expect(nextFlowStep("welcome", "buildStarted")).toBe("welcome");
    expect(nextFlowStep("projects", "publishOpened")).toBe("projects");
    for (const s of FLOW_STEPS) expect(nextFlowStep(s, "signedOut")).toBe("landing");
  });

  test("welcome tour once per account", () => {
    expect(welcomeDecision({ accountOnboarded: false, legacyFlag: false, deviceFlag: false })).toBe("show");
    expect(welcomeDecision({ accountOnboarded: true, legacyFlag: false, deviceFlag: false })).toBe("skip");
    expect(welcomeDecision({ accountOnboarded: false, legacyFlag: true, deviceFlag: false })).toBe("skip");
    expect(welcomeDecision({ accountOnboarded: false, legacyFlag: false, deviceFlag: true })).toBe("promote");
  });

  test("sign-in only redirects inside the app", () => {
    expect(afterSignInPath(null)).toBe("/projects");
    expect(afterSignInPath("/build/abc")).toBe("/build/abc");
    expect(afterSignInPath("https://evil.example")).toBe("/projects");
    expect(afterSignInPath("//evil.example")).toBe("/projects");
    expect(afterSignInPath("/auth")).toBe("/projects");
  });
});

describe("branding audit", () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  test("no Lovable name in user-facing copy", () => {
    for (const f of ["components/settings/settings-copy.ts", "lib/auth/copy.ts", "routes/auth.tsx", "lib/arcade-catalog.ts"]) expect(read(f)).not.toMatch(/Lovable/); // the name in text people read (code imports are lowercase)
  });
  test("sign-in icons are crisp vectors that work in both themes", () => {
    const icons = read("components/auth/ProviderIcons.tsx");
    expect(icons).toContain('viewBox="0 0 24 24"');
    expect(icons).toContain('fill="currentColor"'); // GitHub follows the theme's text color
    for (const c of ["#4285F4", "#34A853", "#FBBC05", "#EA4335"]) expect(icons).toContain(c);
    expect(read("routes/auth.tsx")).toContain("<GoogleIcon />");
    expect(read("routes/auth.tsx")).toContain("<GitHubIcon />");
  });
});
