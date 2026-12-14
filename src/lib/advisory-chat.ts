/** Pure helpers for the general Advisory chat (/advisory). Browser-safe, no DOM access. */

export type AdvisoryMsg = { role: "user" | "assistant"; content: string };

/** Advisory server function limits. */
export const MAX_ADVISORY_MESSAGES = 40;
export const MAX_ADVISORY_MESSAGE_CHARS = 8000;

/** Before conversations were saved separately, one chat lived under this key. */
const LEGACY_KEY = "cravio_advisory_chat";
/** Saved conversations are kept per signed-in user on this device. */
const chatsKey = (userId: string) => `cravio_advisory_chats:${userId}`;
export const MAX_SAVED_CONVERSATIONS = 50;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type AdvisoryConversation = {
  id: string;
  title: string;
  messages: AdvisoryMsg[];
  updatedAt: number;
};

function isMsg(value: unknown): value is AdvisoryMsg {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
}

function toConversation(value: unknown): AdvisoryConversation | null {
  if (!value || typeof value !== "object") return null;
  const c = value as Record<string, unknown>;
  if (typeof c.id !== "string" || !Array.isArray(c.messages)) return null;
  const messages = c.messages.filter(isMsg);
  if (messages.length === 0) return null;
  return {
    id: c.id,
    title: typeof c.title === "string" && c.title.trim() ? c.title : fallbackTitle(messages),
    messages,
    updatedAt: typeof c.updatedAt === "number" ? c.updatedAt : 0,
  };
}

export function newConversationId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** A name from the first question, used until the advisor suggests a better one. */
export function fallbackTitle(messages: AdvisoryMsg[]): string {
  const first =
    messages
      .find((m) => m.role === "user")
      ?.content.replace(/\s+/g, " ")
      .trim() ?? "";
  return first.length > 40 ? `${first.slice(0, 40).trimEnd()}…` : first;
}

/** Newest first, without empty conversations, capped. */
export function sortConversations(list: AdvisoryConversation[]): AdvisoryConversation[] {
  return list
    .filter((c) => c.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_SAVED_CONVERSATIONS);
}

export function loadConversations(userId: string, storage?: StorageLike): AdvisoryConversation[] {
  let list: AdvisoryConversation[] = [];
  try {
    const raw = storage?.getItem(chatsKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      list = parsed.map(toConversation).filter((c): c is AdvisoryConversation => c !== null);
    }
  } catch {
    list = [];
  }
  // Carry over the single chat saved by the first version of this page.
  try {
    const legacyRaw = storage?.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy: unknown = JSON.parse(legacyRaw);
      const messages = Array.isArray(legacy) ? legacy.filter(isMsg) : [];
      if (messages.length > 0) {
        list.push({
          id: newConversationId(),
          title: fallbackTitle(messages),
          messages,
          updatedAt: Date.now(),
        });
      }
      storage?.removeItem(LEGACY_KEY);
      saveConversations(userId, list, storage);
    }
  } catch {
    storage?.removeItem(LEGACY_KEY);
  }
  return sortConversations(list);
}

export function saveConversations(
  userId: string,
  list: AdvisoryConversation[],
  storage?: StorageLike,
) {
  try {
    const kept = sortConversations(list);
    if (kept.length === 0) storage?.removeItem(chatsKey(userId));
    else storage?.setItem(chatsKey(userId), JSON.stringify(kept));
  } catch {
    // Storage full or blocked: the conversations still work for this visit.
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

/**
 * Server-side clean-up of a chat sent by the browser: only "user" and "assistant"
 * roles, each message within the length limit, and the last message always the
 * person's (so a caller cannot put words in the advisor's mouth as the final turn).
 */
export function sanitizeAdvisoryMessages(
  messages: { role: string; content: unknown }[],
): AdvisoryMsg[] {
  const recent = messages.slice(-MAX_ADVISORY_MESSAGES);
  return recent.map((m, i) => ({
    role: i === recent.length - 1 ? "user" : m.role === "assistant" ? "assistant" : "user",
    content: String(m.content ?? "").slice(0, MAX_ADVISORY_MESSAGE_CHARS),
  }));
}
