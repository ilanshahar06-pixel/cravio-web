import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createProject, deleteProject, listMyProjects } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { WelcomeOnboarding } from "@/components/WelcomeOnboarding";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import cravioLogo from "@/assets/cravio-logo.png";
import { CopyrightMark } from "@/components/CopyrightMark";
import { TEMPLATES } from "@/lib/templates";
import { cravioConfirm } from "@/components/ConfirmHost";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "היצירות שלי · Cravio" }] }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { t, locale } = useI18n();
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

  const tplMut = useMutation({
    mutationFn: (tp: (typeof TEMPLATES)[number]) => createFn({ data: { name: t(tp.label), code: tp.code } }),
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


  return (
    <div className="min-h-screen">
      <header className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:flex sm:justify-between sm:p-6">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img src={cravioLogo} alt="Cravio" width={40} height={40} className="h-8 w-8 shrink-0 sm:h-10 sm:w-10" />
          <span className="truncate text-xl font-display font-bold sm:text-2xl">Cravio</span>
          <span className="shrink-0"><CopyrightMark /></span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <button onClick={signOut} className="btn-toy bg-cream !px-3 !py-2 text-sm sm:!px-5 sm:text-base">{t("התנתקות")}</button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-display sm:text-4xl">{t("היצירות שלי 🎨")}</h1>
            <p className="text-muted-foreground">{t("בואו נבנה עוד משהו מגניב.")}</p>
          </div>
          <button onClick={() => createMut.mutate()} disabled={createMut.isPending}
            className="btn-toy w-full animate-gradient whitespace-nowrap text-white text-lg sm:w-auto" style={{ background: "var(--gradient-primary)" }}>
            {t("✨ יצירה חדשה")}
          </button>
        </div>

        <section className="mb-8">
          <h2 className="text-xl font-display">{t("🧩 תבניות מוכנות")}</h2>
          <p className="mb-3 text-sm text-muted-foreground">{t("פתיחה בלחיצה אחת — בלי קרדיטים")}</p>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {TEMPLATES.map((tp) => (
              <button key={tp.id} disabled={tplMut.isPending} onClick={() => tplMut.mutate(tp)}
                className="card-toy flex min-w-[110px] shrink-0 flex-col items-center gap-1 p-4 transition hover:-translate-y-1">
                <span className="text-4xl">{tp.emoji}</span>
                <span className="font-display">{t(tp.label)}</span>
              </button>
            ))}
          </div>
        </section>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => (
            <div key={i} className="card-toy h-40 animate-pulse bg-muted" />))}</div>
        ) : projects && projects.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <div key={p.id} className="card-toy group relative overflow-hidden p-5 transition hover:-translate-y-1">
                <Link to="/build/$projectId" params={{ projectId: p.id }} className="block">
                  {p.code ? (
                    <div className="relative mb-3 h-32 overflow-hidden rounded-xl border border-border bg-white">
                      <iframe title={p.name} srcDoc={p.code} sandbox="" loading="lazy" tabIndex={-1}
                        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
                        style={{ width: "400%", height: "400%", transform: "scale(0.25)" }} />
                    </div>
                  ) : (
                    <div className="mb-3 flex h-32 items-center justify-center rounded-xl text-4xl animate-gradient" style={{ background: "var(--gradient-mint)" }}>⚡</div>
                  )}
                  <h3 className="text-lg font-display">{p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name}</h3>
                  <p className="text-xs text-muted-foreground">{t("עודכן")} {new Date(p.updated_at).toLocaleDateString(locale)}</p>
                  <div className="mt-2 flex gap-1 text-xs">
                    {p.is_published && <span className="rounded-full bg-mint px-2 py-0.5 text-white">{t("מפורסם")}</span>}
                    {p.share_permission !== "none" && <span className="rounded-full bg-purple px-2 py-0.5 text-white">{t("משותף")}</span>}
                  </div>
                </Link>
                <button onClick={async () => { if (await cravioConfirm(t("למחוק את הפרויקט?"))) delMut.mutate(p.id); }}
                  className="absolute left-3 top-3 rounded-full bg-card backdrop-blur-xl p-1.5 text-destructive opacity-0 transition group-hover:opacity-100">
                  🗑
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-toy p-12 text-center">
            <div className="text-6xl">🌱</div>
            <p className="mt-4 text-lg">{t("עדיין אין יצירות. בואו נתחיל!")}</p>
          </div>
        )}
      </main>

      {welcomeUser && (
        <WelcomeOnboarding
          userId={welcomeUser}
          onDone={(answers) => {
            setWelcomeUser(null);
            if (answers?.firstIdea?.trim()) {
              toast.success("מעולה! פותח לך יצירה חדשה — הרעיון מחכה בהעתקה 📋");
              navigator.clipboard.writeText(answers.firstIdea).catch(() => {});
              createMut.mutate();
            } else if (answers) {
              toast.success("סבבה! מוכן ליצור 🚀");
            }
          }}
        />
      )}
    </div>
  );
}
