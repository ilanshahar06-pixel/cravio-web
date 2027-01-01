import { paymentCopy } from "@/lib/payments/stripe";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Gift, Loader2, Send, Share2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { QrCode } from "@/components/QrCode";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { fill } from "@/lib/teaser";
import { clearReferral, loadReferral, milestoneProgress, referralCopy, referralLink } from "@/lib/referral";
import { claimReferral, getMyReferral, listMyAlerts, markMyAlertsRead } from "@/lib/referral.functions";

const OPEN_EVENT = "cravio:invite";
/** Opens the invite window from anywhere. */
export const openInvite = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** The "Invite friends, get Pro" button for menus, settings and the creator page. */
export function InviteButton({ className = "", onOpen }: { className?: string; onOpen?: () => void }) {
  const { lang } = useI18n();
  return (
    <button
      type="button"
      onClick={() => { onOpen?.(); openInvite(); }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-fuchsia-400/40 bg-gradient-to-r from-purple-600/30 to-cyan-500/25 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,.7)] transition hover:from-purple-600/45 hover:to-cyan-500/40 ${className}`}
    >
      <Gift className="h-4 w-4 text-fuchsia-200" /> {referralCopy(lang).button}
    </button>
  );
}

/** A random id kept on this device (the same one the share page uses). */
function deviceId(): string {
  try {
    let id = localStorage.getItem("cravio.device");
    if (!id) {
      id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("cravio.device", id);
    }
    return id;
  } catch {
    return "anon-device-" + navigator.userAgent.length.toString(36);
  }
}

/**
 * Once for the whole app: the invite window, claiming a stored invite code after sign-up, and the
 * "a friend joined through you" alerts.
 */
export function InviteHost() {
  const { lang } = useI18n();
  const rc = referralCopy(lang);
  const [open, setOpen] = useState(false);
  const { data: viewerId } = useCreatorAccount();
  const claimFn = useServerFn(claimReferral);
  const alertsFn = useServerFn(listMyAlerts);
  const readFn = useServerFn(markMyAlertsRead);
  const qc = useQueryClient();
  const claimedFor = useRef<string | null>(null);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);

  // Signed in with an invite code waiting: claim it once.
  useEffect(() => {
    if (!viewerId || claimedFor.current === viewerId) return;
    claimedFor.current = viewerId;
    // Signed in from a "Share to edit" link: back to it.
    try {
      const pending = localStorage.getItem("cravio_pending_collab");
      if (pending && /^[a-f0-9]{32}$/.test(pending) && !window.location.pathname.startsWith("/collab/")) {
        localStorage.removeItem("cravio_pending_collab");
        window.location.assign(`/collab/${pending}`);
      }
    } catch {
      /* private mode */
    }
    const code = loadReferral();
    if (code) {
      claimFn({ data: { code, deviceId: deviceId() } })
        .then((r) => {
          if (r.ok) {
            toast.success(rc.welcome, { duration: 7000, className: "launch-toast" });
            void qc.invalidateQueries({ queryKey: ["my-credits"] });
            void qc.invalidateQueries({ queryKey: ["credits"] });
          }
          if (r.ok || r.reason !== "not_ready") clearReferral();
        })
        .catch(() => {});
    }
    // Friends who joined through this account since the last visit.
    alertsFn()
      .then((list) => {
        const pro = list.find((a) => a.kind === "pro_welcome" && !a.read_at);
        if (pro) {
          toast.success(paymentCopy(lang).welcomeAlert, { duration: 8000, className: "launch-toast" });
          void qc.invalidateQueries({ queryKey: ["my-credits"] });
        }
        const fresh = list.filter((a) => a.kind === "referral_joined" && !a.read_at);
        for (const a of fresh.slice(0, 3)) {
          const msg = a.data.days ? fill(rc.friendJoined, { n: a.data.days }) : fill(rc.friendJoinedCredits, { n: a.data.credits ?? 0 });
          toast.success(msg, { duration: 8000, className: "launch-toast" });
        }
        if (fresh.length || pro) void readFn().catch(() => {});
      })
      .catch(() => {});
  }, [viewerId, claimFn, alertsFn, readFn, qc, rc, lang]);

  if (!open) return null;
  return <InviteModal onClose={() => setOpen(false)} />;
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { lang, dir, locale } = useI18n();
  const rc = referralCopy(lang);
  const { data: viewerId } = useCreatorAccount();
  const myFn = useServerFn(getMyReferral);
  const me = useQuery({ queryKey: ["my-referral", viewerId], enabled: !!viewerId, queryFn: () => myFn() });
  const [copied, setCopied] = useState<"link" | "code" | null>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const code = me.data?.code ?? "";
  const link = code ? referralLink(code) : "";
  const text = fill(rc.shareText, { link });
  const copy = useMutation({
    mutationFn: async (what: "link" | "code") => {
      await navigator.clipboard.writeText(what === "link" ? link : code);
      return what;
    },
    onSuccess: (what) => {
      setCopied(what);
      toast.success(what === "link" ? rc.copied : rc.codeCopied);
      setTimeout(() => setCopied(null), 1800);
    },
  });
  const count = me.data?.count ?? 0;
  const prog = milestoneProgress(count);
  const enc = encodeURIComponent;
  const shares = [
    { id: "wa", label: "WhatsApp", href: `https://wa.me/?text=${enc(text)}`, cls: "bg-[#25D366]/90 text-white" },
    { id: "tg", label: "Telegram", href: `https://t.me/share/url?url=${enc(link)}&text=${enc(text.replace(link, "").trim())}`, cls: "bg-[#229ED9]/90 text-white" },
    { id: "x", label: "X", href: `https://x.com/intent/post?text=${enc(text)}`, cls: "bg-black text-white border border-white/20" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={rc.title}
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-purple-400/40 bg-[#0d0819]/92 p-5 text-white shadow-[0_0_50px_-8px_rgba(168,85,247,.6)] backdrop-blur-2xl animate-in slide-in-from-bottom-4 duration-200 sm:rounded-3xl"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <button onClick={onClose} aria-label="close" className="absolute end-3 top-3 grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
          <X size={18} />
        </button>
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 shadow-[0_0_28px_rgba(168,85,247,.7)]">
          <Gift className="h-7 w-7" />
        </div>
        <h2 className="mt-3 text-center font-display text-xl font-bold">{rc.title}</h2>
        <p className="mt-1 text-center text-sm text-white/65">{rc.subtitle}</p>
        <div className="mt-3 grid gap-1.5 text-xs">
          <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 px-3 py-2">👑 {rc.youGet}</div>
          <div className="rounded-xl border border-cyan-300/30 bg-cyan-500/10 px-3 py-2">🎁 {rc.friendGets}</div>
        </div>

        {!viewerId || me.isPending ? (
          <div className="grid place-items-center py-10"><Loader2 className="animate-spin text-purple-700 dark:text-purple-300" /></div>
        ) : me.isError ? (
          <p role="alert" className="py-8 text-center text-sm text-amber-700 dark:text-amber-300">{rc.error}</p>
        ) : !me.data ? (
          <p className="py-8 text-center text-sm text-amber-700 dark:text-amber-300">{rc.notReady}</p>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 p-1.5 ps-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-xs text-cyan-100">{link.replace(/^https:\/\//, "")}</span>
              <button
                onClick={() => copy.mutate("link")}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${copied === "link" ? "scale-105 bg-emerald-500 text-white" : "bg-gradient-to-r from-purple-600 to-cyan-500 text-white"}`}
              >
                {copied === "link" ? <Check size={15} className="animate-in zoom-in" /> : <Copy size={15} />} {copied === "link" ? rc.copied : rc.copyLink}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {shares.map((s) => (
                <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold ${s.cls}`}>
                  {s.id === "tg" ? <Send size={13} /> : s.id === "wa" ? <Share2 size={13} /> : null} {s.label}
                </a>
              ))}
              <button onClick={() => copy.mutate("code")} className="flex items-center justify-center gap-1 rounded-xl border border-white/15 px-2 py-2 font-mono text-xs font-bold tracking-widest" title={rc.copyCode} aria-label={rc.copyCode}>
                {copied === "code" ? <Check size={13} className="text-emerald-300" /> : null} {code}
              </button>
            </div>
            <div className="mt-4 flex flex-col items-center">
              <div className="rounded-2xl bg-white p-2.5 shadow-[0_0_30px_rgba(34,211,238,.35)]"><QrCode value={link} size={168} /></div>
              <span className="mt-1.5 text-xs text-white/55">{rc.scan}</span>
            </div>

            {/* Live tracker */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div>
                  <div className="flex items-center justify-center gap-1 text-2xl font-bold tabular-nums"><Users size={18} className="text-cyan-300" />{count.toLocaleString(locale)}</div>
                  <div className="text-[11px] text-white/55">{rc.joined}{me.data.pending ? ` (+${me.data.pending}⏳)` : ""}</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">{me.data.credits ? me.data.credits.toLocaleString(locale) : me.data.proDays.toLocaleString(locale)}</div>
                  <div className="text-[11px] text-white/55">{me.data.credits && !me.data.proDays ? rc.credits : rc.proDays}</div>
                </div>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={5 - prog.toNext}>
                <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 shadow-[0_0_12px_rgba(34,211,238,.8)] transition-all duration-700" style={{ width: `${Math.max(6, prog.pct * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-center text-xs font-semibold text-cyan-100">{prog.toNext === 1 ? rc.milestone : fill(rc.toMonth, { n: prog.toNext })}</p>
            </div>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-white/40">{rc.rules}</p>
          </>
        )}
      </div>
    </div>
  );
}
