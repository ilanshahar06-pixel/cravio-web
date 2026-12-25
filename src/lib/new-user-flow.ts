// The first-run path of a new person, as pure rules: where sign-in lands, whether the welcome
// tour shows, and which step comes next. Screens call these, so the path is tested in one place.

export const FLOW_STEPS = ["landing", "auth", "welcome", "projects", "create", "build", "publish"] as const;
export type FlowStep = (typeof FLOW_STEPS)[number];
export type FlowEvent = "start" | "signedIn" | "welcomeDone" | "newCreation" | "buildStarted" | "publishOpened" | "signedOut";

/** The welcome tour shows once per account; a device that saw it before tells the account. */
export function welcomeDecision(s: { accountOnboarded: boolean; legacyFlag: boolean; deviceFlag: boolean }): "skip" | "promote" | "show" {
  if (s.accountOnboarded || s.legacyFlag) return "skip";
  if (s.deviceFlag) return "promote";
  return "show";
}

/** Where a successful sign-in goes: a safe in-app path if one was asked for, else My Creations. */
export function afterSignInPath(redirect: string | null | undefined): string {
  if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//") || redirect.startsWith("/auth")) return "/projects";
  return redirect;
}

/** The next step for an event; anything that doesn't fit the current step leaves it unchanged. */
export function nextFlowStep(step: FlowStep, event: FlowEvent, ctx: { welcomeSeen: boolean } = { welcomeSeen: false }): FlowStep {
  if (event === "signedOut") return "landing";
  switch (step) {
    case "landing":
      return event === "start" ? "auth" : event === "signedIn" ? (ctx.welcomeSeen ? "projects" : "welcome") : step;
    case "auth":
      return event === "signedIn" ? (ctx.welcomeSeen ? "projects" : "welcome") : step;
    case "welcome":
      return event === "welcomeDone" ? "projects" : step;
    case "projects":
      return event === "newCreation" ? "create" : step;
    case "create":
      return event === "buildStarted" ? "build" : step;
    case "build":
      return event === "publishOpened" ? "publish" : step;
    default:
      return step;
  }
}
