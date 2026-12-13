/** Pure helpers for the general Advisory chat (/advisory). */

export type AdvisoryMsg = { role: "user" | "assistant"; content: string };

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

/** The line the model starts its first reply with, so the conversation gets a name. */
export const ADVISORY_TITLE_PREFIX = "CRAVIO_TITLE:";

/** Separates the optional title line from the reply text. */
export function splitAdvisoryTitle(text: string): { title?: string; reply: string } {
  const match = text.match(/^\s*\**CRAVIO_TITLE:\**\s*([^\n]{1,120})\n?/);
  if (!match) return { reply: text.trim() };
  const title = match[1]
    ?.replace(/[*_#`"]+/g, "")
    .trim()
    .slice(0, 60);
  return { title: title || undefined, reply: text.slice(match[0].length).trim() };
}
