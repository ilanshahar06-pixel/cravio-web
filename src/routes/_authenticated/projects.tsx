import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createProject, deleteProject, listMyProjects } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { WelcomeOnboarding } from "@/components/WelcomeOnboarding";
import { useI18n } from "@/lib/i18n";
import cravioLogo from "@/assets/cravio-logo.png";
import { CopyrightMark } from "@/components/CopyrightMark";
import { SettingsButton } from "@/components/SettingsModal";
import { cravioConfirm } from "@/components/ConfirmHost";
import { BottomNav } from "@/components/BottomNav";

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
    <div className="min-h-screen flex flex-col pb-24">
      {welcomeUser && (
        <WelcomeOnboarding
          userId={welcomeUser}
          onDone={() => {
            localStorage.setItem(`cravio_onboarded_${welcomeUser}`, "1");
            setWelcomeUser(null);
          }}
        />
      )}
      <header className="border-b border-border/40 backdrop-blur sticky top-0 z-10 bg-background/80">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-black text-lg">
            <img src={cravioLogo} alt="Cravio" className="w-6 h-6 object-contain" />
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Cravio</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/arcade"
              className="text-xs px-2.5 py-1 rounded-md border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary font-bold flex items-center gap-1 transition-all"
            >
              🎮 {t("ארקייד משחקים")}
            </Link>
            <SettingsButton />
            <button
              onClick={signOut}
              className="text-xs text-muted-foreground hover:text-foreground px-2 py-1"
            >
              {t("התנתק")}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black">{t("היצירות שלי")}</h1>
            <p className="text-sm text-muted-foreground">{t("בחר יצירה להמשך עבודה או התחל משהו חדש")}</p>
          </div>
          <button
            onClick={() => createMut.mutate()}
            disabled={createMut.isPending}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 disabled:opacity-50"
          >
            {createMut.isPending ? t("יוצר...") : t("+ יצירה חדשה")}
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">{t("טוען יצירות...")}</div>
        ) : projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                className="group relative border border-border/50 rounded-2xl p-4 bg-card/50 hover:bg-card hover:border-primary/50 transition-all cursor-pointer flex flex-col justify-between min-h-[140px]"
                onClick={() => navigate({ to: "/build/$projectId", params: { projectId: p.id } })}
              >
                <div>
                  <h3 className="font-bold text-base mb-1 group-hover:text-primary transition-colors line-clamp-1">
                    {p.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-3">
                    {p.prompt || t("פרויקט ריק")}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/30 text-[11px] text-muted-foreground">
                  <span>{new Date(p.updated_at).toLocaleDateString(locale)}</span>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      const ok = await cravioConfirm({
                        title: t("למחוק את היצירה?"),
                        description: t("פעולה זו תמחק את היצירה לצמיתות ולא ניתן לשחזר אותה."),
                        confirmLabel: t("מחק לצמיתות"),
                        destructive: true,
                      });
                      if (ok) delMut.mutate(p.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-destructive"
                    title={t("מחק")}
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-border rounded-2xl p-12 text-center">
            <p className="text-muted-foreground mb-4">{t("עדיין אין לך יצירות")}</p>
            <button
              onClick={() => createMut.mutate()}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm"
            >
              {t("צור יצירה ראשונה")}
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
        <CopyrightMark />
      </footer>

      {/* Floating Bottom Nav */}
      <BottomNav />
    </div>
  );
}
