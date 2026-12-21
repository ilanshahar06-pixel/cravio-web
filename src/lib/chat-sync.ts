// Keeps the advisor's general chats the same on every device: merges what this device
// has with what the account has, and uploads changes.
import { MAX_ADVISORY_MESSAGE_CHARS, forStorage, sortConversations, type AdvisoryConversation } from "./advisory-chat";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const syncedAtKey = (userId: string) => `cravio_chats_synced:${userId}`;

export function lastChatSync(userId: string, storage?: StorageLike | null): number {
  const v = Number(storage?.getItem(syncedAtKey(userId)) ?? 0);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
export function markChatSync(userId: string, at: number, storage?: StorageLike | null) {
  try {
    storage?.setItem(syncedAtKey(userId), String(at));
  } catch {
    /* ignore */
  }
}

/**
 * Merges this device's chats with the account's. A chat only on this device is kept (and
 * uploaded) when it changed since the last sync; otherwise another device deleted it.
 * Where both have a chat, the newer one wins.
 */
export function mergeConversations(
  local: AdvisoryConversation[],
  remote: AdvisoryConversation[],
  lastSync: number,
): { list: AdvisoryConversation[]; upload: AdvisoryConversation[] } {
  const byId = new Map(remote.map((c) => [c.id, c]));
  const upload: AdvisoryConversation[] = [];
  for (const mine of local) {
    const theirs = byId.get(mine.id);
    if (theirs) {
      if (mine.updatedAt > theirs.updatedAt) {
        byId.set(mine.id, mine);
        upload.push(mine);
      }
    } else if (lastSync === 0 || mine.updatedAt > lastSync) {
      byId.set(mine.id, mine);
      upload.push(mine);
    }
  }
  const list = sortConversations([...byId.values()]);
  const kept = new Set(list.map((c) => c.id));
  return { list, upload: upload.filter((c) => kept.has(c.id)) };
}

/** What changed between what the account has (`known`: id → updatedAt) and `list`. */
export function chatChanges(known: Map<string, number>, list: AdvisoryConversation[]) {
  const upsert = list.filter((c) => known.get(c.id) !== c.updatedAt);
  const ids = new Set(list.map((c) => c.id));
  const remove = [...known.keys()].filter((id) => !ids.has(id));
  return { upsert, remove };
}

/** A chat as the server stores it: file contents never leave the device. */
export function forUpload(c: AdvisoryConversation) {
  return {
    id: c.id,
    title: c.title.slice(0, 200),
    updatedAt: Math.max(0, Math.round(c.updatedAt)),
    messages: c.messages.slice(-200).map((m) => {
      const s = forStorage(m);
      return {
        role: s.role,
        content: s.content.slice(0, MAX_ADVISORY_MESSAGE_CHARS * 2),
        ...(s.meta ? { meta: s.meta } : {}),
        ...(s.files?.length
          ? {
              files: s.files.slice(0, 10).map((f) => ({
                name: f.name.slice(0, 200),
                ...(f.kind ? { kind: String(f.kind).slice(0, 20) } : {}),
                ...(f.mediaType ? { mediaType: f.mediaType.slice(0, 100) } : {}),
              })),
            }
          : {}),
      };
    }),
  };
}
