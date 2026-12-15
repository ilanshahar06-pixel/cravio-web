import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { CookieBanner } from "@/components/CookieBanner";
import cravioLogo from "@/assets/cravio-logo.png";
import { CopyrightMark } from "@/components/CopyrightMark";

export const Route = createFileRoute("/auth")({
  head: () => {
    const title = "התחברות · Cravio — יוצרים אפליקציות ומשחקים עם AI";
    const description = "התחברו ל-Cravio ותארו רעיון: אפליקציה, משחק, שיר, סרטון או מצגת, ו-AI בונה אותו בשבילכם תוך שניות.";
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

function AuthPage() {
  const { t, lang, dir } = useI18n();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setSignedInAs(data.session.user.email ?? "");
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin + "/projects" },
        });
        if (error) throw error;
        toast.success(t("נרשמת! בדוק את המייל אם נדרש אימות."));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(t("ברוך הבא 👋"));
        navigate({ to: "/projects" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("משהו השתבש"));
    } finally { setLoading(false); }
  }

  async function handleGoogle() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) { toast.error(t("ההתחברות ל-Google נכשלה")); setLoading(false); return; }
    if (result.redirected) return;
    navigate({ to: "/projects" });
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="fixed top-4 end-4 z-40"><LanguageSwitcher /></div>
      <div className="card-toy w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <img src={cravioLogo} alt="Cravio" width={72} height={72} className="mx-auto h-18 w-18 drop-shadow-[4px_4px_0_rgba(34,20,60,0.25)]" />
          <div className="mt-2 flex items-center justify-center gap-1.5"><span className="font-display font-bold">Cravio</span><CopyrightMark /></div>
          <h1 className="mt-3 text-3xl gradient-text">{mode === "signin" ? t("ברוכים השבים") : t("הצטרפות ל-Cravio")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signin" ? t("מתגעגעים אליכם. נכנסים ומתחילים ליצור.") : t("משאירים אימייל וסיסמה, ותוך שנייה יוצרים.")}
          </p>
        </div>

        {signedInAs !== null && (
          <div className="mb-4 rounded-2xl border border-border bg-cream p-4 text-center">
            <p className="text-sm">{t("אתה כבר מחובר כ-")} <b dir="ltr">{signedInAs}</b></p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => navigate({ to: "/projects" })} className="btn-toy flex-1 animate-gradient text-white" style={{ background: "var(--gradient-primary)" }}>{t("המשך לאפליקציה")}</button>
              <button onClick={async () => { await supabase.auth.signOut(); setSignedInAs(null); }} className="btn-toy flex-1 bg-card">{t("החלף חשבון")}</button>
            </div>
          </div>
        )}

        <button onClick={handleGoogle} disabled={loading} className="btn-toy w-full bg-card">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
          {t("המשך עם Google")}
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> {t("או")} <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input required type="email" placeholder={t("אימייל")} value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-primary" />
          <input required type="password" placeholder={t("סיסמה")} value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-primary" minLength={6} />
          <button disabled={loading} type="submit" className="btn-toy w-full text-white animate-gradient" style={{ background: "var(--gradient-primary)" }}>
            {loading ? t("רגע...") : mode === "signin" ? t("התחברות") : t("יצירת חשבון")}
          </button>
        </form>

        <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground">
          {mode === "signin" ? t("אין עדיין חשבון? הצטרפו") : t("כבר יש חשבון? התחברו")}
        </button>
      </div>
      <CookieBanner lang={lang} dir={dir} />
    </div>
  );
}
