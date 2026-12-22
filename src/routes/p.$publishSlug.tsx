import { useEffect, useRef, useState } from "react";
import { withHeal } from "@/lib/preview-heal";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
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
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getByPublishSlug, remixPublished } from "@/lib/projects.functions";
import { communityCopy } from "@/lib/community/copy";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { shareUrl } from "@/lib/share-links";
import { compactCount, ogImageFor, shareMessage, sharePageCopy, withMuteHook } from "@/lib/share-page";
import { canFollow, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { supabase } from "@/integrations/supabase/client";
import { QrCode } from "@/components/QrCode";
import { LikeButton } from "@/components/prestige/Prestige";
import { getPlayCount, recordPlay } from "@/lib/prestige/prestige.functions";
import { InstallBanner } from "@/components/native/InstallBanner";
import { THEME } from "@/lib/native-export/android";
import { isRoomCode } from "@/lib/tools/room";
import { useRoomRelay } from "@/components/tools/useRoomRelay";
import cravioLogo from "@/assets/cravio-logo.png";
import { TeaserView } from "@/components/teaser/TeaserView";

const DEFAULT_TITLE = "Cravio · Made with AI";
const SHARE_DESCRIPTION =
  "Play and experience this app built instantly with AI on Cravio. Create your own for free ⚡";

export const Route = createFileRoute("/p/$publishSlug")({
  validateSearch: (s: Record<string, unknown>): { app?: 1; room?: string } => ({
    ...(s.app === 1 || s.app === "1" ? { app: 1 as const } : {}),
    ...(isRoomCode(s.room) ? { room: s.room } : {}),
  }),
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
    const title = name ? `${name} · Cravio` : DEFAULT_TITLE;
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
        { property: "og:site_name", content: "Cravio" },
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

function useIsStandalone() {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    setStandalone(
      window.matchMedia?.("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone === true,
    );
  }, []);
  return standalone;
}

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
  const { app, room } = Route.useSearch();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const { publishSlug } = Route.useParams();
  useRoomRelay(frameRef, publishSlug, room);
  usePlayCounter(publishSlug);
  const standalone = useIsStandalone();
  const [shareOpen, setShareOpen] = useState(false);
  const player = usePlayerControls(frameRef);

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
      srcDoc={withMuteHook(withHeal(data.code))}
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
          <Link to="/" className="shrink-0" aria-label="Cravio">
            <img src={cravioLogo} alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-full shadow-[0_0_14px_-2px_rgba(168,85,247,.8)]" />
          </Link>
          <div className="min-w-0 flex-1 px-1 leading-tight">
            <p className="truncate font-display text-sm font-bold">{data.name}</p>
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
                srcDoc={withHeal(data.code)}
                onLoad={onLoad}
                sandbox="allow-scripts allow-forms allow-modals"
                allow="autoplay; fullscreen; gamepad"
                className="h-full w-full border-0 bg-[#090514]"
              />
            )}
          />
        </div>
      </div>
    );
  }

  // Installed as an app (or opened from the app's start address): the creation alone, full screen.
  if (app || standalone) {
    return <div className="fixed inset-0 bg-[#090514]">{frame}</div>;
  }

  const iconUrl = `/api/app-icon/${encodeURIComponent(publishSlug)}?size=192`;
  const sp = sharePageCopy(lang);
  const glass =
    "border border-white/10 bg-[#0b0716]/70 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl";
  const iconBtn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white";
  const showHud = !player.immersive && !player.collapsed;

  return (
    <div ref={player.rootRef} className="fixed inset-0 overflow-hidden bg-[#090514] text-white" dir={dir}>
      {/* The creation, edge to edge: touch, keyboard and mouse go straight to it. */}
      <div className="absolute inset-0">{frame}</div>

      {showHud && (
        <header
          className={`absolute inset-x-2 top-2 z-20 mx-auto flex max-w-5xl items-center gap-1.5 rounded-2xl p-1.5 ps-2 ${glass}`}
          style={{ marginTop: "env(safe-area-inset-top)" }}
        >
          <Link to="/" className="shrink-0" aria-label="Cravio">
            <img
              src={cravioLogo}
              alt=""
              width={30}
              height={30}
              className="h-[30px] w-[30px] rounded-full shadow-[0_0_14px_-2px_rgba(168,85,247,.8)]"
            />
          </Link>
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
          <FollowButton creator={data.creator} small />
          <div className="hidden items-center gap-1.5 lg:flex">
            <ViewsPill slug={publishSlug} locale={locale} label={sp.views} />
            <LikeButton slug={publishSlug} />
            <RemixButton slug={publishSlug} locked={data.remixLocked} compact />
            <button onClick={() => setShareOpen(true)} aria-label={c.share} title={c.share} className={iconBtn}>
              <Share2 size={17} />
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
          <button
            onClick={player.toggleFullscreen}
            aria-label={player.fullscreen ? sp.exitFullscreen : sp.fullscreen}
            title={player.fullscreen ? sp.exitFullscreen : sp.fullscreen}
            className={iconBtn}
          >
            {player.fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
          <button
            onClick={() => player.setCollapsed(true)}
            aria-label={sp.dismiss}
            title={sp.dismiss}
            className={iconBtn}
          >
            <ChevronUp size={17} />
          </button>
        </header>
      )}

      {/* Folded away or in immersive mode: one small handle brings everything back. */}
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

      {/* Phones and tablets: like, views, remix and share float at the bottom. */}
      {showHud && (
        <div
          className={`absolute bottom-2 start-2 z-20 flex items-center gap-1.5 rounded-full p-1.5 lg:hidden ${glass}`}
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <ViewsPill slug={publishSlug} locale={locale} label={sp.views} />
          <LikeButton slug={publishSlug} />
          <RemixButton slug={publishSlug} locked={data.remixLocked} compact />
          <button onClick={() => setShareOpen(true)} aria-label={c.share} className={iconBtn}>
            <Share2 size={17} />
          </button>
        </div>
      )}

      {!player.immersive && <MadeWithBanner />}

      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-label={c.share}
            className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl border border-white/10 bg-[#100a1e]/95 p-4 shadow-[0_0_60px_-10px_rgba(168,85,247,.55)] backdrop-blur-2xl sm:rounded-3xl"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
            dir={dir}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg">{c.share}</h2>
              <button
                onClick={() => setShareOpen(false)}
                aria-label={c.close}
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            <CreatorBadge creator={data.creator} locale={locale} />
            <SharePanel slug={publishSlug} name={data.name} />
          </div>
        </div>
      )}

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

/** This creation's play count (one per viewer per week), hidden until the database has it. */
function ViewsPill({ slug, locale, label }: { slug: string; locale: string; label: string }) {
  const playsFn = useServerFn(getPlayCount);
  const { data } = useQuery({
    queryKey: ["plays", slug],
    queryFn: () => playsFn({ data: { slug } }),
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
      className="animate-in fade-in slide-in-from-bottom-4 absolute inset-x-2 bottom-16 z-30 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-purple-400/25 bg-[#0b0716]/80 p-2.5 ps-3.5 shadow-[0_10px_40px_rgba(0,0,0,.5),0_0_30px_-8px_rgba(168,85,247,.55)] backdrop-blur-2xl duration-500 lg:bottom-4"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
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

type Creator = {
  id: string;
  name: string;
  verified: boolean;
  views: number;
  creations: number;
  followers: number;
};

function useFollow(creator: Creator) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const qc = useQueryClient();
  const { data: viewerId = null } = useCreatorAccount();
  const { data: following = false } = useQuery({
    queryKey: ["creator-follow", viewerId, creator.id],
    enabled: canFollow(viewerId, creator.id),
    queryFn: async () => {
      const { data } = await supabase
        .from("creator_follows")
        .select("creator_id")
        .eq("follower_id", viewerId!)
        .eq("creator_id", creator.id)
        .maybeSingle();
      return !!data;
    },
  });
  // Shared between the HUD button and the share sheet's card, so both stay in step.
  const { data: followers = creator.followers } = useQuery({
    queryKey: ["creator-followers", creator.id],
    queryFn: () => creator.followers,
    initialData: creator.followers,
    staleTime: Infinity,
  });
  const follow = useMutation({
    mutationFn: async () => {
      if (!viewerId) throw new Error(c.remixNeedsSignIn);
      const r = following
        ? await supabase
            .from("creator_follows")
            .delete()
            .eq("follower_id", viewerId)
            .eq("creator_id", creator.id)
        : await supabase
            .from("creator_follows")
            .insert({ follower_id: viewerId, creator_id: creator.id });
      if (r.error) throw r.error;
      return !following;
    },
    onSuccess: (next) => {
      qc.setQueryData(["creator-follow", viewerId, creator.id], next);
      qc.setQueryData(["creator-followers", creator.id], (n: number = 0) => Math.max(0, n + (next ? 1 : -1)));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return { viewerId, following, followers, follow };
}

function FollowButton({ creator, small = false }: { creator: Creator; small?: boolean }) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const { viewerId, following, follow } = useFollow(creator);
  if (viewerId === creator.id) return null;
  const size = small ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs";
  if (!viewerId)
    return (
      <Link to="/auth" className={`shrink-0 rounded-full bg-purple-600 font-semibold text-white hover:bg-purple-500 ${size}`}>
        <BellPlus size={12} className="inline" /> {c.follow}
      </Link>
    );
  return (
    <button
      onClick={() => follow.mutate()}
      disabled={follow.isPending}
      aria-pressed={following}
      className={`shrink-0 rounded-full font-semibold transition ${size} ${following ? "border border-cyan-300/50 text-cyan-200" : "bg-purple-600 text-white hover:bg-purple-500"}`}
    >
      {follow.isPending ? (
        <Loader2 size={13} className="animate-spin" />
      ) : following ? (
        <>
          <Check size={12} className="inline" /> {c.following}
        </>
      ) : (
        <>
          <BellPlus size={12} className="inline" /> {c.follow}
        </>
      )}
    </button>
  );
}

function CreatorBadge({ creator, locale }: { creator: Creator; locale: string }) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const { followers } = useFollow(creator);
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 text-lg font-bold shadow-[0_0_18px_-4px_rgba(168,85,247,.9)]">
          {creatorInitials(creator.name) || "C"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-white/50">{c.by}</p>
          <Link
            to="/creator/$creatorId"
            params={{ creatorId: creator.id }}
            className="flex items-center gap-1 truncate font-semibold hover:underline"
          >
            {creator.name}
            {creator.verified && <BadgeCheck size={15} className="shrink-0 text-cyan-300" />}
          </Link>
        </div>
        <FollowButton creator={creator} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {(
          [
            [Users, followers, c.followers],
            [Gamepad2, creator.creations, c.creations],
            [Eye, creator.views, c.views],
          ] as const
        ).map(([Icon, value, label]) => (
          <div key={label} className="rounded-xl bg-black/30 py-2">
            <Icon size={14} className="mx-auto text-purple-300" />
            <dd className="mt-1 text-sm font-bold">{n(value)}</dd>
            <dt className="text-[10px] text-white/50">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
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

function SharePanel({ slug, name }: { slug: string; name: string }) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const [url, setUrl] = useState("");
  const sp = sharePageCopy(lang);
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${window.location.origin}/p/${slug}`), [slug]);
  const text = shareMessage(lang, name);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      navigator.vibrate?.(10);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(url);
    }
  };
  const btn =
    "flex flex-col items-center gap-1 rounded-2xl bg-white/[0.05] py-3 text-[11px] text-white/75 transition hover:bg-white/10";
  return (
    <section className="space-y-3">
      {url && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="rounded-2xl bg-white p-3 shadow-[0_0_40px_-8px_rgba(34,211,238,.6)]">
            <QrCode value={url} size={208} />
          </div>
          <p className="text-xs text-white/55">{c.qrHint}</p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <a className={btn} href={shareUrl("whatsapp", url, text)} target="_blank" rel="noreferrer">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#25D366] text-white">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.7-.2 1.3z" />
            </svg>
          </span>
          WhatsApp
        </a>
        <a className={btn} href={shareUrl("telegram", url, text)} target="_blank" rel="noreferrer">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#229ED9] text-white">
            <Send size={16} />
          </span>
          Telegram
        </a>
        <a className={btn} href={shareUrl("x", url, text)} target="_blank" rel="noreferrer">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-black text-white ring-1 ring-white/20">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
              <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
            </svg>
          </span>
          X
        </a>
      </div>
      <div className="flex gap-2">
        <input
          readOnly
          value={url}
          dir="ltr"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-white/80"
        />
        <button
          onClick={copy}
          aria-live="polite"
          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-300 ${copied ? "scale-105 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,.6)]" : "bg-purple-600 hover:bg-purple-500"}`}
        >
          {copied ? (
            <Check key="ok" size={14} className="animate-in zoom-in-50 spin-in-12 duration-300" />
          ) : (
            <Copy key="copy" size={14} />
          )}
          {copied ? sp.copied : c.copyLink}
        </button>
      </div>
    </section>
  );
}
