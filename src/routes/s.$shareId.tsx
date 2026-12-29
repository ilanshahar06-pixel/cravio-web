import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FeedbackButton } from "@/components/feedback/CreatorFeedback";
import { useCreationEvents } from "@/hooks/useCreationEvents";
import { ReportButton } from "@/components/ReportDialog";
import { withHeal } from "@/lib/preview-heal";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { getBySharedId, remixProject } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import { useEffect, useMemo, useRef, useState } from "react";
import cravioLogo from "@/assets/cravio-logo.png";
import { showCravioBranding } from "@/lib/pro-gating";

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

  // White-label: a Pro owner's shared page drops "· Cravio" from the tab title.
  useEffect(() => {
    if (data && !showCravioBranding(data.ownerIsPro) && data.name) document.title = data.name;
  }, [data]);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const cloudTarget = useMemo(() => ({ kind: "share" as const, shareId }), [shareId]);
  useCreationEvents(useMemo(() => ({ kind: "share" as const, shareId }), [shareId]), !!data);
  const store = useCreationStorage(frameRef, `share:${shareId}`, data?.id, cloudTarget);

  const remixMut = useMutation({
    mutationFn: () => remixFn({ data: { share_id: shareId } }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : t("שגיאה")),
  });

  if (isLoading)
    return <div className="flex min-h-screen items-center justify-center bg-[#090514] p-12 text-center text-white/80">{t("טוען…")}</div>;
  if (error || !data)
    return <div className="flex min-h-screen items-center justify-center bg-[#090514] p-12 text-center text-white/80">{t("😕 היצירה לא זמינה")}</div>;

  return (
    <div className="flex min-h-screen flex-col bg-[#090514]">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#090514]/80 p-3 backdrop-blur-2xl">
        {/* White-label: no Cravio logo when the owner is Pro (unknown keeps it). */}
        {showCravioBranding(data.ownerIsPro) ? (
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <img src={cravioLogo} alt="Cravio" width={32} height={32} className="h-8 w-8 rounded-full shadow-[0_0_16px_-2px_rgba(168,85,247,0.7)]" />
            <span className="hidden font-display font-bold text-white sm:inline">Cravio</span>
          </Link>
        ) : <span aria-hidden />}
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate font-display text-sm text-white/85">{data.name}</span>
          <LanguageSwitcher />
          <FeedbackButton compact target={{ kind: "share", shareId }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" />
          <ReportButton targetType="share" targetId={shareId} label="" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10" />
          {data.share_permission === "edit" && (
            signedIn ? (
              <button onClick={() => remixMut.mutate()} disabled={remixMut.isPending} className="whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 hover:shadow-[0_0_24px_-4px_rgba(168,85,247,0.85)] disabled:opacity-60">
                {remixMut.isPending ? t("יוצר...") : t("✏ רמיקס לעריכה")}
              </button>
            ) : (
              <Link to="/auth" className="whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 hover:shadow-[0_0_24px_-4px_rgba(168,85,247,0.85)] disabled:opacity-60">{t("התחבר לרמיקס")}</Link>
            )
          )}
        </div>
      </header>
      <div className="flex-1 p-4">
        <iframe ref={frameRef} title="shared" srcDoc={store.ready ? withHeal(withStorage(data.code, `share:${shareId}`, store.seed)) : undefined}
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
          className="h-full min-h-[80vh] w-full rounded-2xl border border-white/10 bg-white shadow-[0_0_40px_-12px_rgba(168,85,247,0.55)]" />
      </div>
    </div>
  );
}
