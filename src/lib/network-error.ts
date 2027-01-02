// Connection drops that pass on their own: a phone that was locked, or an app that was left for a
// moment, cuts requests in the middle. How to recognize them, retry them, and when to ask again.
import { localized, type Lang } from "@/lib/langs";

/** Safari says "Load failed", Chrome "Failed to fetch", Firefox "NetworkError when attempting…". */
const DROPPED = /load failed|failed to fetch|networkerror|network request failed|network connection was lost/i;
/** A page file that is gone after an update: trying the same file again doesn't help. */
const MODULE = /dynamically imported module|module script/i;

export function isTransientNetworkError(error: unknown): boolean {
  const message = typeof error === "string" ? error : (error as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" && DROPPED.test(message) && !MODULE.test(message);
}

/** Queries: up to two more tries, only for a dropped connection, and only in the browser. */
export const retryDropped = (failures: number, error: unknown): boolean =>
  typeof window !== "undefined" && failures < 2 && isTransientNetworkError(error);
/** 800ms, then 1600ms. */
export const retryDroppedDelay = (attempt: number): number => 800 * 2 ** Math.min(attempt, 1);

export const NETWORK_ERROR_COPY: Record<Lang, { title: string; text: string }> = localized({
  he: { title: "החיבור נקטע", text: "החיבור נקטע לרגע. בדוק את האינטרנט ונסה שוב." },
  en: { title: "Connection lost", text: "The connection dropped for a moment. Check your internet and try again." },
  ar: { title: "انقطع الاتصال", text: "انقطع الاتصال للحظة. تحقّق من الإنترنت وحاول مجددًا." },
  ru: { title: "Связь прервалась", text: "Связь ненадолго прервалась. Проверьте интернет и попробуйте снова." },
  es: { title: "Se perdió la conexión", text: "La conexión se cortó un momento. Revisa tu internet e inténtalo de nuevo." },
});

type Page = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

/**
 * Runs `fn` once the page has been visible for `ms` without a break: a phone waking up needs a
 * moment before its network answers. Returns a cancel function.
 */
export function afterVisible(fn: () => void, ms: number, page: Page = document): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    page.removeEventListener("visibilitychange", check);
  };
  function check() {
    clearTimeout(timer);
    if (page.visibilityState !== "visible") return;
    timer = setTimeout(() => {
      stop();
      fn();
    }, ms);
  }
  page.addEventListener("visibilitychange", check);
  check();
  return stop;
}
