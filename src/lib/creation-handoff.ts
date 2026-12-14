import type { Attachment } from "@/components/PromptBar";
import { isEngineId, type EngineId } from "@/lib/engines";

export type CreationDraft = {
  prompt: string;
  attachments: Attachment[];
  tier: "fast" | "smart" | "pro";
  /** The engine picked above the prompt ("auto" when none). */
  engine?: EngineId;
};

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const pending = new Map<string, CreationDraft>();
const keyFor = (projectId: string) => `cravio-home-start:${projectId}`;

/** Keeps large attachments in memory for client navigation, with session storage as a refresh fallback. */
export function saveCreationHandoff(
  projectId: string,
  draft: CreationDraft,
  storage?: StorageLike,
) {
  pending.set(projectId, draft);
  try {
    storage?.setItem(keyFor(projectId), JSON.stringify(draft));
  } catch {
    // The in-memory handoff still works when attachments exceed the storage quota.
  }
}

export function takeCreationHandoff(
  projectId: string,
  storage?: StorageLike,
): CreationDraft | null {
  const memory = pending.get(projectId);
  if (memory) {
    pending.delete(projectId);
    try {
      storage?.removeItem(keyFor(projectId));
    } catch {
      /* optional fallback */
    }
    return memory;
  }
  try {
    const raw = storage?.getItem(keyFor(projectId));
    if (!raw) return null;
    storage?.removeItem(keyFor(projectId));
    const value = JSON.parse(raw) as Partial<CreationDraft>;
    if (typeof value.prompt !== "string" || !Array.isArray(value.attachments)) return null;
    if (value.tier !== "fast" && value.tier !== "smart" && value.tier !== "pro") return null;
    return {
      prompt: value.prompt,
      attachments: value.attachments as Attachment[],
      tier: value.tier,
      ...(isEngineId(value.engine) ? { engine: value.engine } : {}),
    };
  } catch {
    return null;
  }
}

export function browserCreationStorage(): StorageLike | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}
