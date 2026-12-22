import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing, CalendarClock, Clapperboard, Gamepad2, Loader2, RotateCcw, Rocket, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { TEASER_DEMO_SECONDS, daysUntil, fill, teaserCopy, teaserMedia } from "@/lib/teaser";
import { getMyTeaserSignup, getTeaserWaiting, launchTeaserNow, toggleTeaserSignup } from "@/lib/teaser.functions";

/** The glowing "Teaser · Coming soon" tag, for arcade cards and the share page. */
export function TeaserBadge({ className = "" }: { className?: string }) {
  const { lang } = useI18n();
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-cyan-300/60 bg-gradient-to-r from-purple-600/80 to-cyan-500/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-[0_0_14px_rgba(34,211,238,.55)] motion-safe:animate-pulse ${className}`}
    >
      <Clapperboard size={12} /> {teaserCopy(lang).badge}
    </span>
  );
}

type Props = {
  slug: string;
  name: string;
  creatorId: string;
  media: string | null;
  date: string | null;
  /** The game itself, already wrapped for the page; shown as a 15-second demo. */
  frame: (onLoad: () => void, ref: React.RefObject<HTMLIFrameElement | null>) => React.ReactNode;
};

/** A teaser in place of the full game: trailer or a 15-second demo, launch date, and the launch list. */
export function TeaserView({ slug, name, creatorId, media, date, frame }: Props) {
  const { lang, locale } = useI18n();
  const tz = teaserCopy(lang);
  const qc = useQueryClient();
  const m = teaserMedia(media);
  const [tab, setTab] = useState<"trailer" | "demo">(m ? "trailer" : "demo");
  const [left, setLeft] = useState(TEASER_DEMO_SECONDS);
  const [run, setRun] = useState(0);
  const ref = useRef<HTMLIFrameElement | null>(null);
  const { data: viewerId } = useCreatorAccount();
  const isOwner = !!viewerId && viewerId === creatorId;

  const waitingFn = useServerFn(getTeaserWaiting);
  const mineFn = useServerFn(getMyTeaserSignup);
  const toggleFn = useServerFn(toggleTeaserSignup);
  const launchFn = useServerFn(launchTeaserNow);
  const waiting = useQuery({ queryKey: ["teaser-waiting", slug], queryFn: () => waitingFn({ data: { slug } }) });
  const mine = useQuery({ queryKey: ["teaser-mine", slug, viewerId], enabled: !!viewerId, queryFn: () => mineFn({ data: { slug } }) });
  const signed = !!mine.data?.signed;
  const toggle = useMutation({
    mutationFn: () => toggleFn({ data: { slug, on: !signed } }),
    onSuccess: (r) => {
      qc.setQueryData(["teaser-mine", slug, viewerId], { signed: r.signed });
      qc.setQueryData(["teaser-waiting", slug], { count: r.count });
      if (r.signed) toast.success(tz.signedUp);
    },
    onError: (e: Error) => toast.error(e.message === "TEASER_NOT_READY" ? tz.notReady : e.message),
  });
  const launch = useMutation({
    mutationFn: () => launchFn({ data: { slug } }),
    onSuccess: (r) => {
      toast.success(fill(tz.launched, { n: r.notified }), { className: "launch-toast", duration: 7000 });
      // The page loads again as a full release.
      setTimeout(() => window.location.reload(), 900);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // The demo runs for 15 seconds, then the game is covered and stopped.
  useEffect(() => {
    if (tab !== "demo") return;
    setLeft(TEASER_DEMO_SECONDS);
    const id = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [tab, run]);
  const demoOver = tab === "demo" && left <= 0;

  const days = daysUntil(date);
  const dateLabel = date ? new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) : null;
  const glass = "border border-white/10 bg-[#0b0716]/75 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl";
  const focus = () => setTimeout(() => ref.current?.focus(), 50);

  return (
    <div className="absolute inset-0 flex flex-col bg-[#090514]">
      <div className="relative min-h-0 flex-1">
        {tab === "trailer" && m ? (
          m.kind === "youtube" ? (
            <iframe title={name} src={m.src} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" />
          ) : m.kind === "video" ? (
            <video src={m.src} autoPlay muted loop playsInline controls className="h-full w-full object-contain" />
          ) : (
            <img src={m.src} alt={name} referrerPolicy="no-referrer" className="h-full w-full object-contain" />
          )
        ) : demoOver ? (
          <div className="grid h-full place-items-center p-6 text-center">
            <div className={`max-w-sm rounded-3xl p-6 ${glass}`}>
              <div className="text-3xl font-bold">{tz.demoOver}</div>
              <p className="mt-2 text-sm text-white/70">{tz.demoOverBody}</p>
              <button onClick={() => setRun((n) => n + 1)} className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm hover:bg-white/10">
                <RotateCcw size={14} /> {tz.again}
              </button>
            </div>
          </div>
        ) : (
          <div key={run} className="h-full w-full">
            {frame(focus, ref)}
            <span className={`pointer-events-none absolute bottom-3 end-3 rounded-full px-3 py-1 font-mono text-sm tabular-nums text-cyan-200 ${glass}`}>
              0:{String(left).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>

      {/* The launch panel: badge, date, waiting count, the notify button (and Launch now for the creator). */}
      <div className={`relative z-10 m-2 rounded-3xl p-3 sm:mx-auto sm:mb-3 sm:w-full sm:max-w-2xl ${glass}`} style={{ marginBottom: "max(env(safe-area-inset-bottom), .5rem)" }}>
        <div className="flex flex-wrap items-center gap-2">
          <TeaserBadge />
          {dateLabel && (
            <span className="inline-flex items-center gap-1 text-xs text-white/70">
              <CalendarClock size={13} /> {fill(tz.launchesOn, { d: dateLabel })}
              {days !== null && days > 0 && <b className="text-cyan-200"> · {fill(tz.daysLeft, { n: days })}</b>}
            </span>
          )}
          {waiting.data && (
            <span className="ms-auto inline-flex items-center gap-1 text-xs text-white/70">
              <Users size={13} /> {fill(tz.waiting, { n: waiting.data.count.toLocaleString(locale) })}
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {m && (
            <div role="tablist" className="flex rounded-full border border-white/10 bg-black/30 p-0.5 text-xs">
              {(["trailer", "demo"] as const).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setRun((n) => n + 1); }}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 ${tab === k ? "bg-white/15 text-white" : "text-white/60"}`}>
                  {k === "trailer" ? <Clapperboard size={13} /> : <Gamepad2 size={13} />} {k === "trailer" ? tz.trailer : tz.demo}
                </button>
              ))}
            </div>
          )}
          {isOwner ? (
            <button onClick={() => launch.mutate()} disabled={launch.isPending}
              className="upgrade-glow flex-1 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(34,211,238,.5)] disabled:opacity-60">
              {launch.isPending ? <Loader2 size={16} className="mx-auto animate-spin" /> : <><Rocket size={15} className="me-1 inline" />{tz.launchNow}</>}
            </button>
          ) : viewerId ? (
            <button onClick={() => toggle.mutate()} disabled={toggle.isPending || mine.isPending} aria-pressed={signed}
              className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition disabled:opacity-60 ${signed ? "border border-emerald-300/50 bg-emerald-500/15 text-emerald-200" : "bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-[0_0_22px_rgba(168,85,247,.5)]"}`}>
              {signed ? <><BellRing size={15} className="me-1 inline" />{tz.signedUp}</> : tz.notify}
            </button>
          ) : (
            <Link to="/auth"
              className="flex-1 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-center text-sm font-bold text-white shadow-[0_0_22px_rgba(168,85,247,.5)]">
              <Bell size={15} className="me-1 inline" />{tz.notify}
            </Link>
          )}
        </div>
        {!isOwner && !viewerId && <p className="mt-1.5 text-center text-[11px] text-white/50">{tz.signIn}</p>}
        {isOwner && <p className="mt-1.5 text-center text-[11px] text-white/50">{tz.launchNowHelp}</p>}
      </div>
    </div>
  );
}
