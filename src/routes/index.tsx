import { createFileRoute, Link } from "@tanstack/react-router";
import cravioLogo from "@/assets/cravio-logo.png";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { CopyrightMark } from "@/components/CopyrightMark";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cravio · AI app & game builder" },
      { name: "description", content: "Describe what you want and Cravio builds apps, games and pages instantly." },
      { property: "og:title", content: "Cravio · AI app & game builder" },
      { property: "og:description", content: "Describe what you want and Cravio builds apps, games and pages instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen overflow-hidden">
      {/* floating blobs */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="animate-floaty absolute top-20 left-10 h-24 w-24 rounded-full bg-pink opacity-60 blur-2xl" />
        <div className="animate-floaty absolute top-60 right-16 h-32 w-32 rounded-full bg-purple opacity-50 blur-2xl" style={{ animationDelay: "1.5s" }} />
        <div className="animate-floaty absolute bottom-24 left-1/3 h-28 w-28 rounded-full bg-mint opacity-50 blur-2xl" style={{ animationDelay: "3s" }} />
      </div>

      <header className="mx-auto flex max-w-6xl items-center justify-between p-6">
        <div className="flex items-center gap-2">
          <img src={cravioLogo} alt="Cravio" width={44} height={44} className="h-11 w-11 drop-shadow-[3px_3px_0_rgba(34,20,60,0.25)]" />
          <span className="text-2xl font-display font-bold">Cravio</span>
          <CopyrightMark />
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link to="/auth" className="btn-toy bg-cream">{t("התחברות")}</Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pt-16 pb-24 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-foreground/80 bg-cream px-4 py-1.5 text-sm font-semibold shadow-[3px_3px_0_0_rgba(34,20,60,.9)]">
          <span>🎨</span> {t("תיאור טקסטואלי → אפליקציה מוכנה")}
        </div>
        <h1 className="text-6xl md:text-7xl font-display font-bold leading-tight">
          {t("כתבו מה שבא לכם.")}<br />
          <span className="gradient-text animate-gradient">{t("Cravio בונה.")}</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          {t("אפליקציות, משחקים, עיצובים, עמודים — הכל מתיאור אחד קטן. שתפו עם חברים, פרסמו לעולם, או הורידו לקובץ HTML שנפתח בכל דפדפן.")}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link to="/auth" className="btn-toy animate-glow-pulse animate-gradient text-lg text-white" style={{ background: "var(--gradient-primary)" }}>
            {t("✨ בואו נתחיל")}
          </Link>
          <a href="#how" className="btn-toy bg-cream">{t("איך זה עובד?")}</a>
        </div>

        <div id="how" className="mt-24 grid gap-6 md:grid-cols-3">
          {[
            { emoji: "💭", title: "כותבים בקשה", text: "בבר יצירה מגניב עם קבצים, תמונות ומה שאתם צריכים." },
            { emoji: "🚀", title: "ה-AI בונה", text: "רואים את התוצאה חיה. משנים ומשפרים בפרומפט הבא." },
            { emoji: "🌍", title: "משתפים ומפרסמים", text: "לינק שיתוף עם הרשאות, פרסום ציבורי, או הורדה לקובץ." },
          ].map((c) => (
            <div key={c.title} className="card-toy p-6 text-start">
              <div className="text-4xl">{c.emoji}</div>
              <h3 className="mt-3 text-xl">{t(c.title)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(c.text)}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
