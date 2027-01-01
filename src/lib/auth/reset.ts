// "Forgot password": the email link and the words for the request and the new-password page.
import { localized } from "@/lib/langs";

/** Where the reset email sends the person back: always this site (never an address from the URL). */
export function resetRedirect(origin: string): string {
  try {
    const u = new URL(origin);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "/reset-password";
    return `${u.origin}/reset-password`;
  } catch {
    return "/reset-password";
  }
}

/** The page where a new password is chosen. */
export const RESET_PATH = "/reset-password";

/** True when an address comes from a password-reset email (`type=recovery` in its hash or query). */
export function isRecoveryUrl(href: string): boolean {
  try {
    const u = new URL(href, "https://x.invalid");
    const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
    return hash.get("type") === "recovery" || u.searchParams.get("type") === "recovery";
  } catch {
    return false;
  }
}

/**
 * Where to send someone who opened a reset link on another page (Supabase falls back to the
 * site's home when the reset page isn't on its redirect list): always this site's reset page,
 * never an address taken from the link. The link's query and hash ride along, so its tokens
 * still reach the page. Null when there is nothing to do.
 */
export function recoveryTarget(href: string): string | null {
  if (!isRecoveryUrl(href)) return null;
  const u = new URL(href, "https://x.invalid");
  if (u.pathname === RESET_PATH) return null;
  return `${RESET_PATH}${u.search}${u.hash}`;
}

export const MIN_NEW_PASSWORD = 8;

/** Why a new password can't be saved yet, or null when it can. */
export function newPasswordProblem(pw: string, again: string): "short" | "mismatch" | null {
  if (pw.length < MIN_NEW_PASSWORD) return "short";
  if (pw !== again) return "mismatch";
  return null;
}

export type ResetCopy = {
  forgot: string;
  title: string;
  sub: string;
  send: string;
  sent: string;
  back: string;
  newTitle: string;
  newSub: string;
  newPassword: string;
  again: string;
  save: string;
  saved: string;
  short: string;
  mismatch: string;
  waiting: string;
  expired: string;
  requestAgain: string;
  failed: string;
};

export const RESET_COPY = localized<ResetCopy>({
  he: {
    forgot: "שכחתם סיסמה?",
    title: "איפוס סיסמה",
    sub: "נשלח קישור לאיפוס לכתובת המייל שלכם.",
    send: "שליחת קישור לאיפוס",
    sent: "אם קיים חשבון עם המייל הזה, שלחנו אליו קישור לאיפוס. בדקו גם בתיקיית הספאם.",
    back: "חזרה להתחברות",
    newTitle: "סיסמה חדשה",
    newSub: "בחרו סיסמה חדשה לחשבון שלכם.",
    newPassword: "סיסמה חדשה",
    again: "הקלידו שוב את הסיסמה",
    save: "שמירת הסיסמה",
    saved: "הסיסמה עודכנה 🎉",
    short: `לפחות ${MIN_NEW_PASSWORD} תווים`,
    mismatch: "הסיסמאות לא זהות",
    waiting: "בודקים את הקישור…",
    expired: "הקישור לא תקף או שפג תוקפו.",
    requestAgain: "שליחת קישור חדש",
    failed: "לא הצלחנו לעדכן את הסיסמה. נסו שוב.",
  },
  en: {
    forgot: "Forgot password?",
    title: "Reset your password",
    sub: "We'll email you a link to reset it.",
    send: "Send reset link",
    sent: "If an account exists for this email, we've sent it a reset link. Check your spam folder too.",
    back: "Back to sign in",
    newTitle: "New password",
    newSub: "Choose a new password for your account.",
    newPassword: "New password",
    again: "Type the password again",
    save: "Save password",
    saved: "Password updated 🎉",
    short: `At least ${MIN_NEW_PASSWORD} characters`,
    mismatch: "The passwords don't match",
    waiting: "Checking your link…",
    expired: "This link is invalid or has expired.",
    requestAgain: "Send a new link",
    failed: "We couldn't update your password. Please try again.",
  },
  ar: {
    forgot: "نسيت كلمة المرور؟",
    title: "إعادة تعيين كلمة المرور",
    sub: "سنرسل إلى بريدك رابطًا لإعادة تعيينها.",
    send: "إرسال رابط إعادة التعيين",
    sent: "إذا كان هناك حساب بهذا البريد، فقد أرسلنا إليه رابطًا. تحقّق من مجلد الرسائل غير المرغوب فيها أيضًا.",
    back: "العودة لتسجيل الدخول",
    newTitle: "كلمة مرور جديدة",
    newSub: "اختر كلمة مرور جديدة لحسابك.",
    newPassword: "كلمة المرور الجديدة",
    again: "اكتب كلمة المرور مرة أخرى",
    save: "حفظ كلمة المرور",
    saved: "تم تحديث كلمة المرور 🎉",
    short: `${MIN_NEW_PASSWORD} أحرف على الأقل`,
    mismatch: "كلمتا المرور غير متطابقتين",
    waiting: "نتحقق من الرابط…",
    expired: "الرابط غير صالح أو انتهت صلاحيته.",
    requestAgain: "إرسال رابط جديد",
    failed: "تعذّر تحديث كلمة المرور. حاول مرة أخرى.",
  },
  ru: {
    forgot: "Забыли пароль?",
    title: "Сброс пароля",
    sub: "Мы отправим ссылку для сброса на вашу почту.",
    send: "Отправить ссылку",
    sent: "Если аккаунт с этой почтой существует, мы отправили на неё ссылку. Проверьте и папку «Спам».",
    back: "Назад ко входу",
    newTitle: "Новый пароль",
    newSub: "Придумайте новый пароль для аккаунта.",
    newPassword: "Новый пароль",
    again: "Повторите пароль",
    save: "Сохранить пароль",
    saved: "Пароль обновлён 🎉",
    short: `Не меньше ${MIN_NEW_PASSWORD} символов`,
    mismatch: "Пароли не совпадают",
    waiting: "Проверяем ссылку…",
    expired: "Ссылка недействительна или устарела.",
    requestAgain: "Отправить новую ссылку",
    failed: "Не удалось обновить пароль. Попробуйте ещё раз.",
  },
  es: {
    forgot: "¿Olvidaste tu contraseña?",
    title: "Restablecer contraseña",
    sub: "Te enviaremos un enlace por correo para restablecerla.",
    send: "Enviar enlace",
    sent: "Si existe una cuenta con este correo, le enviamos un enlace. Revisa también la carpeta de spam.",
    back: "Volver a iniciar sesión",
    newTitle: "Nueva contraseña",
    newSub: "Elige una nueva contraseña para tu cuenta.",
    newPassword: "Nueva contraseña",
    again: "Escribe la contraseña otra vez",
    save: "Guardar contraseña",
    saved: "Contraseña actualizada 🎉",
    short: `Al menos ${MIN_NEW_PASSWORD} caracteres`,
    mismatch: "Las contraseñas no coinciden",
    waiting: "Comprobando tu enlace…",
    expired: "El enlace no es válido o ha caducado.",
    requestAgain: "Enviar un enlace nuevo",
    failed: "No pudimos actualizar tu contraseña. Inténtalo de nuevo.",
  },
});
