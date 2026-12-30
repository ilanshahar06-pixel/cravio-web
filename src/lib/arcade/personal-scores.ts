// Personal high scores, kept on this device: the best score and the last 10 attempts per game.
// Pure functions over a storage-like object, so they are easy to test and safe on the server.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const SCORES_KEY = "cravio_personal_scores";
export const MAX_ATTEMPTS = 10;
/** Neon Cyber Strike (the flagship) keeps its scores under this id. */
export const FLAGSHIP_SCORE_ID = "neon-cyber-strike";
const MAX_GAMES = 120;
const MAX_SCORE = 1_000_000_000;

export type Attempt = { score: number; at: number };
export type GameRecord = { best: number; bestAt: number | null; attempts: Attempt[] };
export type ScoreBook = Record<string, GameRecord>;

type Store = Pick<Storage, "getItem" | "setItem">;

const cleanScore = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.min(MAX_SCORE, Math.max(0, Math.floor(n))) : null);
const cleanId = (id: unknown) => (typeof id === "string" && /^[a-z0-9:_-]{1,64}$/i.test(id) ? id : null);

/** Reads the score book; anything malformed is dropped, never thrown. */
export function readScores(store: Store | null | undefined): ScoreBook {
  if (!store) return {};
  try {
    const raw = JSON.parse(store.getItem(SCORES_KEY) ?? "{}") as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: ScoreBook = {};
    for (const [id, r] of Object.entries(raw as Record<string, unknown>)) {
      if (!cleanId(id) || !r || typeof r !== "object") continue;
      const rec = r as Partial<GameRecord>;
      const attempts = (Array.isArray(rec.attempts) ? rec.attempts : [])
        .map((a) => ({ score: cleanScore((a as Attempt)?.score), at: Number((a as Attempt)?.at) }))
        .filter((a): a is Attempt => a.score !== null && Number.isFinite(a.at))
        .slice(0, MAX_ATTEMPTS);
      out[id] = { best: cleanScore(rec.best) ?? 0, bestAt: Number.isFinite(rec.bestAt) ? (rec.bestAt as number) : null, attempts };
    }
    return out;
  } catch {
    return {};
  }
}

export const recordFor = (book: ScoreBook, id: string): GameRecord => book[id] ?? { best: 0, bestAt: null, attempts: [] };

export type RecordResult = { book: ScoreBook; record: GameRecord; newBest: boolean; previousBest: number };

/** Adds one finished attempt (newest first, last 10 kept). A new best needs a score above 0 and above the old best. */
export function addAttempt(book: ScoreBook, id: string, score: number, at = Date.now()): RecordResult {
  const gid = cleanId(id);
  const s = cleanScore(score);
  const prev = recordFor(book, gid ?? "");
  if (!gid || s === null) return { book, record: prev, newBest: false, previousBest: prev.best };
  const newBest = s > 0 && s > prev.best;
  const record: GameRecord = {
    best: newBest ? s : prev.best,
    bestAt: newBest ? at : prev.bestAt,
    attempts: [{ score: s, at }, ...prev.attempts].slice(0, MAX_ATTEMPTS),
  };
  let next: ScoreBook = { ...book, [gid]: record };
  // Keep the book small: drop the games played longest ago.
  const ids = Object.keys(next);
  if (ids.length > MAX_GAMES) {
    const last = (r: GameRecord) => r.attempts[0]?.at ?? r.bestAt ?? 0;
    const keep = ids.sort((a, b) => last(next[b]!) - last(next[a]!)).slice(0, MAX_GAMES);
    next = Object.fromEntries(keep.map((k) => [k, next[k]!]));
  }
  return { book: next, record, newBest, previousBest: prev.best };
}

/** Reads, adds and saves in one go. */
export function saveAttempt(store: Store | null | undefined, id: string, score: number, at = Date.now()): RecordResult {
  const r = addAttempt(readScores(store), id, score, at);
  try {
    store?.setItem(SCORES_KEY, JSON.stringify(r.book));
  } catch {
    /* storage full or private mode: the result is still shown */
  }
  return r;
}

/** Takes an older single "best" (from before the score book) into the book once. */
export function adoptLegacyBest(store: Store | null | undefined, id: string, legacy: number): GameRecord {
  const book = readScores(store);
  const rec = recordFor(book, id);
  const s = cleanScore(legacy);
  if (!s || s <= rec.best) return rec;
  const next = { ...book, [id]: { ...rec, best: s, bestAt: rec.bestAt } };
  try {
    store?.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next[id]!;
}

/** Validates a finished-run score message from a game frame: `{ type: "cravio:score", score }`. */
export function readScoreMessage(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { type?: unknown; score?: unknown; live?: unknown };
  return d.type === "cravio:score" && d.live !== true ? cleanScore(d.score) : null;
}

/** Validates a mid-run score from a game frame: `{ type: "cravio:score", score, live: true }`. */
export function readLiveScoreMessage(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { type?: unknown; score?: unknown; live?: unknown };
  return d.type === "cravio:score" && d.live === true ? cleanScore(d.score) : null;
}

/**
 * Saves a best broken mid-run, the moment it is broken, in the same score book (`SCORES_KEY`) as
 * saveAttempt. It only raises `best`; the run's attempt is added by saveAttempt when it ends, so
 * earlier attempts are never pushed out. Writes nothing (returns saved: false) unless the score
 * beats the stored best.
 */
export function saveLiveBest(store: Store | null | undefined, id: string, score: number, at = Date.now()): { saved: boolean; best: number } {
  const gid = cleanId(id);
  const s = cleanScore(score);
  const book = readScores(store);
  const prev = recordFor(book, gid ?? "");
  if (!gid || s === null || s <= 0 || s <= prev.best) return { saved: false, best: prev.best };
  const next: ScoreBook = { ...book, [gid]: { ...prev, best: s, bestAt: at } };
  try {
    store?.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    /* storage full or private mode */
  }
  return { saved: true, best: s };
}

export type ScoreCopy = { newBest: string; beat: string; best: string; recent: string; none: string };
export const SCORE_COPY: Record<Lang, ScoreCopy> = localized({
  he: { newBest: "שיא אישי חדש!", beat: "שברו את השיא: {n}", best: "השיא שלך", recent: "ניסיונות אחרונים", none: "עוד אין ניסיונות" },
  en: { newBest: "New Personal Best!", beat: "Beat your record: {n}", best: "Your best", recent: "Recent attempts", none: "No attempts yet" },
  ar: { newBest: "رقم شخصي جديد!", beat: "حطّم رقمك: {n}", best: "أفضل نتيجة لك", recent: "المحاولات الأخيرة", none: "لا توجد محاولات بعد" },
  ru: { newBest: "Новый личный рекорд!", beat: "Побейте свой рекорд: {n}", best: "Ваш рекорд", recent: "Последние попытки", none: "Пока нет попыток" },
  es: { newBest: "¡Nuevo récord personal!", beat: "Supera tu récord: {n}", best: "Tu récord", recent: "Intentos recientes", none: "Aún no hay intentos" },
});
