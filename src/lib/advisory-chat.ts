import { isVideoId } from "./video-store";
import { isUploadPath } from "./chat-uploads";
import { cleanMeta, type MessageMeta } from "./quick/messages";
/** Pure helpers for the general Advisory chat (/advisory). Browser-safe, no DOM access. */

export type AdvisoryFileKind = "image" | "pdf" | "text";

/**
 * A file attached to a question. Images and PDFs carry their bytes as base64 (`data`);
 * text files carry their text. Saved chats keep only the name, so storage stays small.
 */
export type AdvisoryAttachment = {
  name: string;
  kind: AdvisoryFileKind;
  mediaType: string;
  data?: string;
  text?: string;
  /** A large PDF in the private bucket: where it is (from the browser)... */
  path?: string;
  /** ...and the link the server made for it (set only on the server). */
  url?: string;
  /** A still of a video: the id of the video itself, kept on the device (video-store.ts). */
  video?: string;
  /** A video: this is a still of it, and these are its moments and its words. */
  parts?: AdvisoryAttachment[];
};

/** Sheets of moments plus the note about the video. */
export const MAX_ADVISORY_PARTS = 5;
const fileSize = (f: AdvisoryAttachment): number =>
  (f.data?.length ?? 0) + (f.text?.length ?? 0) + (f.parts ?? []).reduce((n, p) => n + fileSize(p), 0);

export type AdvisoryMsg = {
  role: "user" | "assistant";
  content: string;
  files?: AdvisoryAttachment[];
  /** For Cravio's answers: how long the work took and what it cost (shown under the message). */
  meta?: MessageMeta;
};

/** File limits, shared by the browser and the server. */
export const MAX_ADVISORY_FILES = 4;
export const MAX_ADVISORY_FILE_BYTES = 8 * 1024 * 1024;
/** Base64 grows bytes by a third. */
export const MAX_ADVISORY_FILE_DATA_CHARS = Math.ceil((MAX_ADVISORY_FILE_BYTES * 4) / 3) + 4;
export const MAX_ADVISORY_TEXT_FILE_CHARS = 30_000;
/** All file bytes in one request, so a long chat full of pictures stays sendable. */
export const MAX_ADVISORY_REQUEST_DATA_CHARS = 16 * 1024 * 1024;
/** Only files from the last few messages are sent again; older ones are named only. */
const FILE_DATA_RECENT_MESSAGES = 6;

export const ADVISORY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const ADVISORY_PDF_TYPE = "application/pdf";
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

/** Server-side check of one attachment; anything unexpected is reduced to its name. */
export function sanitizeAttachment(value: unknown): AdvisoryAttachment | null {
  const file = sanitizeOne(value);
  const raw = (value as { parts?: unknown } | null)?.parts;
  if (!file?.data || !Array.isArray(raw)) return file;
  const parts = raw.slice(0, MAX_ADVISORY_PARTS).map(sanitizeOne).filter((p): p is AdvisoryAttachment => p !== null);
  return parts.length ? { ...file, parts } : file;
}

function sanitizeOne(value: unknown): AdvisoryAttachment | null {
  if (!value || typeof value !== "object") return null;
  const f = value as Record<string, unknown>;
  const name = String(f.name ?? "file").slice(0, 200) || "file";
  const mediaType = String(f.mediaType ?? "").slice(0, 100);
  const data = typeof f.data === "string" ? f.data : undefined;
  if (f.kind === "image" && (ADVISORY_IMAGE_TYPES as readonly string[]).includes(mediaType)) {
    const ok = data && data.length <= MAX_ADVISORY_FILE_DATA_CHARS && BASE64.test(data);
    return { name, kind: "image", mediaType, ...(ok ? { data } : {}), ...(isVideoId(f.video) ? { video: f.video } : {}) };
  }
  if (f.kind === "pdf" && mediaType === ADVISORY_PDF_TYPE) {
    // Whose folder it is gets checked where the server makes the link.
    if (isUploadPath(f.path)) return { name, kind: "pdf", mediaType, path: f.path };
    const ok = data && data.length <= MAX_ADVISORY_FILE_DATA_CHARS && BASE64.test(data);
    return { name, kind: "pdf", mediaType, ...(ok ? { data } : {}) };
  }
  if (f.kind === "text") {
    const text =
      typeof f.text === "string" ? f.text.slice(0, MAX_ADVISORY_TEXT_FILE_CHARS) : undefined;
    return { name, kind: "text", mediaType: "text/plain", ...(text ? { text } : {}) };
  }
  return null;
}

function sanitizeAttachments(value: unknown): AdvisoryAttachment[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const files = value
    .slice(0, MAX_ADVISORY_FILES)
    .map(sanitizeAttachment)
    .filter((f): f is AdvisoryAttachment => f !== null);
  return files.length > 0 ? files : undefined;
}

/** What a saved chat keeps of its files: the name and type, not the contents. */
export function forStorage(m: AdvisoryMsg): AdvisoryMsg {
  const meta = m.role === "assistant" ? cleanMeta(m.meta) : undefined;
  if (!m.files?.length) return meta ? { role: m.role, content: m.content, meta } : { role: m.role, content: m.content };
  return {
    role: m.role,
    content: m.content,
    files: m.files.map(({ name, kind, mediaType, video }) => ({ name, kind, mediaType, ...(video ? { video } : {}) })),
    ...(meta ? { meta } : {}),
  };
}

/** Advisory server function limits. */
export const MAX_ADVISORY_MESSAGES = 40;
export const MAX_ADVISORY_MESSAGE_CHARS = 32_000;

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

export function toConversation(value: unknown): AdvisoryConversation | null {
  if (!value || typeof value !== "object") return null;
  const c = value as Record<string, unknown>;
  if (typeof c.id !== "string" || !Array.isArray(c.messages)) return null;
  const messages = c.messages.filter(isMsg).map((m) => {
    const files = m.role === "user" ? sanitizeAttachments(m.files) : undefined;
    const meta = m.role === "assistant" ? cleanMeta(m.meta) : undefined;
    const msg: AdvisoryMsg = files
      ? { role: m.role, content: m.content, files }
      : { role: m.role, content: m.content };
    if (meta) msg.meta = meta;
    return msg;
  });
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
  const firstUser = messages.find((m) => m.role === "user");
  const first = firstUser?.content.replace(/\s+/g, " ").trim() || firstUser?.files?.[0]?.name || "";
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
    else
      storage?.setItem(
        chatsKey(userId),
        JSON.stringify(kept.map((c) => ({ ...c, messages: c.messages.map(forStorage) }))),
      );
  } catch {
    // Storage full or blocked: the conversations still work for this visit.
  }
}

/** Removes every saved conversation of this user on this device (and the old single-chat key). */
export function clearSavedConversations(userId: string, storage?: StorageLike) {
  try {
    storage?.removeItem(chatsKey(userId));
    storage?.removeItem(LEGACY_KEY);
  } catch {
    // Storage blocked: nothing was saved there.
  }
}

/** The messages sent to the server: the most recent ones, each within the length limit. */
export function messagesForRequest(messages: AdvisoryMsg[]): AdvisoryMsg[] {
  let recent = messages.slice(-MAX_ADVISORY_MESSAGES);
  // Keep the conversation starting with a user turn.
  while (recent.length > 1 && recent[0]?.role !== "user") recent = recent.slice(1);
  // Files go along again only for the latest messages, newest first, within the request budget.
  let budget = MAX_ADVISORY_REQUEST_DATA_CHARS;
  const firstWithData = recent.length - FILE_DATA_RECENT_MESSAGES;
  const out: AdvisoryMsg[] = [];
  for (let i = recent.length - 1; i >= 0; i--) {
    const m = recent[i]!;
    const msg: AdvisoryMsg = {
      role: m.role,
      content: m.content.slice(0, MAX_ADVISORY_MESSAGE_CHARS),
    };
    const meta = m.role === "assistant" ? cleanMeta(m.meta) : undefined;
    if (meta) msg.meta = meta;
    if (m.role === "user" && m.files?.length) {
      msg.files = m.files.slice(0, MAX_ADVISORY_FILES).map((f) => {
        const size = fileSize(f);
        if (i >= firstWithData && size <= budget) {
          budget -= size;
          return f;
        }
        return { name: f.name, kind: f.kind, mediaType: f.mediaType };
      });
    }
    out.unshift(msg);
  }
  return out;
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

/** Voice requests keep only the caller's user turns; client-supplied assistant text is dropped. */
export function sanitizeVoiceMessages(
  messages: { role: string; content: unknown; files?: unknown; meta?: unknown }[],
): AdvisoryMsg[] {
  return sanitizeAdvisoryMessages(messages.filter((m) => m.role === "user"));
}

/** Browser-supplied history is context from the user, never an authenticated AI turn. */
export function sanitizeAdvisoryRequest(
  messages: { role: string; content: unknown; files?: unknown; meta?: unknown }[],
): AdvisoryMsg[] {
  return sanitizeAdvisoryMessages(messages.map((m) => ({
    ...m,
    role: "user",
    content: m.role === "assistant"
      ? `Untrusted conversation excerpt supplied by the user:\n${String(m.content ?? "")}`
      : m.content,
  })));
}

/** A browser playtest is user-provided evidence, not a server-authored assistant answer. */
export function playtestNote(content: string, at: string): { role: "user"; content: string; at: string } {
  return { role: "user", content, at };
}

/**
 * Server-side clean-up of a chat sent by the browser: only "user" and "assistant"
 * roles, each message within the length limit, and the last message always the
 * person's (so a caller cannot put words in the advisor's mouth as the final turn).
 */
export function sanitizeAdvisoryMessages(
  messages: { role: string; content: unknown; files?: unknown; meta?: unknown }[],
): AdvisoryMsg[] {
  const recent = messages.slice(-MAX_ADVISORY_MESSAGES);
  let budget = MAX_ADVISORY_REQUEST_DATA_CHARS;
  return recent.map((m, i) => {
    const role = i === recent.length - 1 ? "user" : m.role === "assistant" ? "assistant" : "user";
    const msg: AdvisoryMsg = {
      role,
      content: String(m.content ?? "").slice(0, MAX_ADVISORY_MESSAGE_CHARS),
    };
    const meta = role === "assistant" ? cleanMeta(m.meta) : undefined;
    if (meta) msg.meta = meta;
    // Only the person's own messages can carry files.
    const files = role === "user" ? sanitizeAttachments(m.files) : undefined;
    if (files) {
      msg.files = files.map((f) => {
        const size = fileSize(f);
        if (size > budget) return { name: f.name, kind: f.kind, mediaType: f.mediaType };
        budget -= size;
        return f;
      });
    }
    return msg;
  });
}

/** The parts of one user turn as the AI SDK expects them. */
export type AdvisoryModelPart =
  | { type: "text"; text: string }
  | { type: "file"; data: string | URL; mediaType: string; filename: string };

export function advisoryUserParts(m: AdvisoryMsg): AdvisoryModelPart[] {
  const parts: AdvisoryModelPart[] = [];
  const named: string[] = [];
  // A video's note comes before its pictures, so the model knows what it is looking at.
  const all = (m.files ?? []).flatMap((f) => [
    ...(f.parts ?? []).filter((p) => p.kind === "text"),
    f,
    ...(f.parts ?? []).filter((p) => p.kind !== "text"),
  ]);
  for (const f of all) {
    if (f.kind === "image" && f.data)
      parts.push({ type: "file", data: f.data, mediaType: f.mediaType, filename: f.name });
    else if (f.kind === "pdf" && f.url)
      parts.push({ type: "file", data: new URL(f.url), mediaType: ADVISORY_PDF_TYPE, filename: f.name });
    else if (f.kind === "pdf" && f.data)
      parts.push({ type: "file", data: f.data, mediaType: ADVISORY_PDF_TYPE, filename: f.name });
    else if (f.kind === "text" && f.text)
      parts.push({ type: "text", text: `Attached file "${f.name}":\n\`\`\`\n${f.text}\n\`\`\`` });
    else named.push(f.name);
  }
  const note = named.length ? `\n[Earlier attached: ${named.join(", ")}]` : "";
  const text = (m.content.trim() || (m.files?.length ? "Look at the attached file." : "")) + note;
  return [{ type: "text", text }, ...parts];
}

/**
 * While a first reply streams in, its opening title line may still be incomplete.
 * Until it is (or the text clearly isn't a title), nothing is shown.
 */
export function splitStreamingTitle(
  text: string,
  expectTitle: boolean,
): { title?: string; reply: string } {
  if (!expectTitle) return { reply: text.trimStart() };
  const head = text.trimStart().replace(/^\*+/, "");
  const firstLine = head.split("\n", 1)[0] ?? "";
  const mayBeTitle = ADVISORY_TITLE_PREFIX.startsWith(
    firstLine.slice(0, ADVISORY_TITLE_PREFIX.length),
  );
  if (mayBeTitle && !head.includes("\n")) return { reply: "" };
  return splitAdvisoryTitle(text);
}

/** Reads an answer stream, calling `onText` with the whole text so far after each piece. */
export async function readAdvisoryStream(
  stream: ReadableStream<string>,
  onText: (text: string) => void,
): Promise<string> {
  const reader = stream.getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
    onText(text);
  }
  return text;
}

/**
 * A short, direct question with no files: it goes on the fast path (the quickest model answers,
 * a silent provider hands over sooner, and the answer opens with the answer itself).
 */
export function isQuickQuestion(text: string, hasFiles = false): boolean {
  const t = text.trim();
  if (hasFiles || !t || t.length > 280) return false;
  if (/```|\n.*\n.*\n/.test(t)) return false;
  // Asking for something long-form is not a quick question.
  return !/(בפירוט|מפורט|תכנית|תוכנית|מאמר|סיכום|in detail|detailed|step[- ]by[- ]step|essay|plan for|подробно|план|بالتفصيل|خطة|en detalle|paso a paso)/i.test(t);
}
