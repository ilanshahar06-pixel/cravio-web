// Staff username accounts: sign in with a username, set your own password after a one-time one,
// and the owner's one-time password panel (shown once, never stored in the page).
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { fill } from "@/lib/teaser";
import { OPS_COPY, type StaffAccountsCopy } from "@/lib/staff/ops-copy";
import { STAFF_PASSWORD_MAX, staffPasswordProblem } from "@/lib/staff/staff-accounts";
import { staffSetOwnPassword, staffUsernameSignIn } from "@/lib/staff/staff-auth.functions";

const field = "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";
const primary = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60";

function useAccountsCopy(): StaffAccountsCopy {
  const { lang } = useI18n();
  return (OPS_COPY[lang] ?? OPS_COPY.en).accounts;
}

export function StaffUsernameSignIn() {
  const a = useAccountsCopy();
  const qc = useQueryClient();
  const signInFn = useServerFn(staffUsernameSignIn);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await signInFn({ data: { username, password } });
      if (!r.ok) {
        setError(a.errors[r.reason]);
        return;
      }
      const { error: e } = await supabase.auth.setSession({ access_token: r.accessToken, refresh_token: r.refreshToken });
      if (e) {
        setError(a.errors.failed);
        return;
      }
      setPassword("");
      await qc.invalidateQueries();
    } catch {
      setError(a.errors.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="glass mt-4 space-y-3 rounded-2xl p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (username.trim() && password) void submit();
      }}
    >
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <KeyRound className="h-4 w-4 text-primary" /> {a.signInTitle}
      </h2>
      <p className="text-sm text-muted-foreground">{a.signInBody}</p>
      <div>
        <label htmlFor="staff-username" className="mb-1 block text-sm font-medium">{a.username}</label>
        <input id="staff-username" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} maxLength={64} onChange={(e) => setUsername(e.target.value)} className={field} />
      </div>
      <div>
        <label htmlFor="staff-password" className="mb-1 block text-sm font-medium">{a.password}</label>
        <input id="staff-password" type="password" dir="ltr" autoComplete="current-password" value={password} maxLength={STAFF_PASSWORD_MAX} onChange={(e) => setPassword(e.target.value)} className={field} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !username.trim() || !password} className={primary}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {a.signIn}
        </button>
        <Link to="/auth" className="text-sm font-medium text-primary underline-offset-2 hover:underline">{a.otherSignIn}</Link>
      </div>
    </form>
  );
}

export function StaffSetPassword({ username }: { username?: string | null }) {
  const a = useAccountsCopy();
  const qc = useQueryClient();
  const setFn = useServerFn(staffSetOwnPassword);
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problem = pw ? staffPasswordProblem(pw, username ?? "") : null;

  const submit = async () => {
    if (problem) return setError(a.errors[problem]);
    if (pw !== again) return setError(a.errors.mismatch);
    setBusy(true);
    setError(null);
    try {
      const r = await setFn({ data: { password: pw } });
      if (!r.ok) {
        setError(r.reason === "forbidden" ? a.errors.disabled : a.errors[r.reason]);
        return;
      }
      toast.success(a.passwordSaved);
      setPw("");
      setAgain("");
      await qc.invalidateQueries({ queryKey: ["staff-status"] });
    } catch {
      setError(a.errors.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="glass mt-4 space-y-3 rounded-2xl p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <KeyRound className="h-4 w-4 text-primary" /> {a.changeTitle}
      </h2>
      <p className="text-sm text-muted-foreground">{a.changeBody}</p>
      <div>
        <label htmlFor="staff-new-password" className="mb-1 block text-sm font-medium">{a.newPassword}</label>
        <input id="staff-new-password" type="password" dir="ltr" autoComplete="new-password" value={pw} maxLength={STAFF_PASSWORD_MAX} onChange={(e) => setPw(e.target.value)} className={field} aria-invalid={!!problem} />
        {problem && <p className="mt-1 text-[11px] text-muted-foreground">{a.errors[problem]}</p>}
      </div>
      <div>
        <label htmlFor="staff-new-password-2" className="mb-1 block text-sm font-medium">{a.confirmPassword}</label>
        <input id="staff-new-password-2" type="password" dir="ltr" autoComplete="new-password" value={again} maxLength={STAFF_PASSWORD_MAX} onChange={(e) => setAgain(e.target.value)} className={field} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={busy || !pw || !again} className={primary}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} {a.savePassword}
      </button>
    </form>
  );
}

/** The one-time password, shown once to the owner after creating or resetting a username account. */
export const TEMP_AGAIN_COPY = localized({
  he: { show: "הצג סיסמה זמנית", kept: "הסיסמה נשמרת רק במכשיר הזה, כדי שתוכל לראות אותה שוב, עד שאיש הצוות יחליף אותה (או עד שבוע).", forget: "מחק מהמכשיר", where: "איש הצוות נכנס בדף ההתחברות הרגיל: בשדה האימייל כותבים את שם המשתמש." },
  en: { show: "Show temporary password", kept: "Kept on this device only, so you can see it again, until the member sets their own password (or a week passes).", forget: "Remove from this device", where: "They sign in on the normal sign-in page: type the username in the email field." },
  ar: { show: "عرض كلمة المرور المؤقتة", kept: "تُحفظ على هذا الجهاز فقط لتتمكن من رؤيتها مجددًا، حتى يغيّرها عضو الفريق (أو بعد أسبوع).", forget: "حذف من هذا الجهاز", where: "يسجّل الدخول من صفحة الدخول العادية: يُكتب اسم المستخدم في خانة البريد." },
  ru: { show: "Показать временный пароль", kept: "Хранится только на этом устройстве, чтобы вы могли увидеть его снова, пока сотрудник не задаст свой пароль (или неделю).", forget: "Удалить с устройства", where: "Вход через обычную страницу входа: логин вводится в поле эл. почты." },
  es: { show: "Mostrar contraseña temporal", kept: "Se guarda solo en este dispositivo para que puedas verla de nuevo, hasta que el miembro ponga la suya (o pase una semana).", forget: "Quitar de este dispositivo", where: "Entra en la página de inicio de sesión normal: escribe el usuario en el campo del correo." },
});

export function TempPasswordPanel({ name, username, password, onDone, onForget }: { name: string; username: string | null; password: string; onDone: () => void; onForget?: () => void }) {
  const a = useAccountsCopy();
  const { lang } = useI18n();
  const again = TEMP_AGAIN_COPY[lang];
  const [copied, setCopied] = useState(false);
  return (
    <div role="alert" className="rounded-2xl border border-amber-400/60 bg-amber-400/10 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {a.tempTitle}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">{fill(a.tempBody, { name })}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" dir="ltr">
        {username && <span className="rounded-lg bg-background/70 px-2.5 py-1.5 font-mono text-sm">@{username}</span>}
        <code className="select-all rounded-lg bg-background/70 px-2.5 py-1.5 font-mono text-sm tracking-wide">{password}</code>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(password).then(
              () => {
                setCopied(true);
                toast.success(a.copied);
              },
              () => {},
            );
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-secondary"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {a.copy}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{again.where}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{again.kept}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onDone} className={`${primary} !px-3 !py-1.5 text-xs`}>
          {a.doneShown}
        </button>
        {onForget && (
          <button type="button" onClick={onForget} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-secondary">
            {again.forget}
          </button>
        )}
      </div>
    </div>
  );
}
