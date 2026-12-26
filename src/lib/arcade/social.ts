// Shared Arcade data: comments and top scores (pure rules and copy; the server enforces them).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const MAX_COMMENT = 500;
export const TOP_SCORES = 10;
export const MAX_SCORE = 1_000_000_000;

/** A catalog game id ("snake-neon") or a creation id (uuid). */
export const isGameKey = (k: unknown): k is string => typeof k === "string" && /^[A-Za-z0-9:_-]{1,80}$/.test(k);

/** Trimmed, collapsed spaces (line breaks kept, at most two in a row), or null when empty/too long. */
export function cleanComment(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return s && s.length <= MAX_COMMENT ? s : null;
}

export const validScore = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_SCORE;

export type ScoreRow = { user_id: string; score: number; created_at: string };

/** Best score per player, highest first (ties: who got there first), top N. */
export function topScores(rows: readonly ScoreRow[], n = TOP_SCORES): ScoreRow[] {
  const best = new Map<string, ScoreRow>();
  for (const r of rows) {
    if (!validScore(r.score)) continue;
    const cur = best.get(r.user_id);
    if (!cur || r.score > cur.score || (r.score === cur.score && r.created_at < cur.created_at)) best.set(r.user_id, r);
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at)).slice(0, n);
}

export type SocialError = "signIn" | "notReady" | "tooLong" | "empty" | "limited" | "failed";

/** A database error to a code: missing tables mean "coming soon"; nothing technical leaks. */
export function socialDbError(e: { message?: string; code?: string } | null | undefined): SocialError {
  const m = e?.message ?? "";
  if (e?.code === "42P01" || e?.code === "PGRST205" || /does not exist|schema cache|relation/i.test(m)) return "notReady";
  if (/rate limit/i.test(m)) return "limited";
  return "failed";
}

export function socialErrorCode(message: string | null | undefined): SocialError {
  const m = (message ?? "").trim();
  return (["signIn", "notReady", "tooLong", "empty", "limited", "failed"] as const).find((c) => c === m) ?? "failed";
}

export type SocialCopy = {
  comments: string;
  topScores: string;
  placeholder: string;
  post: string;
  signIn: string;
  empty: string;
  noScores: string;
  soon: string;
  remove: string;
  you: string;
  errors: Record<SocialError, string>;
  like: string;
  remix: string;
};

export const SOCIAL_COPY: Record<Lang, SocialCopy> = localized({
  he: {
    comments: "תגובות", topScores: "שיאים", placeholder: "מה חשבתם על המשחק?", post: "פרסום", signIn: "התחברו כדי להגיב",
    empty: "עוד אין תגובות. היו הראשונים!", noScores: "עוד אין שיאים. שחקו וקבעו את הראשון!", soon: "תגובות ושיאים משותפים יגיעו בקרוב.",
    remove: "מחיקה", you: "את/ה",
    errors: { signIn: "צריך להתחבר קודם", notReady: "התגובות עוד לא פעילות.", tooLong: "עד 500 תווים", empty: "כתבו משהו קודם", limited: "רגע, יותר מדי תגובות. נסו שוב עוד מעט.", failed: "משהו השתבש. נסו שוב." },
    like: "{name} אהב/ה את {project}", remix: "{name} עשה/תה רמיקס ל-{project}",
  },
  en: {
    comments: "Comments", topScores: "Top scores", placeholder: "What did you think of the game?", post: "Post", signIn: "Sign in to comment",
    empty: "No comments yet. Be the first!", noScores: "No scores yet. Play and set the first one!", soon: "Shared comments and top scores are coming soon.",
    remove: "Delete", you: "You",
    errors: { signIn: "Please sign in first", notReady: "Comments aren't active yet.", tooLong: "Up to 500 characters", empty: "Write something first", limited: "Too many comments. Try again in a bit.", failed: "Something went wrong. Please try again." },
    like: "{name} liked {project}", remix: "{name} remixed {project}",
  },
  ar: {
    comments: "التعليقات", topScores: "أعلى النتائج", placeholder: "ما رأيك في اللعبة؟", post: "نشر", signIn: "سجّل الدخول للتعليق",
    empty: "لا توجد تعليقات بعد. كن الأول!", noScores: "لا توجد نتائج بعد. العب وسجّل الأولى!", soon: "التعليقات والنتائج المشتركة قريبًا.",
    remove: "حذف", you: "أنت",
    errors: { signIn: "سجّل الدخول أولًا", notReady: "التعليقات غير مفعّلة بعد.", tooLong: "حتى 500 حرف", empty: "اكتب شيئًا أولًا", limited: "تعليقات كثيرة جدًا. حاول بعد قليل.", failed: "حدث خطأ ما. حاول مجددًا." },
    like: "أعجب {name} بـ {project}", remix: "صنع {name} ريمكس لـ {project}",
  },
  ru: {
    comments: "Комментарии", topScores: "Рекорды", placeholder: "Как вам игра?", post: "Отправить", signIn: "Войдите, чтобы комментировать",
    empty: "Комментариев пока нет. Будьте первым!", noScores: "Рекордов пока нет. Сыграйте и поставьте первый!", soon: "Общие комментарии и рекорды скоро появятся.",
    remove: "Удалить", you: "Вы",
    errors: { signIn: "Сначала войдите", notReady: "Комментарии пока не работают.", tooLong: "До 500 символов", empty: "Сначала напишите что-нибудь", limited: "Слишком много комментариев. Попробуйте чуть позже.", failed: "Что-то пошло не так. Попробуйте снова." },
    like: "{name} нравится {project}", remix: "{name} сделал(а) ремикс {project}",
  },
  es: {
    comments: "Comentarios", topScores: "Mejores puntuaciones", placeholder: "¿Qué te pareció el juego?", post: "Publicar", signIn: "Inicia sesión para comentar",
    empty: "Aún no hay comentarios. ¡Sé el primero!", noScores: "Aún no hay puntuaciones. ¡Juega y marca la primera!", soon: "Los comentarios y puntuaciones compartidos llegan pronto.",
    remove: "Eliminar", you: "Tú",
    errors: { signIn: "Inicia sesión primero", notReady: "Los comentarios aún no están activos.", tooLong: "Hasta 500 caracteres", empty: "Escribe algo primero", limited: "Demasiados comentarios. Inténtalo en un rato.", failed: "Algo salió mal. Inténtalo de nuevo." },
    like: "A {name} le gustó {project}", remix: "{name} hizo un remix de {project}",
  },
});
