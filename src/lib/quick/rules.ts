// Project rules: custom instructions kept with a creation and added to every build and advice.

export const MAX_RULES = 2000;

export function cleanRules(text: unknown): string {
  return typeof text === "string" ? text.replace(/\r/g, "").trim().slice(0, MAX_RULES) : "";
}

/** The block added to the AI's instructions; empty when there are no rules. */
export function rulesBlock(rules: string | null | undefined): string {
  const r = cleanRules(rules);
  if (!r) return "";
  return `\n\nProject rules set by the creator for this creation. Follow them in everything you make or suggest, unless the current request explicitly says otherwise:\n"""\n${r}\n"""`;
}

/** Creator preferences have user authority, never system authority. */
export function projectRulesMessage(rules: string | null | undefined): { role: "user"; content: string } | null {
  const content = rulesBlock(rules);
  return content ? { role: "user", content } : null;
}

/** A missing custom_rules column (before the database update) reads as this. */
export function rulesColumnMissing(error: unknown): boolean {
  const msg =
    typeof error === "object" && error && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error ?? "");
  return /custom_rules/.test(msg);
}

const LOCAL_KEY = (projectId: string) => `cravio:rules:${projectId}`;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readLocalRules(store: Store | null, projectId: string): string {
  try {
    return cleanRules(store?.getItem(LOCAL_KEY(projectId)) ?? "");
  } catch {
    return "";
  }
}

export function writeLocalRules(store: Store | null, projectId: string, rules: string) {
  try {
    if (!rules) store?.removeItem(LOCAL_KEY(projectId));
    else store?.setItem(LOCAL_KEY(projectId), cleanRules(rules));
  } catch {
    // ignore
  }
}
