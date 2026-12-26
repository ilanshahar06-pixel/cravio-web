// Offline drafts: an unsent prompt is kept per page (Home, Advisory, each project's builder),
// size-capped, and cleared once it is sent. When a page opens with a saved draft, it is offered
// back (Restore / Discard) rather than pasted in silently.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { DRAFT_PREFIX, MAX_DRAFT, clearDraft, readDraft, saveDraft } from "@/lib/time-machine/offline";

export { MAX_DRAFT };
/** All drafts together stay under this many characters; the oldest go first. */
export const MAX_TOTAL_DRAFTS = 100_000;
export const MAX_DRAFT_COUNT = 20;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type ListStore = Store & Pick<Storage, "length" | "key">;

export type DraftPlace = "home" | "advisory" | "build";

/** One scope per page: "/", "/advisory", "/build/<projectId>". */
export function draftScope(place: DraftPlace, projectId?: string | null): string {
  if (place === "home") return "/";
  if (place === "advisory") return "/advisory";
  const id = (projectId ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  return id ? `/build/${id}` : "/build";
}

/** Whether the device says it is online (true where it cannot tell, e.g. on the server). */
export function isOnline(nav: { onLine?: boolean } | null | undefined = typeof navigator === "undefined" ? undefined : navigator): boolean {
  return nav?.onLine !== false;
}

/** Keeps the drafts small: no more than MAX_DRAFT_COUNT and MAX_TOTAL_DRAFTS characters, newest kept. */
export function pruneDrafts(store: ListStore | null | undefined): void {
  if (!store) return;
  try {
    const all: { key: string; at: number; size: number }[] = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (!key?.startsWith(DRAFT_PREFIX)) continue;
      const raw = store.getItem(key) ?? "";
      let at = 0;
      try {
        at = Number((JSON.parse(raw) as { at?: unknown }).at) || 0;
      } catch {
        /* broken: oldest */
      }
      all.push({ key, at, size: raw.length });
    }
    all.sort((a, b) => b.at - a.at);
    let total = 0;
    all.forEach((d, i) => {
      total += d.size;
      if (i >= MAX_DRAFT_COUNT || total > MAX_TOTAL_DRAFTS) store.removeItem(d.key);
    });
  } catch {
    /* ignore */
  }
}

/** Saves (or, when empty, removes) the draft for a page, then trims the drafts. */
export function keepDraft(store: ListStore | null | undefined, scope: string, text: string, now = Date.now()): void {
  saveDraft(store, scope, text, now);
  if (text.trim()) pruneDrafts(store);
}

/** The saved draft worth offering: non-empty and different from what is already in the box. */
export function draftToOffer(store: Store | null | undefined, scope: string, current: string, now = Date.now()): string | null {
  const d = readDraft(store, scope, now);
  return d.trim() && d.trim() !== current.trim() ? d : null;
}

/** After a successful send. */
export const dropDraft = (store: Store | null | undefined, scope: string) => clearDraft(store, scope);

export type DraftCopy = { saved: string; restore: string; discard: string; offline: string };
export const DRAFT_COPY: Record<Lang, DraftCopy> = localized({
  he: { saved: "יש לך פרומפט שלא נשלח", restore: "שחזור", discard: "מחיקה", offline: "אין חיבור כרגע. מה שתכתבו נשמר במכשיר." },
  en: { saved: "You have an unsent prompt", restore: "Restore", discard: "Discard", offline: "You're offline. What you type is saved on this device." },
  ar: { saved: "لديك طلب لم يُرسل", restore: "استعادة", discard: "تجاهل", offline: "أنت غير متصل. ما تكتبه محفوظ على هذا الجهاز." },
  ru: { saved: "У вас есть неотправленный запрос", restore: "Восстановить", discard: "Удалить", offline: "Нет сети. Всё, что вы пишете, сохраняется на устройстве." },
  es: { saved: "Tienes un prompt sin enviar", restore: "Restaurar", discard: "Descartar", offline: "Sin conexión. Lo que escribas se guarda en este dispositivo." },
});
