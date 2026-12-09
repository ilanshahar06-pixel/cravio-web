import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createProject, deleteProject, listMyProjects } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { WelcomeOnboarding } from "@/components/WelcomeOnboarding";
import { useI18n } from "@/lib/i18n";
import { CopyrightMark } from "@/components/CopyrightMark";
import { SettingsButton } from "@/components/SettingsModal";
import { cravioConfirm } from "@/components/ConfirmHost";
import { Sparkles, Trash2, Home, LayoutGrid, MessageCircle, Gamepad2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "היצירות שלי · Cravio" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { t, locale, lang, dir } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listMyProjects);
  const createFn = useServerFn(createProject);
  const deleteFn = useServerFn(deleteProject);

  const { data: projects, isLoading } = useQuery({ queryKey: ["projects"], queryFn: () => listFn() });

  const [welcomeUser, setWelcomeUser] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (!u) return;
      if (!localStorage.getItem(`cravio_onboarded_${u.id}`)) setWelcomeUser(u.id);
    });
  }, []);

  const createMut = useMutation({
    mutationFn: () => createFn({ data: {} }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : t("יצירה נכשלה")),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); toast.success(t("נמחק")); },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const navLabels: Record<string, { home: string; projects: string; advisory: string; arcade: string }> = {
    he: { home: "בית", projects: "יצירות", advisory: "ייעוץ", arcade: "ארקייד" },
    en: { home: "Home", projects: "Creations", advisory: "Advisory", arcade: "Arcade" },
    ar: { home: "الרئيسية", projects: "إبداعاتי", advisory: "استشارة", arcade: "أركيد" },
    ru: { home: "Главная", projects: "Проекты", advisory: "Советник", arcade: "Аркада" },
    es: { home: "Inicio", projects: "Creaciones", advisory: "Asesor", arcade: "Arcade" },
  };
  const labels = navLabels[lang] || navLabels.he;

  const navItems = [
    { id: "home", label: labels.home, icon: Home },
    { id: "projects", label: labels.projects, icon: LayoutGrid },
    { id: "advisory", label: labels.advisory, icon: MessageCircle },
    { id: "arcade", label: labels.arcade, icon: Gamepad2 },
  ] as const;

  return (
    <div dir={dir} lang={lang} className="min-h-screen bg-[#07050d] text-foreground relative overflow-hidden pb-28">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-purple-600/15 blur-[100px]" />
        <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-fuchsia-600/10 blur-[100px]" />
      </div>

      {/* Header - clean without top arcade button */}
      <header className="relative z-10 max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-500 via-fuchsia-500 to-indigo-500 flex items-center justify-center shadow-[0_0_16px_rgba(168,85,247,0.6)]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white font-display">Cravio</span>
        </Link>
        <div className="flex items-center gap-2">
          <SettingsButton />
          <button
            onClick={signOut}
            className="text-xs font-medium px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white transition-colors"
          >
            {t("התנתקות")}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 pt-4 pb-12">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1 font-display">
            {t("היצירות שלי 🎨")}
          </h1>
          <p className="text-sm text-white/60">
            {t("בואו נבנה עוד משהו מגניב.")}
          </p>
        </div>

        {/* Big Glow Button */}
        <button
          onClick={() => createMut.mutate()}
          disabled={createMut.isPending}
          className="w-full mb-8 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400 hover:opacity-95 text-white font-bold text-base shadow-[0_0_30px_rgba(168,85,247,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Sparkles className="w-5 h-5" />
          {createMut.isPending ? t("יוצר...") : t("✨ יצירה חדשה")}
        </button>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-white/[0.03] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate({ to: "/build/$projectId", params: { projectId: p.id } })}
                className="group relative cursor-pointer rounded-2xl border border-white/10 bg-[#120d1f]/70 hover:bg-[#120d1f]/95 p-4 transition-all duration-300 hover:border-purple-500/40 hover:shadow-[0_8px_30px_rgba(124,58,237,0.3)] backdrop-blur-xl flex flex-col justify-between"
              >
                {/* Live Preview Screen */}
                {p.code ? (
                  <div className="relative mb-3 h-36 overflow-hidden rounded-xl border border-white/10 bg-white shadow-inner">
                    <iframe
                      title={p.name}
                      srcDoc={p.code}
                      sandbox=""
                      loading="lazy"
                      tabIndex={-1}
                      className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
                      style={{ width: "400%", height: "400%", transform: "scale(0.25)" }}
                    />
                  </div>
                ) : (
                  <div className="mb-3 flex h-36 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/20 text-3xl">
                    ⚡
                  </div>
                )}

                <div>
                  <h3 className="font-bold text-base text-white mb-1 group-hover:text-purple-300 transition-colors line-clamp-1">
                    {p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name}
                  </h3>
                  <p className="text-xs text-white/50 mb-3">
                    {t("עודכן")} {new Date(p.updated_at).toLocaleDateString(locale)}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-white/40">
                  <div className="flex gap-1.5">
                    {p.is_published && (
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 text-[10px]">
                        {t("מפורסם")}
                      </span>
                    )}
                    {p.share_permission !== "none" && (
                      <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-2 py-0.5 text-purple-300 text-[10px]">
                        {t("משותף")}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (await cravioConfirm(t("למחוק את הפרויקט?"))) delMut.mutate(p.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10"
                    title={t("מחק")}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center bg-white/[0.01]">
            <div className="text-5xl mb-3">🌱</div>
            <p className="text-white/60 text-base mb-4">{t("עדיין אין יצירות. בואו נתחיל!")}</p>
            <button
              onClick={() => createMut.mutate()}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm"
            >
              {t("צור יצירה ראשונה")}
            </button>
          </div>
        )}
      </main>

      {welcomeUser && (
        <WelcomeOnboarding
          userId={welcomeUser}
          onDone={() => setWelcomeUser(null)}
        />
      )}

      {/* Floating Bottom Nav - Exactly like Home Screen */}
      <nav className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4" aria-label={labels.projects}>
        <div className="home-glass home-bottom-nav flex items-center gap-1 rounded-full bg-popover/80 p-1.5 backdrop-blur-2xl border border-white/10 shadow-[0_12px_40px_-10px_rgba(124,58,237,0.55)]">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === "home") { navigate({ to: "/" }); return; }
                if (id === "arcade") { navigate({ to: "/arcade" }); return; }
                if (id === "advisory") { toast(t("ייעוץ פעיל בתוך סביבת הבנייה")); return; }
              }}
              aria-current={id === "projects" ? "page" : undefined}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                id === "projects"
                  ? "home-send text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span className={id === "projects" ? "inline" : "hidden sm:inline"}>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-white/40">
        <CopyrightMark />
      </footer>
    </div>
  );
}
