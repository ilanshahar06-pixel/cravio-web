import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FeedbackButton } from "@/components/feedback/CreatorFeedback";
import { BoltWatermark } from "@/components/brand/CravioBolt";
import { useCreationEvents } from "@/hooks/useCreationEvents";
import { ReportButton } from "@/components/ReportDialog";
import { withHeal } from "@/lib/preview-heal";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSharedCreation, getShareMeta, remixProject } from "@/lib/projects.functions";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Gamepad2, Home, Maximize2, Minimize2, RotateCw, SearchX, WifiOff } from "lucide-react";
import cravioLogo from "@/assets/cravio-logo.png";
import { showCravioBranding } from "@/lib/pro-gating";
import { DEFAULT_OG_IMAGE } from "@/lib/share-page";
import { SHARE_VIEW_COPY, shareMetaFor } from "@/lib/share-view";

// /s/<id>: a creation shared by link. A catch-all route, so old ids that contain "/" still open.
export const Route = createFileRoute("/s/$")({
  // On the server too, so WhatsApp and other link previews see this creation's name and picture.
  loader: async ({ params }) => {
    try {
      return await getShareMeta({ data: { share_id: params._splat ?? "" } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData }) => {
    const m = shareMetaFor(loaderData ?? null, DEFAULT_OG_IMAGE);
    return {
      meta: [
        { title: m.title },
        { name: "description", content: m.description },
        { property: "og:title", content: m.title },
        { property: "og:description", content: m.description },
        { property: "og:type", content: "website" },
        { property: "og:image", content: m.image },
        { property: "og:image:alt", content: m.title },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: m.title },
        { name: "twitter:description", content: m.description },
        { name: "twitter:image", content: m.image },
      ],
      links: [{ rel: "icon", href: "/favicon.png", type: "image/png" }],
    };
  },
  component: SharedView,
});

function Notice({ icon, title, body, children }: { icon: ReactNode; title: string; body: string; children: ReactNode }) {
  const { dir } = useI18n();
  return (
    <div dir={dir} className="flex min-h-[100dvh] items-center justify-center bg-[#090514] p-6 text-white">
      <div role="status" className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-center shadow-[0_0_40px_-12px_rgba(168,85,247,0.55)]">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-purple-500/15 text-purple-200">{icon}</div>
        <h1 className="mt-4 font-display text-xl font-bold">{title}</h1>
        <p className="mt-1.5 text-sm text-white/65">{body}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </div>
  );
}

const btn = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition";

function SharedView() {
  const { t, lang } = useI18n();
  const c = SHARE_VIEW_COPY[lang] ?? SHARE_VIEW_COPY.en;
  const { _splat } = Route.useParams();
  const linkId = _splat ?? "";
  const navigate = useNavigate();
  const getFn = useServerFn(getSharedCreation);
  const remixFn = useServerFn(remixProject);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
  }, []);

  // A missing creation is an answer, not an error: shown at once, never retried.
  const q = useQuery({
    queryKey: ["share", linkId],
    queryFn: () => getFn({ data: { share_id: linkId } }),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const data = q.data?.found ? q.data : null;
  const shareId = data?.shareId ?? linkId;

  // White-label: a Pro owner's shared page drops "· Cravio" from the tab title.
  useEffect(() => {
    if (data && !showCravioBranding(data.whiteLabel) && data.name) document.title = data.name;
  }, [data]);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cloudTarget = useMemo(() => ({ kind: "share" as const, shareId }), [shareId]);
  useCreationEvents(useMemo(() => ({ kind: "share" as const, shareId }), [shareId]), !!data);
  const store = useCreationStorage(frameRef, `share:${shareId}`, data?.id, cloudTarget);

  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void stageRef.current?.requestFullscreen?.().catch(() => toast(c.noFullscreen));
  }

  const remixMut = useMutation({
    mutationFn: () => remixFn({ data: { share_id: shareId } }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : t("שגיאה")),
  });

  if (q.isPending)
    return <div role="status" className="flex min-h-[100dvh] items-center justify-center bg-[#090514] p-12 text-center text-white/80">{c.loading}</div>;
  if (q.isError)
    return (
      <Notice icon={<WifiOff className="h-6 w-6" />} title={c.networkTitle} body={c.networkBody}>
        <button type="button" onClick={() => void q.refetch()} disabled={q.isFetching} className={`${btn} bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-60`}>
          <RotateCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} /> {c.retry}
        </button>
      </Notice>
    );
  if (!data)
    return (
      <Notice icon={<SearchX className="h-6 w-6" />} title={c.notFoundTitle} body={c.notFoundBody}>
        <Link to="/arcade" className={`${btn} bg-purple-600 text-white hover:bg-purple-500`}><Gamepad2 className="h-4 w-4" /> {c.toArcade}</Link>
        <Link to="/" className={`${btn} border border-white/15 text-white/85 hover:bg-white/10`}><Home className="h-4 w-4" /> {c.toHome}</Link>
      </Notice>
    );

  return (
    // Exactly the screen: the creation fills all the height under the bar and the page never scrolls.
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#090514]">
      <header className="z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#090514]/80 p-3 backdrop-blur-2xl">
        {/* White-label: no Cravio logo when the owner is Pro (unknown keeps it). */}
        {showCravioBranding(data.whiteLabel) ? (
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <img src={cravioLogo} alt="Cravio" width={32} height={32} className="h-8 w-8 rounded-full shadow-[0_0_16px_-2px_rgba(168,85,247,0.7)]" />
            <span className="hidden font-display font-bold text-white sm:inline">Cravio</span>
          </Link>
        ) : <span aria-hidden />}
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate font-display text-sm text-white/85" dir="auto">{data.name}</span>
          <LanguageSwitcher />
          <button type="button" onClick={toggleFull} aria-label={full ? c.exitFullscreen : c.fullscreen} title={full ? c.exitFullscreen : c.fullscreen} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <FeedbackButton compact target={{ kind: "share", shareId }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" />
          <ReportButton targetType="share" targetId={shareId} label="" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10" />
          {data.share_permission === "edit" && (
            signedIn === null ? (
              <span aria-hidden className="h-8 w-28 animate-pulse rounded-full bg-white/10" />
            ) : signedIn ? (
              <button onClick={() => remixMut.mutate()} disabled={remixMut.isPending} className="whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 hover:shadow-[0_0_24px_-4px_rgba(168,85,247,0.85)] disabled:opacity-60">
                {remixMut.isPending ? t("יוצר...") : t("✏ רמיקס לעריכה")}
              </button>
            ) : (
              <Link to="/auth" className="whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 hover:shadow-[0_0_24px_-4px_rgba(168,85,247,0.85)] disabled:opacity-60">{t("התחבר לרמיקס")}</Link>
            )
          )}
        </div>
      </header>
      <div ref={stageRef} className="relative min-h-0 flex-1 bg-[#090514] p-2 sm:p-4">
        <iframe ref={frameRef} title="shared" srcDoc={store.ready ? withHeal(withStorage(data.code, `share:${shareId}`, store.seed)) : undefined}
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
          className="block h-full w-full rounded-2xl border border-white/10 bg-white shadow-[0_0_40px_-12px_rgba(168,85,247,0.55)]" />
        {showCravioBranding(data.whiteLabel) && <BoltWatermark tone="dark" className="bottom-4 end-4 sm:bottom-6 sm:end-6" />}
      </div>
    </div>
  );
}
