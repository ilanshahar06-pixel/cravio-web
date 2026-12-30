import { localized, type Lang } from "@/lib/langs";

/** What a creation card in "My creations" opens straight away, without the builder. */
export type QuickOpen = { kind: "published"; slug: string } | { kind: "local" } | null;

type CardInfo = { code: string | null; is_published: boolean; publish_slug: string | null };

const hasCode = (code: string | null | undefined) => typeof code === "string" && code.trim().length > 0;

/** A published creation opens its public page; one with ready code plays right here; anything else has no Play. */
export function quickOpenTarget(p: CardInfo): QuickOpen {
  if (!hasCode(p.code)) return null;
  const slug = p.publish_slug?.trim();
  if (p.is_published && slug && /^[A-Za-z0-9_-]{1,120}$/.test(slug)) return { kind: "published", slug };
  return { kind: "local" };
}

/** The picture a card shows: its cover, its thumbnail, the live creation, or the designed fallback. */
export type CardArt = "cover" | "thumb" | "live" | "fallback";

export function pickCardArt(a: {
  /** A cover that parsed and has not failed to load. */
  cover: boolean;
  /** A thumbnail URL that has not failed to load or been found black. */
  thumb: boolean;
  /** The thumbnail existed but failed to load, or was a black/empty picture. */
  thumbBroken: boolean;
  code: string | null;
}): CardArt {
  if (a.cover) return "cover";
  if (a.thumb) return "thumb";
  // A broken or black picture is not replaced by a live run that may be black too.
  if (a.thumbBroken) return "fallback";
  return hasCode(a.code) ? "live" : "fallback";
}

/** A steady hue per creation, so fallback cards differ a little but stay in Cravio's purple range. */
export function fallbackHue(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return 255 + (h % 50); // 255–304: violet to magenta
}

export type ProjectCardCopy = { play: string; open: string; close: string; edit: string };

export const PROJECT_CARD_COPY: Record<Lang, ProjectCardCopy> = localized({
  he: { play: "שחק", open: "פתח", close: "סגירה", edit: "עריכה" },
  en: { play: "Play", open: "Open", close: "Close", edit: "Edit" },
  ar: { play: "العب", open: "افتح", close: "إغلاق", edit: "تعديل" },
  ru: { play: "Играть", open: "Открыть", close: "Закрыть", edit: "Редактировать" },
  es: { play: "Jugar", open: "Abrir", close: "Cerrar", edit: "Editar" },
});

/** "Play" for a game, "Open" for anything else (a guess from the code; never shown on a card without code). */
export function looksLikeGame(code: string | null): boolean {
  if (!code) return false;
  return /requestAnimationFrame|<canvas|score|game ?over|ניקוד|level/i.test(code);
}

/** The name of the folder a creation is in, for the "Move to folder" row; the "no folder" text when none or gone. */
export function currentFolderLabel(folders: readonly { id: string; label: string }[], folderId: string | null, noFolder: string): string {
  return (folderId && folders.find((f) => f.id === folderId)?.label) || noFolder;
}
