import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { getBySharedId, remixProject } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import cravioLogo from "@/assets/cravio-logo.png";

export const Route = createFileRoute("/s/$shareId")({
  head: () => ({
    meta: [
      { title: "יצירה משותפת · Cravio" },
      { name: "description", content: "יצירה שנבנתה ושותפה ב-Cravio." },
      { property: "og:title", content: "יצירה משותפת · Cravio" },
      { property: "og:description", content: "יצירה שנבנתה ושותפה ב-Cravio." },
    ],
    links: [{ rel: "icon", href: "/favicon.png", type: "image/png" }],
  }),
  component: SharedView,
});

function SharedView() {
  const { t } = useI18n();
  const { shareId } = Route.useParams();
  const navigate = useNavigate();
  const getFn = useServerFn(getBySharedId);
  const remixFn = useServerFn(remixProject);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ["share", shareId],
    queryFn: () => getFn({ data: { share_id: shareId } }),
  });

  const remixMut = useMutation({
    mutationFn: () => remixFn({ data: { share_id: shareId } }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : t("שגיאה")),
  });

  if (isLoading) return <div className="p-12 text-center">{t("טוען…")}</div>;
  if (error || !data) return <div className="p-12 text-center">{t("😕 היצירה לא זמינה")}</div>;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b-2 border-foreground/80 bg-white/80 p-3 backdrop-blur">
        <Link to="/" className="flex items-center gap-2">
          <img src={cravioLogo} alt="Cravio" width={32} height={32} className="h-8 w-8" />
          <span className="font-display font-bold">Cravio</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-sm font-display">{data.name}</span>
          <LanguageSwitcher />
          {data.share_permission === "edit" && (
            signedIn ? (
              <button onClick={() => remixMut.mutate()} disabled={remixMut.isPending} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm">
                {remixMut.isPending ? t("יוצר...") : t("✏ רמיקס לעריכה")}
              </button>
            ) : (
              <Link to="/auth" className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{t("התחבר לרמיקס")}</Link>
            )
          )}
        </div>
      </header>
      <div className="flex-1 p-4">
        <iframe title="shared" srcDoc={data.code}
          sandbox="allow-scripts allow-forms allow-modals allow-popups"
          className="h-full min-h-[80vh] w-full rounded-2xl border-2 border-foreground/80 bg-white shadow-[6px_6px_0_0_rgba(34,20,60,.9)]" />
      </div>
    </div>
  );
}
