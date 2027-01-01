import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authCopy } from "@/lib/auth/copy";
import { isGuessable, passwordStrength } from "@/lib/auth/password";
import { MIN_NEW_PASSWORD, RESET_COPY, resetRedirect } from "@/lib/auth/reset";
import { LEGAL_COPY, LEGAL_PATHS, splitLegalNote } from "@/lib/legal";
import { forgetAccount, loadSaved, type SavedAccount } from "@/lib/auth/saved-accounts";
import { autoLoginOn, switchAccount } from "@/lib/auth/session";
import { fetchProviders, type OptionalProvider, type ProviderState, friendlyAuthError } from "@/lib/auth/providers";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import { CookieBanner } from "@/components/CookieBanner";
import cravioLogo from "@/assets/cravio-logo.png";
import { CopyrightMark } from "@/components/CopyrightMark";
import { useServerFn } from "@tanstack/react-start";
import { DEFAULT_AFTER_AUTH, authErrorKind, authErrorText, rememberIntended, safeNext, takeIntended } from "@/lib/auth/redirect";
import { Eye, EyeOff, Gift, Home } from "lucide-react";
import { loadReferral, refFromSearch, referralCopy, saveReferral } from "@/lib/referral";
import { getReferralInviter } from "@/lib/referral.functions";
import { fill } from "@/lib/teaser";
import { localized } from "@/lib/langs";
import { OPS_COPY } from "@/lib/staff/ops-copy";
import { staffUsernameSignIn } from "@/lib/staff/staff-auth.functions";
import { isStaffUsernameLogin } from "@/lib/staff/staff-accounts";

/** The sign-in field also takes a staff member's username (staff accounts without an email). */
const LOGIN_ID_COPY = localized({
  he: "אימייל או שם משתמש של צוות",
  en: "Email or staff username",
  ar: "البريد الإلكتروني أو اسم مستخدم الفريق",
  ru: "Эл. почта или логин сотрудника",
  es: "Correo o usuario de equipo",
});

export const Route = createFileRoute("/auth")({
  // An invite code (?ref=CODE) is kept on the device until sign-up.
  validateSearch: (s: Record<string, unknown>): { ref?: string; next?: string } => {
    const ref = refFromSearch(s);
    const next = safeNext(s.next) ?? undefined;
    return { ...(ref ? { ref } : {}), ...(next ? { next } : {}) };
  },
  head: () => {
    const title = "התחברות · Cravio — יוצרים אפליקציות ומשחקים עם AI";
    const description =
      "התחברו ל-Cravio ותארו רעיון: אפליקציה, משחק, שיר, סרטון או מצגת, ו-AI בונה אותו בשבילכם תוך שניות.";
    // Link previews need an absolute address for the image.
    const image = "https://cravio-web.lovable.app/og-cravio.png";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Cravio" },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: "Cravio — Build apps, games, music & more with AI" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
    };
  },
  component: AuthPage,
});

const GLASS =
  "bg-background/80 backdrop-blur-2xl border border-foreground/10 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3)]";
const INPUT =
  "w-full rounded-xl border border-foreground/10 bg-foreground/[0.04] px-4 py-3 text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-purple-400/60 focus:bg-foreground/[0.06]";
import { GitHubIcon, GoogleIcon } from "@/components/auth/ProviderIcons";

const PROVIDER_BTN =
  "flex w-full items-center justify-center gap-2.5 rounded-xl border border-foreground/10 bg-foreground/[0.05] py-3 text-sm font-semibold text-foreground transition hover:border-purple-400/40 hover:bg-foreground/[0.09] disabled:opacity-50";

function AuthPage() {
  const { lang, dir } = useI18n();
  const c = authCopy(lang);
  // GitHub shows only once Supabase says it is switched on (null: not known yet).
  const [providers, setProviders] = useState<ProviderState | null>(null);
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
    if (url && key) void fetchProviders(url, key).then(setProviders);
  }, []);
  /** False (with a friendly note) when the provider isn't set up, so no raw error page opens. */
  function providerReady(p: OptionalProvider): boolean {
    if (providers?.[p]) return true;
    toast(c.providerOff(p === "github" ? "GitHub" : p));
    return false;
  }
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { next } = Route.useSearch();
  /** Where to land after signing in: the page that asked for it, else Projects. Same origin only. */
  const goIn = () => {
    const to = takeIntended(window.sessionStorage) ?? safeNext(next) ?? DEFAULT_AFTER_AUTH;
    void navigate({ href: to, replace: true });
  };
  const errText = (err: unknown) => {
    const kind = authErrorKind(err);
    return kind === "failed" ? friendlyAuthError(err, authErrorText(err, lang)) : authErrorText(err, lang);
  };
  // A ?next= link is kept for the OAuth round trip as well.
  useEffect(() => {
    if (next) rememberIntended(window.sessionStorage, next);
  }, [next]);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedAccount[]>([]);
  // "Forgot password": an email-only form that sends a reset link (same answer whether or not the
  // account exists, so nobody can probe which emails have accounts).
  const [resetting, setResetting] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const r = RESET_COPY[lang];

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: resetRedirect(window.location.origin),
      });
      // Rate limits and network problems are worth showing; "no such user" never is.
      if (error && /rate|network|fetch/i.test(error.message)) throw error;
      setResetSent(true);
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setLoading(false);
    }
  }

  // Signed in already: with auto-login on, go straight in (no question asked).
  // "?add=1" (Add account) stays here to sign in to another account.
  useEffect(() => {
    const adding = new URLSearchParams(window.location.search).has("add");
    // From an expired reset link: open the "forgot password" form straight away.
    if (new URLSearchParams(window.location.search).has("forgot")) setResetting(true);
    setSaved(loadSaved(window.localStorage));
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && autoLoginOn() && !adding) goIn();
      if (data.session) setSaved((list) => list.filter((a) => a.id !== data.session!.user.id));
    });
  }, [navigate]);

  const strength = passwordStrength(password, email);

  const staffSignInFn = useServerFn(staffUsernameSignIn);
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/projects" },
        });
        if (error) throw error;
        // A real verification link: the account opens once the email is confirmed.
        if (!data.session) setSentTo(email);
        else {
          toast.success(c.welcome);
          goIn();
        }
      } else if (isStaffUsernameLogin(email)) {
        // A staff username (no "@"): signed in by the server, then straight to the staff console,
        // where a temporary password is replaced first.
        const r = await staffSignInFn({ data: { username: email, password } });
        if (!r.ok) {
          toast.error((OPS_COPY[lang] ?? OPS_COPY.en).accounts.errors[r.reason]);
          return;
        }
        const { error } = await supabase.auth.setSession({ access_token: r.accessToken, refresh_token: r.refreshToken });
        if (error) throw error;
        toast.success(c.welcome);
        void navigate({ to: "/staff" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(c.welcome);
        goIn();
      }
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!sentTo) return;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: window.location.origin + "/projects" },
    });
    if (error) toast.error(errText(error));
    else toast.success(c.resent);
  }

  async function oauth(provider: "google", hint?: string) {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
      // Google shows its account picker every time, so any account can be chosen.
      extraParams:
        provider === "google"
          ? { prompt: "select_account", ...(hint ? { login_hint: hint } : {}) }
          : {},
    });
    if (result.error) {
      const kind = authErrorKind(result.error);
      toast.error(kind === "failed" ? c.providerFailed("Google") : authErrorText(result.error, lang));
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    goIn();
  }

  async function github() {
    if (!providerReady("github")) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: window.location.origin + "/projects" },
    });
    if (error) {
      const kind = authErrorKind(error);
      toast.error(kind === "failed" ? c.providerFailed("GitHub") : authErrorText(error, lang));
      setLoading(false);
    }
  }

  async function pickSaved(a: SavedAccount) {
    if (a.token) {
      setLoading(true);
      if (await switchAccount(qc, a.id)) {
        window.location.assign(takeIntended(window.sessionStorage) ?? safeNext(next) ?? DEFAULT_AFTER_AUTH);
        return;
      }
      setLoading(false);
      toast(c.expired);
      setSaved(loadSaved(window.localStorage));
    }
    if (a.provider === "google") return void oauth("google", a.email);
    setMode("signin");
    setEmail(a.email);
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-6 pt-20"
      // Room for the cookie notice, so it never covers the sign-in button on a phone.
      style={{ paddingBottom: "max(1.5rem, calc(var(--cookie-banner-space, 0px) + 1rem))" }}
    >
      <div className="fixed end-4 z-40" style={{ top: "max(1rem, env(safe-area-inset-top))" }}>
        <LanguageSwitcher />
      </div>
      {/* Back home, in the corner opposite the language switcher. */}
      <Link
        to="/"
        dir={dir}
        className="fixed start-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-background/70 px-3 py-2 text-sm font-medium text-foreground/75 shadow-sm backdrop-blur-xl transition hover:text-foreground"
        style={{ top: "max(1rem, env(safe-area-inset-top))" }}
      >
        <Home className="h-4 w-4" aria-hidden />
        <span className="max-[359px]:sr-only">{c.backHome}</span>
      </Link>
      <div dir={dir} className={`w-full max-w-md rounded-3xl p-7 text-foreground sm:p-8 ${GLASS}`}>
        <InviteBanner />
        <div className="mb-6 text-center">
          <img
            src={cravioLogo}
            alt="Cravio"
            width={72}
            height={72}
            className="mx-auto h-16 w-16 drop-shadow-[0_0_18px_rgba(168,85,247,.55)]"
          />
          <div className="mt-2 flex items-center justify-center gap-1.5">
            <span className="font-display font-bold">Cravio</span>
            <CopyrightMark />
          </div>
          <h1 className="mt-3 text-3xl gradient-text">
            {mode === "signin" ? c.titleIn : c.titleUp}
          </h1>
          <p className="mt-1 text-sm text-foreground/60">{mode === "signin" ? c.subIn : c.subUp}</p>
        </div>

        {sentTo ? (
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-semibold">{c.checkTitle}</h2>
            <p className="text-sm leading-6 text-foreground/70">{c.checkBody(sentTo)}</p>
            <button type="button" onClick={() => void resend()} className={PROVIDER_BTN}>
              {c.resend}
            </button>
            <button
              type="button"
              onClick={() => setSentTo(null)}
              className="text-sm text-foreground/55 hover:text-foreground"
            >
              {c.toSignIn}
            </button>
          </div>
        ) : (
          <>
            {saved.length > 0 && mode === "signin" && (
              <section className="mb-5">
                <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-purple-700/70 dark:text-purple-300/70">
                  {c.savedTitle}
                </h2>
                <ul className="space-y-1.5">
                  {saved.map((a) => (
                    <li key={a.id} className="group flex items-center gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void pickSaved(a)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 py-2.5 text-start transition hover:border-purple-400/40 hover:bg-foreground/[0.08]"
                      >
                        <Avatar account={a} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {c.continueAs(a.name || a.email.split("@")[0])}
                          </span>
                          <span dir="ltr" className="block truncate text-xs text-foreground/50">
                            {a.token ? a.email : `${a.email} · ${c.signInAgain}`}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={c.remove}
                        title={c.remove}
                        onClick={() => setSaved(forgetAccount(window.localStorage, a.id))}
                        className="grid h-8 w-8 place-items-center rounded-full text-foreground/40 transition hover:bg-foreground/10 hover:text-foreground"
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="space-y-2">
              <button
                onClick={() => void oauth("google")}
                disabled={loading}
                className={PROVIDER_BTN}
              >
                <GoogleIcon />
                {c.google}
              </button>
              {providers?.github && (
                <button onClick={() => void github()} disabled={loading} className={PROVIDER_BTN}>
                  <GitHubIcon />
                  GitHub
                </button>
              )}
            </div>

            <div className="my-4 flex items-center gap-3 text-xs text-foreground/45">
              <div className="h-px flex-1 bg-foreground/10" /> {c.or}{" "}
              <div className="h-px flex-1 bg-foreground/10" />
            </div>

            {resetting ? (
              <form onSubmit={sendReset} className="space-y-3" aria-live="polite">
                <div>
                  <p className="text-base font-semibold">{r.title}</p>
                  <p className="mt-1 text-sm text-foreground/60">{r.sub}</p>
                </div>
                {resetSent ? (
                  <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-foreground/85">
                    {r.sent}
                  </p>
                ) : (
                  <>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      placeholder={c.email}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={INPUT}
                    />
                    <button
                      disabled={loading}
                      type="submit"
                      className="w-full rounded-xl bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 py-3 font-semibold text-white shadow-[0_0_22px_-4px_rgba(129,140,248,.8)] transition hover:brightness-110 disabled:opacity-60"
                    >
                      {loading ? c.wait : r.send}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setResetting(false);
                    setResetSent(false);
                  }}
                  className="w-full text-sm text-foreground/55 hover:text-foreground"
                >
                  {r.back}
                </button>
              </form>
            ) : (
            <>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                type={mode === "signup" ? "email" : "text"}
                inputMode="email"
                dir="ltr"
                autoCapitalize="none"
                spellCheck={false}
                autoComplete={mode === "signup" ? "email" : "username"}
                placeholder={mode === "signup" ? c.email : LOGIN_ID_COPY[lang]}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
              <div className="relative">
                <input
                  required
                  type={showPw ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder={c.password}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${INPUT} pe-11`}
                  // New accounts follow the same minimum as a new password; older accounts keep signing in.
                  minLength={mode === "signup" ? MIN_NEW_PASSWORD : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? c.hidePassword : c.showPassword}
                  aria-pressed={showPw}
                  title={showPw ? c.hidePassword : c.showPassword}
                  className="absolute inset-y-0 end-1 my-auto grid h-9 w-9 place-items-center rounded-lg text-foreground/50 transition hover:bg-foreground/[0.06] hover:text-foreground"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === "signup" && password.length > 0 && (
                <div aria-live="polite">
                  <div className="flex gap-1" aria-hidden>
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                          i < Math.max(1, strength)
                            ? strength <= 1
                              ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,.6)]"
                              : strength === 2
                                ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,.6)]"
                                : "bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,.7)]"
                            : "bg-foreground/10"
                        }`}
                      />
                    ))}
                  </div>
                  <p
                    className={`mt-1.5 text-xs ${password.length < MIN_NEW_PASSWORD || isGuessable(strength) ? "text-amber-700 dark:text-amber-300" : "text-foreground/55"}`}
                  >
                    {password.length < MIN_NEW_PASSWORD ? c.tooShort(MIN_NEW_PASSWORD) : isGuessable(strength) ? c.guessable : c.strength[strength]}
                  </p>
                </div>
              )}
              <button
                disabled={loading}
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 py-3 font-semibold text-white shadow-[0_0_22px_-4px_rgba(129,140,248,.8)] transition hover:brightness-110 disabled:opacity-60"
              >
                {loading ? c.wait : mode === "signin" ? c.signIn : c.signUp}
              </button>
            </form>
            {mode === "signin" && (
              <button
                type="button"
                onClick={() => {
                  setResetting(true);
                  setResetSent(false);
                }}
                className="mt-3 w-full text-sm font-medium text-purple-500 hover:underline dark:text-purple-300"
              >
                {r.forgot}
              </button>
            )}

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-4 w-full text-sm text-foreground/55 hover:text-foreground"
            >
              {mode === "signin" ? c.toSignUp : c.toSignIn}
            </button>
            <LegalNote lang={lang} />
            </>
            )}
          </>
        )}
      </div>
      <CookieBanner lang={lang} dir={dir} placement="bottom" />
    </div>
  );
}

function LegalNote({ lang }: { lang: import("@/lib/langs").Lang }) {
  const l = LEGAL_COPY[lang];
  return (
    <p className="mt-4 text-center text-xs leading-relaxed text-foreground/50">
      {splitLegalNote(l.legalNote).map((part, i) =>
        "text" in part ? (
          <span key={i}>{part.text}</span>
        ) : (
          <a
            key={i}
            href={part.link === "terms" ? LEGAL_PATHS.terms : LEGAL_PATHS.privacy}
            className="font-medium text-foreground/75 underline underline-offset-2 hover:text-foreground"
          >
            {part.link === "terms" ? l.terms : l.privacy}
          </a>
        ),
      )}
    </p>
  );
}

function Avatar({ account }: { account: SavedAccount }) {
  return account.avatarUrl ? (
    <img
      src={account.avatarUrl}
      alt=""
      className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-purple-400/50"
    />
  ) : (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">
      {(account.name || account.email).charAt(0).toUpperCase()}
    </span>
  );
}

/** "Invited by [name] – 10 bonus credits are waiting": shown while an invite code is kept. */
function InviteBanner() {
  const { lang } = useI18n();
  const rc = referralCopy(lang);
  const { ref } = Route.useSearch();
  const [code, setCode] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const inviterFn = useServerFn(getReferralInviter);
  useEffect(() => {
    if (ref) saveReferral(ref);
    setCode(ref ?? loadReferral());
  }, [ref]);
  useEffect(() => {
    if (!code) return;
    inviterFn({ data: { code } })
      .then((r) => setName(r?.name ?? null))
      .catch(() => {});
  }, [code, inviterFn]);
  if (!code) return null;
  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-fuchsia-400/40 bg-gradient-to-r from-purple-600/25 to-cyan-500/20 p-3 text-sm shadow-[0_0_22px_-6px_rgba(217,70,239,.7)] animate-in fade-in slide-in-from-top-2 duration-300">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500"><Gift className="h-5 w-5" /></span>
      <span className="font-semibold leading-snug">{name ? fill(rc.invitedBy, { name }) : rc.invitedGeneric}</span>
    </div>
  );
}
