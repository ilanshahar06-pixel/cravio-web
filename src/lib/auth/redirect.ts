// Where to go after signing in: only paths on this site, never another origin.
// The intended path survives an OAuth round trip in sessionStorage (this tab only).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { isTransientNetworkError } from "@/lib/network-error";

export const INTENDED_KEY = "cravio_after_auth";
export const DEFAULT_AFTER_AUTH = "/projects";

/** Pages that must never be the destination after signing in (they would loop or reset). */
const NEVER = /^\/(auth|reset-password)(?:[/?#]|$)/;

/**
 * A same-origin path ("/build/abc?x=1"), or null. Full URLs are accepted only when they point to
 * `origin`; "//evil.com", "/\\evil.com", "javascript:" and anything with control characters are refused.
 */
export function safeNext(raw: unknown, origin?: string): string | null {
  if (typeof raw !== "string") return null;
  let s = raw.trim();
  if (!s || s.length > 512 || /[\u0000-\u001f\u007f]/.test(s)) return null;
  if (!s.startsWith("/")) {
    if (!origin) return null;
    try {
      const u = new URL(s);
      if (u.origin !== new URL(origin).origin) return null;
      s = u.pathname + u.search + u.hash;
    } catch {
      return null;
    }
  }
  if (s.startsWith("//") || s.startsWith("/\\") || s.includes("\\")) return null;
  // Resolve against a dummy origin: if it escapes, it was not a plain path.
  try {
    const u = new URL(s, "https://cravio.invalid");
    if (u.origin !== "https://cravio.invalid") return null;
    const path = u.pathname + u.search + u.hash;
    return NEVER.test(path) ? null : path;
  } catch {
    return null;
  }
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function rememberIntended(store: Store | null | undefined, path: unknown): void {
  const p = safeNext(path);
  if (!store || !p) return;
  try {
    store.setItem(INTENDED_KEY, p);
  } catch {
    /* private mode */
  }
}

/** Reads and clears the remembered path (one use only). */
export function takeIntended(store: Store | null | undefined): string | null {
  if (!store) return null;
  try {
    const p = safeNext(store.getItem(INTENDED_KEY));
    store.removeItem(INTENDED_KEY);
    return p;
  } catch {
    return null;
  }
}

export type AuthErrorKind = "cancelled" | "network" | "unverified" | "provider" | "credentials" | "rate" | "failed";

/** Any sign-in error to a kind the screen can explain in plain words. */
export function authErrorKind(err: unknown): AuthErrorKind {
  const e = (err ?? {}) as { message?: unknown; code?: unknown; status?: unknown; name?: unknown };
  const msg = `${typeof err === "string" ? err : ""} ${typeof e.message === "string" ? e.message : ""} ${typeof e.code === "string" ? e.code : ""}`.toLowerCase();
  if (/cancel|closed by user|popup_closed|access_denied|user denied|aborted/.test(msg)) return "cancelled";
  if (/email.?not.?confirmed|not confirmed|unverified|confirm your email/.test(msg)) return "unverified";
  if (/provider is not enabled|unsupported provider|provider_disabled|validation_failed.*provider|redirect.?ur[il].*(not|mismatch)|invalid.?client|misconfig/.test(msg)) return "provider";
  if (/rate limit|too many|over_request_rate|429/.test(msg) || e.status === 429) return "rate";
  if (/invalid login|invalid_credentials|invalid email or password|wrong password/.test(msg)) return "credentials";
  if (isTransientNetworkError(err) || /timeout|offline|err_internet/.test(msg) || e.name === "TypeError") return "network";
  return "failed";
}

export const AUTH_ERROR_COPY: Record<Lang, Record<AuthErrorKind, string>> = localized({
  he: {
    cancelled: "ההתחברות בוטלה. אפשר לנסות שוב מתי שתרצו.",
    network: "אין חיבור לרשת כרגע. בדקו את האינטרנט ונסו שוב.",
    unverified: "צריך לאשר את כתובת האימייל קודם. בדקו את תיבת הדואר.",
    provider: "ההתחברות בדרך הזו עוד לא זמינה. נסו אימייל וסיסמה.",
    credentials: "האימייל או הסיסמה לא נכונים.",
    rate: "יותר מדי ניסיונות. חכו דקה ונסו שוב.",
    failed: "משהו השתבש. נסו שוב בעוד רגע.",
  },
  en: {
    cancelled: "Sign-in was cancelled. You can try again any time.",
    network: "You seem to be offline. Check your connection and try again.",
    unverified: "Please confirm your email first. Check your inbox.",
    provider: "This sign-in option isn't available yet. Try email and password.",
    credentials: "That email or password isn't right.",
    rate: "Too many attempts. Wait a minute and try again.",
    failed: "Something went wrong. Please try again in a moment.",
  },
  ar: {
    cancelled: "أُلغي تسجيل الدخول. يمكنك المحاولة مجددًا في أي وقت.",
    network: "يبدو أنك غير متصل. تحقّق من الاتصال وحاول مجددًا.",
    unverified: "أكّد بريدك الإلكتروني أولًا. تحقّق من صندوق الوارد.",
    provider: "خيار تسجيل الدخول هذا غير متاح بعد. جرّب البريد وكلمة المرور.",
    credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    rate: "محاولات كثيرة جدًا. انتظر دقيقة وحاول مجددًا.",
    failed: "حدث خطأ ما. حاول مجددًا بعد قليل.",
  },
  ru: {
    cancelled: "Вход отменён. Можно попробовать снова в любой момент.",
    network: "Похоже, нет подключения. Проверьте интернет и повторите.",
    unverified: "Сначала подтвердите email. Проверьте почту.",
    provider: "Этот способ входа пока недоступен. Войдите по email и паролю.",
    credentials: "Неверный email или пароль.",
    rate: "Слишком много попыток. Подождите минуту и повторите.",
    failed: "Что-то пошло не так. Попробуйте чуть позже.",
  },
  es: {
    cancelled: "Se canceló el inicio de sesión. Puedes intentarlo cuando quieras.",
    network: "Parece que no hay conexión. Revisa tu internet e inténtalo de nuevo.",
    unverified: "Primero confirma tu email. Revisa tu bandeja de entrada.",
    provider: "Esta opción de inicio de sesión aún no está disponible. Usa email y contraseña.",
    credentials: "El email o la contraseña no son correctos.",
    rate: "Demasiados intentos. Espera un minuto e inténtalo de nuevo.",
    failed: "Algo salió mal. Inténtalo de nuevo en un momento.",
  },
});

export const authErrorText = (err: unknown, lang: Lang) => (AUTH_ERROR_COPY[lang] ?? AUTH_ERROR_COPY.en)[authErrorKind(err)];
