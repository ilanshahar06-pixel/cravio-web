// Limits on the free AI features (Advisory chat and Cravio Live), so no single account can run up
// unlimited costs. Two layers: a quick per-minute and per-day window kept in the server's memory,
// and a daily count kept in the database (shared by every server) once its migration is applied.

import { localized, type Lang } from "@/lib/langs";

export const AI_KINDS = ["advisory", "live", "speech", "transcribe"] as const;
export type AiKind = (typeof AI_KINDS)[number];

export type AiLimit = { perMinute: number; perDay: number };

/** Generous for real use, low enough that a loop or a script can't run up the bill. */
export const AI_LIMITS: Record<AiKind, AiLimit> = {
  advisory: { perMinute: 10, perDay: 200 },
  live: { perMinute: 20, perDay: 300 },
  speech: { perMinute: 30, perDay: 500 },
  transcribe: { perMinute: 20, perDay: 300 },
};

export type LimitReason = "minute" | "day";
export type LimitResult = { ok: true } | { ok: false; reason: LimitReason; retryAfterSec: number };

const MINUTE = 60_000;
const DAY = 86_400_000;

/** Whether one more request fits, given the times (ms) of the earlier ones. */
export function checkWindow(hits: readonly number[], now: number, limit: AiLimit): LimitResult {
  const lastMinute = hits.filter((t) => now - t < MINUTE);
  if (lastMinute.length >= limit.perMinute) {
    const oldest = Math.min(...lastMinute);
    return { ok: false, reason: "minute", retryAfterSec: Math.max(1, Math.ceil((oldest + MINUTE - now) / 1000)) };
  }
  const lastDay = hits.filter((t) => now - t < DAY);
  if (lastDay.length >= limit.perDay) {
    const oldest = Math.min(...lastDay);
    return { ok: false, reason: "day", retryAfterSec: Math.max(1, Math.ceil((oldest + DAY - now) / 1000)) };
  }
  return { ok: true };
}

/** The day's count from the database against the daily cap (null count: not counted yet). */
export function checkDailyCount(count: number | null, limit: AiLimit): LimitResult {
  if (count === null || count <= limit.perDay) return { ok: true };
  return { ok: false, reason: "day", retryAfterSec: secondsToUtcMidnight() };
}

export function secondsToUtcMidnight(now = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

/** Request times per account and feature, in this server's memory (bounded). */
export class MemoryLimiter {
  private hits = new Map<string, number[]>();
  constructor(private maxEntries = 5000) {}

  /** Checks and, when allowed, counts one request. */
  take(userId: string, kind: AiKind, now = Date.now(), limit = AI_LIMITS[kind]): LimitResult {
    const key = `${kind}:${userId}`;
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < DAY);
    const r = checkWindow(recent, now, limit);
    if (r.ok) recent.push(now);
    this.hits.delete(key);
    this.hits.set(key, recent.slice(-limit.perDay));
    if (this.hits.size > this.maxEntries) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
    return r;
  }
}

/** Error messages carry this tag so the app can show the right sentence in the person's language. */
export const LIMIT_TAG = "[cravio-limit:";

export function limitErrorMessage(reason: LimitReason): string {
  return `${LIMIT_TAG}${reason}] ${reason === "minute" ? "Too many requests. Please wait a moment." : "Daily limit reached. It resets at midnight UTC."}`;
}

export function readLimitError(message: string | null | undefined): LimitReason | null {
  const m = (message ?? "").match(/\[cravio-limit:(minute|day)\]/);
  return m ? (m[1] as LimitReason) : null;
}

const LIMIT_COPY = localized<Record<LimitReason, string>>({
  he: { minute: "יותר מדי בקשות ברגע. חכו כמה שניות ונסו שוב.", day: "הגעתם למגבלה היומית. היא מתאפסת בחצות (UTC)." },
  en: { minute: "Too many requests at once. Wait a few seconds and try again.", day: "You've reached today's limit. It resets at midnight (UTC)." },
  ar: { minute: "طلبات كثيرة دفعة واحدة. انتظر بضع ثوانٍ وحاول مجددًا.", day: "وصلت إلى الحد اليومي. يُعاد ضبطه عند منتصف الليل (UTC)." },
  ru: { minute: "Слишком много запросов. Подождите пару секунд и попробуйте снова.", day: "Достигнут дневной лимит. Он обнулится в полночь (UTC)." },
  es: { minute: "Demasiadas solicitudes a la vez. Espera unos segundos e inténtalo de nuevo.", day: "Llegaste al límite de hoy. Se reinicia a medianoche (UTC)." },
});

/** The sentence for a limit error in the person's language, or null for any other error. */
export function limitText(message: string | null | undefined, lang: Lang): string | null {
  const r = readLimitError(message);
  return r ? (LIMIT_COPY[lang] ?? LIMIT_COPY.en)[r] : null;
}
