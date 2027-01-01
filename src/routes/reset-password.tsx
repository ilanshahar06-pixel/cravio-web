import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { RESET_COPY, newPasswordProblem } from "@/lib/auth/reset";
import { friendlyAuthError } from "@/lib/auth/providers";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import cravioLogo from "@/assets/cravio-logo.png";

export const Route = createFileRoute("/reset-password")({
  head: () => {
    const title = "Reset password · Cravio";
    const description = "Choose a new password for your Cravio account.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
    };
  },
  component: ResetPasswordPage,
});

const INPUT =
  "w-full rounded-xl border border-foreground/10 bg-foreground/[0.04] px-4 py-3 text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-purple-400/60 focus:bg-foreground/[0.06]";

function ResetPasswordPage() {
  const { lang, dir } = useI18n();
  const r = RESET_COPY[lang];
  const navigate = useNavigate();
  // The email link signs the person in for this one purpose: wait for that session.
  const [state, setState] = useState<"waiting" | "ready" | "expired">("waiting");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    let done = false;
    const ready = () => {
      done = true;
      setState("ready");
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) ready();
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) ready();
    });
    // The link's error (expired, already used) comes back in the address.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    if (hash.get("error") || query.get("error")) setState("expired");
    const t = window.setTimeout(() => {
      if (!done) setState("expired");
    }, 8000);
    return () => {
      sub.subscription.unsubscribe();
      window.clearTimeout(t);
    };
  }, []);

  const problem = newPasswordProblem(pw, again);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (problem) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success(r.saved);
      navigate({ to: "/projects", replace: true });
    } catch (err) {
      toast.error(friendlyAuthError(err, r.failed));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6 pt-20">
      <div className="fixed end-4 z-40" style={{ top: "max(1rem, env(safe-area-inset-top))" }}>
        <LanguageSwitcher />
      </div>
      <main
        dir={dir}
        className="w-full max-w-md rounded-3xl border border-foreground/10 bg-background/80 p-7 text-foreground shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)] backdrop-blur-2xl sm:p-8"
      >
        <Link to="/" className="mb-4 flex flex-col items-center gap-1.5" aria-label="Cravio">
          <img src={cravioLogo} alt="" width={56} height={56} className="h-14 w-14 drop-shadow-[0_0_18px_rgba(168,85,247,.55)]" />
          <span className="font-display font-bold">Cravio</span>
        </Link>
        <h1 className="text-center text-xl font-bold">{r.newTitle}</h1>
        {state === "waiting" && (
          <p role="status" className="mt-3 text-sm text-foreground/60">
            {r.waiting}
          </p>
        )}
        {state === "expired" && (
          <div className="mt-3 space-y-3">
            <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-foreground/85">
              {r.expired}
            </p>
            <a
              href="/auth?forgot=1"
              className="block w-full rounded-xl bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 py-3 text-center font-semibold text-white"
            >
              {r.requestAgain}
            </a>
          </div>
        )}
        {state === "ready" && (
          <form onSubmit={save} className="mt-4 space-y-3">
            <p className="text-sm text-foreground/60">{r.newSub}</p>
            <input
              required
              type="password"
              autoComplete="new-password"
              placeholder={r.newPassword}
              aria-label={r.newPassword}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={INPUT}
            />
            <input
              required
              type="password"
              autoComplete="new-password"
              placeholder={r.again}
              aria-label={r.again}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              className={INPUT}
            />
            {touched && problem && (
              <p role="alert" className="text-xs text-amber-600 dark:text-amber-300">
                {problem === "short" ? r.short : r.mismatch}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {busy ? "…" : r.save}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
