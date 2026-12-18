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
  Loader2,
  Monitor,
  QrCode as QrIcon,
  Repeat2,
  Send,
  Share2,
  Smartphone,
  Tablet,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getByPublishSlug, remixPublished } from "@/lib/projects.functions";
import { communityCopy } from "@/lib/community/copy";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { DEVICE_SIZES, fitScale, shareUrl, type DeviceFrame } from "@/lib/share-links";
import { canFollow, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { supabase } from "@/integrations/supabase/client";
import { QrCode } from "@/components/QrCode";
import { LikeButton } from "@/components/prestige/Prestige";
import { recordPlay } from "@/lib/prestige/prestige.functions";
import { InstallBanner } from "@/components/native/InstallBanner";
import { THEME } from "@/lib/native-export/android";
import { isRoomCode } from "@/lib/tools/room";
import { useRoomRelay } from "@/components/tools/useRoomRelay";
import cravioLogo from "@/assets/cravio-logo.png";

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
        { property: "og:site_name", content: "Cravio" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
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
  const [device, setDevice] = useState<DeviceFrame>("desktop");
  const [shareOpen, setShareOpen] = useState(false);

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
      srcDoc={withHeal(data.code)}
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
      allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope"
      className="h-full w-full border-0 bg-[#090514]"
    />
  );

  // Installed as an app (or opened from the app's start address): the creation alone, full screen.
  if (app || standalone) {
    return <div className="fixed inset-0 bg-[#090514]">{frame}</div>;
  }

  const iconUrl = `/api/app-icon/${encodeURIComponent(publishSlug)}?size=192`;

  return (
    <div className="flex h-[100dvh] flex-col bg-[#090514] text-white" dir={dir}>
      <header className="z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#090514]/80 px-3 py-2 backdrop-blur-2xl">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img
            src={cravioLogo}
            alt="Cravio"
            width={32}
            height={32}
            className="h-8 w-8 rounded-full shadow-[0_0_16px_-2px_rgba(168,85,247,0.7)]"
          />
          <span className="hidden font-display font-bold sm:inline">Cravio</span>
        </Link>
        <span className="min-w-0 max-w-[40%] truncate font-display text-sm text-white/85">
          {data.name}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <Link
            to="/"
            className="hidden whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 sm:inline-block"
          >
            {c.makeYourOwn}
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="relative flex min-w-0 flex-1 flex-col">
          <div
            className="hidden shrink-0 justify-center gap-1 py-2 md:flex"
            role="radiogroup"
            aria-label="device"
          >
            {(
              [
                ["phone", Smartphone, c.phone],
                ["tablet", Tablet, c.tablet],
                ["desktop", Monitor, c.desktop],
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                role="radio"
                aria-checked={device === id}
                onClick={() => setDevice(id)}
                title={label}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition ${device === id ? "bg-purple-600 text-white shadow-[0_0_14px_-3px_rgba(168,85,247,.9)]" : "bg-white/5 text-white/60 hover:bg-white/10"}`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
          <DeviceStage device={device}>{frame}</DeviceStage>
        </main>

        <aside className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto border-s border-white/10 bg-white/[0.02] p-4 lg:flex">
          <CreatorBadge creator={data.creator} locale={locale} />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <RemixButton slug={publishSlug} locked={data.remixLocked} />
            </div>
            <LikeButton slug={publishSlug} />
          </div>
          <SharePanel slug={publishSlug} name={data.name} />
        </aside>
      </div>

      {/* Phones and tablets: a slim action bar, the rest in a sheet. */}
      <div
        className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-[#0e0919]/90 px-3 py-2 backdrop-blur-2xl lg:hidden"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-purple-600/40 text-sm font-bold">
          {creatorInitials(data.creator.name) || "C"}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-white/70">
          {c.by} <Link to="/creator/$creatorId" params={{ creatorId: data.creator.id }} className="font-bold text-white hover:underline">{data.creator.name}</Link>
        </span>
        <LikeButton slug={publishSlug} />
        <RemixButton slug={publishSlug} locked={data.remixLocked} compact />
        <button
          onClick={() => setShareOpen(true)}
          aria-label={c.share}
          className="grid h-9 w-9 place-items-center rounded-full bg-white/10"
        >
          <Share2 size={17} />
        </button>
      </div>

      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="max-h-[85dvh] w-full space-y-4 overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#120b22] p-4"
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

function DeviceStage({ device, children }: { device: DeviceFrame; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const dims = DEVICE_SIZES[device];
  // Below md the switcher is hidden and the creation fills the screen.
  const useFrame = dims && size.w >= 600;
  const scale =
    useFrame && dims
      ? fitScale({ w: dims.w + 24, h: dims.h + 24 }, { w: size.w - 24, h: size.h - 24 })
      : 1;
  return (
    <div
      ref={box}
      className={`relative min-h-0 flex-1 ${useFrame ? "flex items-center justify-center overflow-hidden" : ""}`}
    >
      {useFrame && dims ? (
        <div
          style={{ width: dims.w + 24, height: dims.h + 24, transform: `scale(${scale})` }}
          className={`shrink-0 border-[12px] border-[#1d1530] bg-black shadow-[0_0_60px_-10px_rgba(168,85,247,.6)] ${device === "phone" ? "rounded-[44px]" : "rounded-[32px]"} overflow-hidden`}
        >
          {children}
        </div>
      ) : (
        <div className="absolute inset-0">{children}</div>
      )}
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

function CreatorBadge({ creator, locale }: { creator: Creator; locale: string }) {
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
  const [followers, setFollowers] = useState(creator.followers);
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
      setFollowers((n) => Math.max(0, n + (next ? 1 : -1)));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 text-lg font-bold shadow-[0_0_18px_-4px_rgba(168,85,247,.9)]">
          {creatorInitials(creator.name) || "C"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-white/50">{c.by}</p>
          <p className="flex items-center gap-1 truncate font-semibold">
            {creator.name}
            {creator.verified && <BadgeCheck size={15} className="shrink-0 text-cyan-300" />}
          </p>
        </div>
        {viewerId !== creator.id &&
          (viewerId ? (
            <button
              onClick={() => follow.mutate()}
              disabled={follow.isPending}
              aria-pressed={following}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${following ? "border border-cyan-300/50 text-cyan-200" : "bg-purple-600 text-white hover:bg-purple-500"}`}
            >
              {follow.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : following ? (
                <>
                  <Check size={13} className="inline" /> {c.following}
                </>
              ) : (
                <>
                  <BellPlus size={13} className="inline" /> {c.follow}
                </>
              )}
            </button>
          ) : (
            <Link
              to="/auth"
              className="shrink-0 rounded-full bg-purple-600 px-3 py-1.5 text-xs font-semibold"
            >
              {c.follow}
            </Link>
          ))}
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
  const [qr, setQr] = useState(false);
  useEffect(() => setUrl(`${window.location.origin}/p/${slug}`), [slug]);
  const text = `${name} – ${c.shareText}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(c.linkCopied);
    } catch {
      toast.error(url);
    }
  };
  const btn =
    "flex flex-col items-center gap-1 rounded-2xl bg-white/[0.05] py-3 text-[11px] text-white/75 transition hover:bg-white/10";
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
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
        <button className={btn} onClick={() => setQr((v) => !v)} aria-expanded={qr}>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-purple-600 text-white">
            <QrIcon size={16} />
          </span>
          {c.qr}
        </button>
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
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-2 text-xs font-semibold hover:bg-purple-500"
        >
          <Copy size={14} /> {c.copyLink}
        </button>
      </div>
      {qr && url && (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/[0.04] p-4">
          <QrCode value={url} size={168} />
          <p className="text-xs text-white/55">{c.qrHint}</p>
        </div>
      )}
    </section>
  );
}
