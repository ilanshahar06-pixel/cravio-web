import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authCopy } from "@/lib/auth/copy";
import { isGuessable, passwordStrength } from "@/lib/auth/password";
import { forgetAccount, loadSaved, type SavedAccount } from "@/lib/auth/saved-accounts";
import { autoLoginOn, switchAccount } from "@/lib/auth/session";
import { fetchProviders, type OptionalProvider, type ProviderState } from "@/lib/auth/providers";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import { CookieBanner } from "@/components/CookieBanner";
import cravioLogo from "@/assets/cravio-logo.png";
import { CopyrightMark } from "@/components/CopyrightMark";
import { useServerFn } from "@tanstack/react-start";
import { Gift } from "lucide-react";
import { loadReferral, refFromSearch, referralCopy, saveReferral } from "@/lib/referral";
import { getReferralInviter } from "@/lib/referral.functions";
import { fill } from "@/lib/teaser";

export const Route = createFileRoute("/auth")({
  // An invite code (?ref=CODE) is kept on the device until sign-up.
  validateSearch: (s: Record<string, unknown>): { ref?: string } => {
    const ref = refFromSearch(s);
    return ref ? { ref } : {};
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
const PROVIDER_BTN =
  "flex w-full items-center justify-center gap-2.5 rounded-xl border border-foreground/10 bg-foreground/[0.05] py-3 text-sm font-semibold text-foreground transition hover:border-purple-400/40 hover:bg-foreground/[0.09] disabled:opacity-50";

function AuthPage() {
  const { lang, dir } = useI18n();
  const c = authCopy(lang);
  // Apple and GitHub show only once Supabase says they are switched on (null: not known yet).
  const [providers, setProviders] = useState<ProviderState | null>(null);
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
    if (url && key) void fetchProviders(url, key).then(setProviders);
  }, []);
  /** False (with a friendly note) when the provider isn't set up, so no raw error page opens. */
  function providerReady(p: OptionalProvider): boolean {
    if (providers?.[p]) return true;
    toast(c.providerOff(p === "github" ? "GitHub" : "Apple"));
    return false;
  }
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedAccount[]>([]);

  // Signed in already: with auto-login on, go straight in (no question asked).
  // "?add=1" (Add account) stays here to sign in to another account.
  useEffect(() => {
    const adding = new URLSearchParams(window.location.search).has("add");
    setSaved(loadSaved(window.localStorage));
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && autoLoginOn() && !adding) navigate({ to: "/projects", replace: true });
      if (data.session) setSaved((list) => list.filter((a) => a.id !== data.session!.user.id));
    });
  }, [navigate]);

  const strength = passwordStrength(password, email);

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
          navigate({ to: "/projects" });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(c.welcome);
        navigate({ to: "/projects" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : c.failed);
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
    if (error) toast.error(error.message);
    else toast.success(c.resent);
  }

  async function oauth(provider: "google" | "apple", hint?: string) {
    if (provider === "apple" && !providerReady("apple")) return;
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
      toast.error(c.providerFailed(provider === "google" ? "Google" : "Apple"));
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/projects" });
  }

  async function github() {
    if (!providerReady("github")) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: window.location.origin + "/projects" },
    });
    if (error) {
      toast.error(c.providerFailed("GitHub"));
      setLoading(false);
    }
  }

  async function pickSaved(a: SavedAccount) {
    if (a.token) {
      setLoading(true);
      if (await switchAccount(qc, a.id)) {
        window.location.assign("/projects");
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
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="fixed end-4 top-4 z-40">
        <LanguageSwitcher />
      </div>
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
                <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-purple-300/70">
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
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
                  />
                </svg>
                {c.google}
              </button>
              {(providers?.apple || providers?.github) && (
              <div className={`grid gap-2 ${providers.apple && providers.github ? "grid-cols-2" : "grid-cols-1"}`}>
                {providers.apple && (
                <button
                  onClick={() => void oauth("apple")}
                  disabled={loading}
                  className={PROVIDER_BTN}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M16.37 1.43c0 1.14-.42 2.2-1.12 2.98-.84.93-2.2 1.65-3.33 1.56-.14-1.1.42-2.27 1.1-3 .77-.85 2.08-1.5 3.35-1.54zM20.5 17.2c-.55 1.27-.82 1.84-1.53 2.97-1 1.57-2.4 3.53-4.14 3.54-1.55.02-1.95-1-4.05-.99-2.1.01-2.54 1-4.09.99-1.74-.02-3.07-1.78-4.07-3.35C-.18 16.03-.47 10.86 1.3 8.13c1.26-1.94 3.24-3.08 5.1-3.08 1.9 0 3.1 1.04 4.66 1.04 1.52 0 2.45-1.04 4.64-1.04 1.65 0 3.4.9 4.66 2.46-4.1 2.24-3.43 8.09.14 9.69z" />
                  </svg>
                  {c.apple}
                </button>
                )}
                {providers.github && (
                <button onClick={() => void github()} disabled={loading} className={PROVIDER_BTN}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                  </svg>
                  GitHub
                </button>
                )}
              </div>
              )}
            </div>

            <div className="my-4 flex items-center gap-3 text-xs text-foreground/45">
              <div className="h-px flex-1 bg-foreground/10" /> {c.or}{" "}
              <div className="h-px flex-1 bg-foreground/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                type="email"
                autoComplete="email"
                placeholder={c.email}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
              <input
                required
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder={c.password}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT}
                minLength={6}
              />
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
                    className={`mt-1.5 text-xs ${isGuessable(strength) ? "text-amber-300" : "text-foreground/55"}`}
                  >
                    {isGuessable(strength) ? c.guessable : c.strength[strength]}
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

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-4 w-full text-sm text-foreground/55 hover:text-foreground"
            >
              {mode === "signin" ? c.toSignUp : c.toSignIn}
            </button>
          </>
        )}
      </div>
      <CookieBanner lang={lang} dir={dir} />
    </div>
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
