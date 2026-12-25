// Hearts in the Arcade: one key per thing that can be liked, a local copy of the viewer's own
// hearts (signed out, or before the server answers), and instant count changes. Pure and tested.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** "p:<project id>" for a published creation, "g:<catalog id>" for an Arcade catalog game. */
export type LikeKey = `p:${string}` | `g:${string}`;
export const projectKey = (id: string): LikeKey => `p:${id}`;
export const gameKey = (id: string): LikeKey => `g:${id}`;
const KEY_RE = /^(p:[0-9a-f-]{36}|g:[a-z0-9-]{1,60})$/;
export const isLikeKey = (v: unknown): v is LikeKey => typeof v === "string" && KEY_RE.test(v);

export const LOCAL_LIKES = "cravio_likes";
export const MAX_LOCAL_LIKES = 500;

type Store = Pick<Storage, "getItem" | "setItem">;

export function readLocalLikes(store: Store | null | undefined): Set<LikeKey> {
  try {
    const raw = JSON.parse(store?.getItem(LOCAL_LIKES) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter(isLikeKey) : []);
  } catch {
    return new Set();
  }
}

export function writeLocalLikes(store: Store | null | undefined, likes: Iterable<LikeKey>): void {
  try {
    store?.setItem(LOCAL_LIKES, JSON.stringify([...likes].filter(isLikeKey).slice(-MAX_LOCAL_LIKES)));
  } catch {
    /* private mode or full */
  }
}

export type LikeState = { mine: Set<LikeKey>; counts: Record<string, number> };

/** Turns a heart on or off and moves its count by one at once (never below zero). */
export function toggleLike(state: LikeState, key: LikeKey): LikeState {
  const mine = new Set(state.mine);
  const on = !mine.has(key);
  if (on) mine.add(key);
  else mine.delete(key);
  const now = state.counts[key];
  const counts = now === undefined && !on ? state.counts : { ...state.counts, [key]: Math.max(0, (now ?? 0) + (on ? 1 : -1)) };
  return { mine, counts };
}

/** Server hearts plus the ones saved on this device before signing in. */
export function mergeLikes(server: Iterable<LikeKey>, local: Iterable<LikeKey>): Set<LikeKey> {
  return new Set([...server, ...local]);
}

export type LikesCopy = { like: string; unlike: string; favorites: string; noFavorites: string; signInToSync: string };
export const LIKES_COPY: Record<Lang, LikesCopy> = localized({
  he: { like: "אהבתי", unlike: "בטל אהבתי", favorites: "המועדפים שלי ❤️", noFavorites: "עוד לא סימנתם משחקים בלב. לחצו ♥ על משחק שאהבתם.", signInToSync: "הלב נשמר במכשיר. התחברו כדי לשמור אותו בכל מקום." },
  en: { like: "Like", unlike: "Unlike", favorites: "My favorites ❤️", noFavorites: "No hearts yet. Tap ♥ on a game you love.", signInToSync: "Saved on this device. Sign in to keep it everywhere." },
  ar: { like: "أعجبني", unlike: "إلغاء الإعجاب", favorites: "مفضلاتي ❤️", noFavorites: "لا قلوب بعد. اضغط ♥ على لعبة تحبها.", signInToSync: "حُفظ على هذا الجهاز. سجّل الدخول لحفظه في كل مكان." },
  ru: { like: "Нравится", unlike: "Убрать лайк", favorites: "Моё избранное ❤️", noFavorites: "Пока нет сердечек. Нажмите ♥ на понравившейся игре.", signInToSync: "Сохранено на этом устройстве. Войдите, чтобы сохранить везде." },
  es: { like: "Me gusta", unlike: "Ya no me gusta", favorites: "Mis favoritos ❤️", noFavorites: "Aún no hay corazones. Toca ♥ en un juego que te encante.", signInToSync: "Guardado en este dispositivo. Inicia sesión para guardarlo en todas partes." },
});
export const likesCopy = (lang: string): LikesCopy => LIKES_COPY[lang as Lang] ?? LIKES_COPY.en;
