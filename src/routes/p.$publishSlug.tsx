import { useEffect, useMemo, useRef, useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import { BoltWatermark } from "@/components/brand/CravioBolt";
import { publishedChrome } from "@/lib/published-layout";
import { getViewCount } from "@/lib/analytics/creation-stats.functions";
import { FeedbackButton } from "@/components/feedback/CreatorFeedback";
import { useCreationEvents } from "@/hooks/useCreationEvents";
import { normalizeChallengeCode } from "@/lib/arcade/score-challenge";
import { readScoreMessage } from "@/lib/arcade/personal-scores";
import { ChallengeBanner, ChallengeFriendButton } from "@/components/arcade/ScoreChallenge";
import { withHeal } from "@/lib/preview-heal";
import { withStorage } from "@/lib/creation-storage";
import { useCreationStorage } from "@/hooks/useCreationStorage";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  BellPlus,
  Check,
  Copy,
  Eye,
  Gamepad2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Maximize,
  Minimize,
  Repeat2,
  Send,
  Share2,
  Flag,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getByPublishSlug, remixPublished } from "@/lib/projects.functions";
import { startGameRun } from "@/lib/arcade/game-runs.functions";
import { submitGameScore } from "@/lib/arcade/social.functions";
import { ReportDialog } from "@/components/ReportDialog";
import { REPORT_COPY } from "@/lib/reports";
import { communityCopy } from "@/lib/community/copy";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { shareUrl } from "@/lib/share-links";
import { readUiPrefs } from "@/lib/ui-prefs";
import { compactCount, ogImageFor, shareMessage, sharePageCopy, withMuteHook } from "@/lib/share-page";
import { canFollow, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { supabase } from "@/integrations/supabase/client";
import { FollowButton, ShareSheet } from "@/components/ShareSheet";
import { ProjectCardMenu } from "@/components/ProjectCardMenu";
import { DeepSpecsSheet } from "@/components/prestige/Prestige";
import { LikeButton } from "@/components/prestige/Prestige";
import { recordPlay } from "@/lib/prestige/prestige.functions";
import { InstallBanner } from "@/components/native/InstallBanner";
import { THEME } from "@/lib/native-export/android";
import { isRoomCode } from "@/lib/tools/room";
import { useRoomRelay } from "@/components/tools/useRoomRelay";
import cravioLogo from "@/assets/cravio-logo.png";
import { showCravioBranding } from "@/lib/pro-gating";
import { TeaserView } from "@/components/teaser/TeaserView";

const DEFAULT_TITLE = "Cravio · Made with AI";
const SHARE_DESCRIPTION =
  "Play and experience this app built instantly with AI on Cravio. Create your own for free ⚡";

export const Route = createFileRoute("/p/$publishSlug")({
  validateSearch: (s: Record<string, unknown>): { app?: 1; room?: string; challenge?: string } => {
    const code = normalizeChallengeCode(s.challenge);
    return {
      ...(s.app === 1 || s.app === "1" ? { app: 1 as const } : {}),
      ...(isRoomCode(s.room) ? { room: s.room } : {}),
      ...(code ? { challenge: code } : {}),
    };
  },
  // Loaded on the server too, so link previews (WhatsApp, social apps) see the creation's name.
  loader: async ({ params }) => {
    try {
      return await getByPublishSlug({ data: { slug: params.publishSlug } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData, params }) => {
    const name = loaderData?.name?.trim();
    // White-label: a Pro owner's page carries no Cravio name (unknown keeps it).
    const branded = showCravioBranding(loaderData?.whiteLabel);
    const title = name ? (branded ? `${name} · Cravio` : name) : DEFAULT_TITLE;
    const description = loaderData?.tagline?.trim() || SHARE_DESCRIPTION;
    const slug = encodeURIComponent(params.publishSlug);
    const image = ogImageFor(loaderData?.cover);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "theme-color", content: THEME },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
        { name: "apple-mobile-web-app-title", content: name || "Cravio" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:image", content: image },
        { property: "og:image:alt", content: title },
        ...(branded ? [{ property: "og:site_name", content: "Cravio" }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
      links: [
        { rel: "icon", href: "/favicon.png", type: "image/png" },
        ...(loaderData
          ? [
              { rel: "manifest", href: `/api/manifest/${slug}` },
              { rel: "apple-touch-icon", href: `/api/app-icon/${slug}?size=180` },
            ]
          : []),
      ],
    };
  },
  component: PublishedView,
});


/** A random id kept on this device, so one viewer counts as one play per week. */
function deviceId(): string {
  const key = "cravio.device";
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "anon-" + navigator.userAgent.length.toString(36).padStart(6, "0");
  }
}

/** The latest score a game here reports ({ type: "cravio:score", score }), with a run counter. */
function useFrameScore(frame: React.RefObject<HTMLIFrameElement | null>, gameKey: string) {
  const [last, setLast] = useState<{ score: number; run: number; gameRunId: string | null }>({ score: 0, run: 0, gameRunId: null });
  const startFn = useServerFn(startGameRun);
  const submitFn = useServerFn(submitGameScore);
  const runRef = useRef<string | null>(null);
  useEffect(() => {
    if (!gameKey) return;
    const onMessage = (e: MessageEvent) => {
      if (!frame.current?.contentWindow || e.source !== frame.current.contentWindow || e.origin !== "null") return;
      if ((e.data as { type?: unknown })?.type === "cravio:run-start") {
        runRef.current = null;
        void startFn({ data: { game: gameKey } }).then((r) => { runRef.current = r.runId; }).catch(() => {});
        return;
      }
      const score = readScoreMessage(e.data);
      if (score === null) return;
      const gameRunId = runRef.current;
      runRef.current = null;
      setLast((p) => ({ score, run: p.run + 1, gameRunId }));
      if (score > 0 && gameRunId) void submitFn({ data: { game: gameKey, score, runId: gameRunId } }).catch(() => {});
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, gameKey, startFn, submitFn]);
  return last;
}

/** Counts a play once the creation has been open for a few seconds (a quick bounce is not a play). */
function usePlayCounter(slug: string) {
  const playFn = useServerFn(recordPlay);
  useEffect(() => {
    const t = setTimeout(() => {
      playFn({ data: { slug, deviceId: deviceId() } }).catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [slug, playFn]);
}

function PublishedView() {
  const { lang, dir, locale } = useI18n();
  const c = GROWTH_COPY[lang];
  const data = Route.useLoaderData();
  const { app, room, challenge } = Route.useSearch();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const { publishSlug } = Route.useParams();
  useRoomRelay(frameRef, publishSlug, room);
  const cloudTarget = useMemo(() => ({ kind: "publish" as const, slug: publishSlug }), [publishSlug]);
  const store = useCreationStorage(frameRef, `pub:${publishSlug}`, data?.id, cloudTarget);
  usePlayCounter(publishSlug);
  useCreationEvents(useMemo(() => ({ kind: "publish" as const, slug: publishSlug }), [publishSlug]), !!data && !data.teaser);
  const lastScore = useFrameScore(frameRef, data?.id ? `project:${data.id}` : "");
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const reportLabel = REPORT_COPY[lang].title;
  const [specsOpen, setSpecsOpen] = useState(false);
  const navigate = useNavigate();
  const player = usePlayerControls(frameRef);
  const branded = showCravioBranding(data?.whiteLabel);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090514] p-12 text-center text-white/80">
        {c.unavailable}
      </div>
    );
  }

  const frame = (
    <iframe
      ref={frameRef}
      title={data.name}
      srcDoc={store.ready ? withMuteHook(withHeal(withStorage(data.code, `pub:${publishSlug}`, store.seed))) : undefined}
      onLoad={player.onFrameLoad}
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
      allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope"
      className="h-full w-full border-0 bg-[#090514]"
    />
  );

  // A teaser: trailer or a 15-second demo with the launch list, in place of the full game.
  if (data.teaser) {
    return (
      <div className="fixed inset-0 overflow-hidden bg-[#090514] text-white" dir={dir}>
        <header className={`absolute inset-x-2 top-2 z-20 mx-auto flex max-w-5xl items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0716]/70 p-1.5 ps-2 backdrop-blur-2xl`} style={{ marginTop: "env(safe-area-inset-top)" }}>
          <ExitButton />
          {branded && (
            <Link to="/" className="shrink-0" aria-label="Cravio">
              <img src={cravioLogo} alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-full shadow-[0_0_14px_-2px_rgba(168,85,247,.8)]" />
            </Link>
          )}
          <div className="min-w-0 flex-1 overflow-hidden px-1 leading-tight">
            <p className="truncate font-display text-sm font-bold" dir="auto">{data.name}</p>
            <Link to="/creator/$creatorId" params={{ creatorId: data.creator.id }} className="block truncate text-[11px] font-semibold text-cyan-200 hover:underline">
              {c.by} {data.creator.name}
            </Link>
          </div>
          <FollowButton creator={data.creator} small />
        </header>
        <div className="absolute inset-x-0 bottom-0 top-14" style={{ top: "calc(env(safe-area-inset-top) + 3.5rem)" }}>
          <TeaserView
            slug={publishSlug}
            name={data.name}
            creatorId={data.creator.id}
            media={data.teaser.media}
            date={data.teaser.date}
            frame={(onLoad, ref) => (
              <iframe
                ref={ref}
                title={data.name}
                srcDoc={withHeal(withStorage(data.code, "teaser", {}))}
                onLoad={onLoad}
                sandbox="allow-scripts allow-forms allow-modals"
                allow="autoplay; fullscreen; gamepad"
                className="h-full w-full border-0 bg-[#090514]"
              />
            )}
          />
          {branded && <BoltWatermark />}
        </div>
      </div>
    );
  }

  // Only a game installed as its own app (its start address has ?app=1): the creation alone, full
  // screen. Cravio itself installed as an app keeps the bar and Exit (there is no browser Back).
  const chrome = publishedChrome({ app, immersive: player.immersive, collapsed: player.collapsed });
  if (chrome.fullScreenOnly) {
    return <div className="fixed inset-0 bg-[#090514]">{frame}{branded && <BoltWatermark />}</div>;
  }

  const iconUrl = `/api/app-icon/${encodeURIComponent(publishSlug)}?size=192`;
  const sp = sharePageCopy(lang);
  const glass =
    "border border-white/10 bg-[#0b0716]/70 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl";
  const iconBtn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white";
  const showHud = chrome.hud;

  return (
    // A column: top bar, the creation, then (phones) the bottom bar. The bars sit outside the
    // creation, so they never cover its score or its own buttons (like "Fire" at the bottom);
    // with the bar folded away or in full screen the creation fills the whole screen.
    <div ref={player.rootRef} className="fixed inset-0 flex flex-col overflow-hidden bg-[#090514] text-white" dir={dir}>

      {(challenge || lastScore.score > 0) && !player.immersive && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          {challenge && (
            <div className="pointer-events-auto">
              <ChallengeBanner code={challenge} score={lastScore.run ? lastScore.score : null} runId={lastScore.run} gameRunId={lastScore.gameRunId} />
            </div>
          )}
          {lastScore.score > 0 && (
            <div className="pointer-events-auto">
              <ChallengeFriendButton game={{ kind: "published", slug: publishSlug }} gameName={data.name} score={lastScore.score} gameRunId={lastScore.gameRunId} />
            </div>
          )}
        </div>
      )}

      {showHud && (
        <div className="relative z-20 shrink-0 px-2 pt-2" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <header
          className={`mx-auto flex min-w-0 max-w-5xl items-center gap-1.5 rounded-2xl p-1.5 ps-2 ${glass}`}
        >
          <ExitButton />
          {branded && (
            <Link to="/" className="shrink-0" aria-label="Cravio">
              <img
                src={cravioLogo}
                alt=""
                width={30}
                height={30}
                className="h-[30px] w-[30px] rounded-full shadow-[0_0_14px_-2px_rgba(168,85,247,.8)]"
              />
            </Link>
          )}
          <div className="min-w-0 flex-1 px-1 leading-tight">
            <p className="truncate font-display text-sm font-bold">{data.name}</p>
            <p className="flex min-w-0 items-center gap-1 text-[11px] text-white/60">
              <span className="shrink-0">{c.by}</span>
              <Link
                to="/creator/$creatorId"
                params={{ creatorId: data.creator.id }}
                className="truncate font-semibold text-cyan-200 hover:underline"
              >
                {data.creator.name}
              </Link>
              {data.creator.verified && <BadgeCheck size={12} className="shrink-0 text-cyan-300" />}
            </p>
          </div>
          <FollowButton creator={data.creator} small iconOnlyMobile />
          <div className="hidden items-center gap-1.5 lg:flex">
            <ViewsPill slug={publishSlug} locale={locale} label={sp.views} />
            <LikeButton slug={publishSlug} />
            <RemixButton slug={publishSlug} locked={data.remixLocked} compact />
            <button onClick={() => setShareOpen(true)} aria-label={c.share} title={c.share} className={iconBtn}>
              <Share2 size={17} />
            </button>
            <button onClick={() => setReportOpen(true)} aria-label={reportLabel} title={reportLabel} className={iconBtn}>
              <Flag size={16} />
            </button>
          </div>
          <span aria-hidden className="mx-0.5 hidden h-6 w-px bg-white/10 sm:block" />
          <button
            onClick={player.toggleMute}
            aria-pressed={player.muted}
            aria-label={player.muted ? sp.unmute : sp.mute}
            title={player.muted ? sp.unmute : sp.mute}
            className={iconBtn}
          >
            {player.muted ? <VolumeX size={17} className="text-pink-300" /> : <Volume2 size={17} />}
          </button>
          {/* Phones: full screen is in the ••• menu, so the bar stays uncrowded. */}
          <button
            onClick={player.toggleFullscreen}
            aria-label={player.fullscreen ? sp.exitFullscreen : sp.fullscreen}
            title={player.fullscreen ? sp.exitFullscreen : sp.fullscreen}
            className={`${iconBtn} max-sm:hidden`}
          >
            {player.fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
          <FeedbackButton compact target={{ kind: "publish", slug: publishSlug }} creatorId={data.creator.id} className={`${iconBtn} max-sm:hidden`} />
          <span className="text-white">
            <ProjectCardMenu
              project={{ id: data.id, name: data.name, is_published: true, publish_slug: publishSlug, cover_url: data.cover }}
              ownerId={data.creator.id}
              displayName={data.name}
              onShare={() => setShareOpen(true)}
              onSpecs={() => setSpecsOpen(true)}
              onOpenFull={player.toggleFullscreen}
              onDeleted={() => void navigate({ to: "/arcade" })}
            />
          </span>
          <button
            onClick={() => player.setCollapsed(true)}
            aria-label={sp.dismiss}
            title={sp.dismiss}
            className={iconBtn}
          >
            <ChevronUp size={17} />
          </button>
        </header>
        </div>
      )}

      <div className="relative min-h-0 flex-1">{frame}{branded && <BoltWatermark />}</div>

      {/* Folded away or in immersive mode: one small handle brings everything back. */}
      {!showHud && (
        <div className="absolute start-2 top-2 z-20" style={{ marginTop: "env(safe-area-inset-top)" }}>
          <ExitButton floating />
        </div>
      )}
      {!showHud && (
        <div className="absolute end-2 top-2 z-20 flex gap-1.5" style={{ marginTop: "env(safe-area-inset-top)" }}>
          <button
            onClick={player.toggleMute}
            aria-label={player.muted ? sp.unmute : sp.mute}
            className={`grid h-9 w-9 place-items-center rounded-full ${glass}`}
          >
            {player.muted ? <VolumeX size={16} className="text-pink-300" /> : <Volume2 size={16} />}
          </button>
          <button
            onClick={() => (player.immersive ? player.toggleFullscreen() : player.setCollapsed(false))}
            aria-label={player.immersive ? sp.exitFullscreen : sp.more}
            className={`grid h-9 w-9 place-items-center rounded-full ${glass}`}
          >
            {player.immersive ? <Minimize size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      )}

      {branded && !player.immersive && <MadeWithBanner />}

      {/* Phones and tablets: like, views, remix and share in a bar under the creation. */}
      {showHud && (
        <div className="relative z-20 shrink-0 px-2 pb-2 pt-1.5 lg:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
        <div className={`flex w-full min-w-0 items-center justify-between gap-1.5 overflow-hidden rounded-full p-1.5 ${glass}`}>
          <ViewsPill slug={publishSlug} locale={locale} label={sp.views} />
          <LikeButton slug={publishSlug} />
          <RemixButton slug={publishSlug} locked={data.remixLocked} compact />
          <button onClick={() => setShareOpen(true)} aria-label={c.share} className={iconBtn}>
            <Share2 size={17} />
          </button>
          <button onClick={() => setReportOpen(true)} aria-label={reportLabel} className={iconBtn}>
            <Flag size={16} />
          </button>
        </div>
        </div>
      )}
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="publish" targetId={publishSlug} />

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        url={`${SITE_ORIGIN}/p/${publishSlug}`}
        name={data.name}
        creator={data.creator}
        brand={branded}
      />

      <DeepSpecsSheet id={specsOpen ? data.id : null} onClose={() => setSpecsOpen(false)} onCreator={(id) => void navigate({ to: "/creator/$creatorId", params: { creatorId: id } })} />
      <InstallBanner slug={publishSlug} name={data.name} iconUrl={iconUrl} />
    </div>
  );
}

/**
 * Mute, full screen and the HUD's folded state. Full screen uses the Fullscreen API on the whole
 * page (so the controls stay); where it is missing (iPhone Safari) the page goes "immersive":
 * every control hides except one small way back.
 */
function usePlayerControls(frameRef: React.RefObject<HTMLIFrameElement | null>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(false);
  // Settings → "Mute arcade sounds": published games start silent too (after hydration).
  useEffect(() => { if (readUiPrefs().arcadeMute) setMuted(true); }, []);
  const [fullscreen, setFullscreen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const post = (m: boolean) =>
    frameRef.current?.contentWindow?.postMessage({ type: "cravio:mute", muted: m }, "*");
  // The frame often loads before the page is interactive, so hand it the keyboard here too.
  useEffect(() => {
    const t = setTimeout(() => {
      if (document.activeElement === document.body) frameRef.current?.focus();
    }, 300);
    return () => clearTimeout(t);
  }, [frameRef]);
  useEffect(() => {
    const on = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  return {
    rootRef,
    muted,
    fullscreen: fullscreen || immersive,
    immersive,
    collapsed,
    setCollapsed,
    toggleMute: () =>
      setMuted((m) => {
        post(!m);
        return !m;
      }),
    toggleFullscreen: () => {
      if (immersive) return setImmersive(false);
      if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
      const el = rootRef.current;
      if (el?.requestFullscreen && document.fullscreenEnabled) {
        el.requestFullscreen().catch(() => setImmersive(true));
      } else setImmersive(true);
    },
    // A fresh load starts with sound; keep it muted if it was, and hand the keyboard to the game.
    onFrameLoad: () => {
      if (muted) post(true);
      frameRef.current?.focus();
    },
  };
}

/** This creation's views (every device once per day), hidden until the database has them. */
function ViewsPill({ slug, locale, label }: { slug: string; locale: string; label: string }) {
  const viewsFn = useServerFn(getViewCount);
  const { data } = useQuery({
    queryKey: ["views", slug],
    queryFn: () => viewsFn({ data: { slug } }),
    staleTime: 60_000,
  });
  if (!data) return null;
  return (
    <span
      title={`${data.count.toLocaleString(locale)} ${label}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80"
    >
      <Eye className="h-3.5 w-3.5 text-cyan-300" aria-hidden />
      {compactCount(data.count, locale)}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** "Built in 30 seconds with Cravio AI": slides in after a few seconds, and stays closed once closed. */
function MadeWithBanner() {
  const { lang, dir } = useI18n();
  const sp = sharePageCopy(lang);
  const key = "cravio:made-with-dismissed";
  const [show, setShow] = useState(false);
  useEffect(() => {
    let closed = false;
    try {
      closed = sessionStorage.getItem(key) === "1";
    } catch {
      /* ignore */
    }
    if (closed) return;
    const t = setTimeout(() => setShow(true), 5000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  const close = () => {
    setShow(false);
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
  };
  return (
    <div
      dir={dir}
      role="complementary"
      // In the page's column under the creation (not over it), so it never hides the game's buttons.
      className="animate-in fade-in slide-in-from-bottom-4 relative z-30 mx-2 mt-1.5 flex max-w-xl shrink-0 items-center gap-3 rounded-2xl border border-purple-400/25 bg-[#0b0716]/80 p-2.5 ps-3.5 shadow-[0_10px_40px_rgba(0,0,0,.5),0_0_30px_-8px_rgba(168,85,247,.55)] backdrop-blur-2xl duration-500 sm:mx-auto sm:w-[calc(100%-1rem)] lg:mb-2"
    >
      <p className="min-w-0 flex-1 text-xs leading-snug text-white/85 sm:text-sm">{sp.banner}</p>
      <Link
        to="/"
        className="upgrade-glow inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3.5 py-2 text-xs font-bold text-white shadow-[0_0_22px_-4px_rgba(34,211,238,.75)] transition hover:brightness-110 sm:text-sm"
      >
        <Sparkles size={14} /> {sp.bannerCta}
      </Link>
      <button
        onClick={close}
        aria-label={sp.dismiss}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function RemixButton({
  slug,
  locked,
  compact = false,
}: {
  slug: string;
  locked: boolean;
  compact?: boolean;
}) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const navigate = useNavigate();
  const remixFn = useServerFn(remixPublished);
  const { data: viewerId = null, isPending } = useCreatorAccount();
  const remix = useMutation({
    mutationFn: () => remixFn({ data: { slug } }),
    onSuccess: (row) => navigate({ to: "/build/$projectId", params: { projectId: row.id } }),
    onError: (e: Error) => toast.error(e.message),
  });
  if (locked) {
    return (
      <span
        role="note"
        tabIndex={0}
        title={communityCopy(lang).protectedTip}
        aria-label={`${communityCopy(lang).protectedGame}: ${communityCopy(lang).protectedTip}`}
        className={`group relative flex cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 text-white/45 opacity-70 grayscale ${compact ? "h-9 px-3 text-xs" : "px-4 py-3 text-sm"}`}
      >
        <Repeat2 size={14} className="opacity-50" /> 🔒 {compact ? "" : communityCopy(lang).protectedGame}
        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-56 -translate-x-1/2 rounded-xl border border-purple-400/40 bg-[#0d0a1a] px-3 py-2 text-center text-xs text-purple-100 shadow-[0_0_18px_rgba(168,85,247,.45)] group-hover:block group-focus:block">
          {communityCopy(lang).protectedTip}
        </span>
      </span>
    );
  }
  const cls = `flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 font-bold text-white shadow-[0_0_22px_-6px_rgba(168,85,247,.95)] transition hover:brightness-110 disabled:opacity-60 ${compact ? "h-9 px-4 text-xs" : "px-4 py-3 text-sm"}`;
  if (!viewerId && !isPending) {
    return (
      <Link to="/auth" className={cls} title={c.remixNeedsSignIn}>
        <Repeat2 size={16} /> {c.remix}
      </Link>
    );
  }
  return (
    <button onClick={() => remix.mutate()} disabled={remix.isPending || isPending} className={cls}>
      {remix.isPending ? (
        <>
          <Loader2 size={16} className="animate-spin" /> {compact ? "" : c.remixing}
        </>
      ) : (
        <>
          <Repeat2 size={16} /> {c.remix}
        </>
      )}
    </button>
  );
}

/**
 * Leaves the player: back to where the person came from, or the Arcade when the page was opened
 * directly (a shared link in a new tab). Always on the HUD, also when it is folded away.
 */
function ExitButton({ floating = false }: { floating?: boolean }) {
  const { lang } = useI18n();
  const sp = sharePageCopy(lang);
  const navigate = useNavigate();
  const exit = () => {
    if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
    else void navigate({ to: "/arcade" });
  };
  return (
    <button
      type="button"
      onClick={exit}
      aria-label={sp.exit}
      title={sp.exit}
      // One light, high-contrast pill in every mode (no text-white: the light theme would turn it dark
      // on the game's dark background), with a deeper shadow when it floats over the game.
      className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/95 pe-3 ps-2 text-xs font-bold text-[#140d24] transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${floating ? "shadow-[0_10px_40px_rgba(0,0,0,.55)]" : "shadow-[0_4px_14px_rgba(0,0,0,.35)]"}`}
    >
      <ArrowLeft size={16} className="rtl:-scale-x-100" aria-hidden />
      <span>{sp.exit}</span>
    </button>
  );
}
