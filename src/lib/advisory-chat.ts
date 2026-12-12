/** Pure helpers for the general Advisory chat (/advisory). */

export type AdvisoryMsg = { role: "user" | "assistant"; content: string };

/** The build server function accepts prompts up to 6000 characters. */
export const MAX_BUILD_PROMPT = 6000;
/** Advisory server function limits. */
export const MAX_ADVISORY_MESSAGES = 40;
export const MAX_ADVISORY_MESSAGE_CHARS = 8000;

const STORAGE_KEY = "cravio_advisory_chat";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isMsg(value: unknown): value is AdvisoryMsg {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
}

export function loadAdvisoryChat(storage?: StorageLike): AdvisoryMsg[] {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isMsg) : [];
  } catch {
    return [];
  }
}

export function saveAdvisoryChat(messages: AdvisoryMsg[], storage?: StorageLike) {
  try {
    if (messages.length === 0) storage?.removeItem(STORAGE_KEY);
    else storage?.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Storage full or blocked: the chat still works for this visit.
  }
}

/** The messages sent to the server: the most recent ones, each within the length limit. */
export function messagesForRequest(messages: AdvisoryMsg[]): AdvisoryMsg[] {
  let recent = messages.slice(-MAX_ADVISORY_MESSAGES);
  // Keep the conversation starting with a user turn.
  while (recent.length > 1 && recent[0]?.role !== "user") recent = recent.slice(1);
  return recent.map((m) => ({
    role: m.role,
    content: m.content.slice(0, MAX_ADVISORY_MESSAGE_CHARS),
  }));
}

/**
 * Turns the conversation into one build prompt: the person's first request,
 * plus the advisor's latest plan, trimmed to what the builder accepts.
 */
export function buildPromptFromChat(messages: AdvisoryMsg[]): string {
  const firstRequest = messages.find((m) => m.role === "user")?.content.trim() ?? "";
  const plan =
    [...messages]
      .reverse()
      .find((m) => m.role === "assistant")
      ?.content.trim() ?? "";
  const prompt = plan ? `${firstRequest}\n\n---\n${plan}` : firstRequest;
  return prompt.slice(0, MAX_BUILD_PROMPT).trim();
}

/** A short project name from the first request. */
export function projectNameFromChat(messages: AdvisoryMsg[]): string | undefined {
  const first = messages
    .find((m) => m.role === "user")
    ?.content.replace(/\s+/g, " ")
    .trim();
  return first ? first.slice(0, 80) : undefined;
}
