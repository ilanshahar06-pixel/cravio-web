import { useEffect, useRef, useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Copy, Loader2, RefreshCw, Users, X } from "lucide-react";
import { toast } from "sonner";
import { QrCode } from "@/components/QrCode";
import { useI18n } from "@/lib/i18n";
import { collabCopy, initials, peerHue, type Peer } from "@/lib/collab/collab";
import { getCollabInvite } from "@/lib/collab/collab.functions";
import { fill } from "@/lib/teaser";
import { useBuildJob } from "@/lib/background-jobs";
import { useCollab } from "./useCollab";

/** Glowing avatar bubbles of everyone connected. */
export function PresenceAvatars({ peers, max = 4, ownerLabel }: { peers: Peer[]; max?: number; ownerLabel: string }) {
  if (peers.length < 2) return null;
  const shown = peers.slice(0, max);
  return (
    <div className="flex shrink-0 items-center -space-x-2 rtl:space-x-reverse" aria-label={peers.map((p) => p.name).join(", ")}>
      {shown.map((p) => {
        const h = peerHue(p.id);
        return (
          <span key={p.id} title={p.owner ? `${p.name} · ${ownerLabel}` : p.name}
            className="relative grid h-7 w-7 place-items-center overflow-hidden rounded-full border-2 text-[10px] font-bold text-foreground"
            style={{ borderColor: `hsl(${h} 90% 65%)`, background: `hsl(${h} 70% 30%)`, boxShadow: `0 0 10px hsl(${h} 90% 60% / .8)` }}>
            {p.avatar ? <img src={p.avatar} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : initials(p.name)}
            <span className="absolute bottom-0 end-0 h-2 w-2 rounded-full border border-[#0b0816] bg-emerald-400" />
          </span>
        );
      })}
      {peers.length > max && <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-foreground/30 bg-foreground/10 text-[10px] font-bold">+{peers.length - max}</span>}
    </div>
  );
}

/**
 * The owner's side in the builder: presence avatars, the "Share to edit" window, broadcasting what
 * is being built, and change requests from collaborators (the owner taps Build).
 */
/**
 * The owner's live session. With `open`/`onOpenChange` the invite window is opened from elsewhere
 * (the builder's Share & publish window) and no button is drawn; only who is online shows.
 */
export function OwnerCollab({
  projectId,
  onBuild,
  open: openProp,
  onOpenChange,
}: {
  projectId: string;
  onBuild: (text: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { lang, dir } = useI18n();
  const cc = collabCopy(lang);
  const [openSelf, setOpenSelf] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : openSelf;
  const setOpen = (v: boolean) => (controlled ? onOpenChange?.(v) : setOpenSelf(v));
  const { peers, send } = useCollab(projectId, {
    owner: true,
    onJoin: (p) => toast(fill(cc.joined, { name: p.name })),
    onMessage: (m) => {
      if (m.t !== "suggest") return;
      toast(fill(cc.suggestion, { name: m.name }), {
        description: m.text,
        duration: 30_000,
        action: { label: cc.build, onClick: () => onBuild(m.text) },
        cancel: { label: cc.dismiss, onClick: () => {} },
      });
    },
  });
  // Tells collaborators when a build starts and ends.
  const job = useBuildJob(projectId);
  const running = job.running?.prompt;
  const lastFinished = useRef(job.finished);
  useEffect(() => {
    if (running) send({ t: "building", prompt: running.slice(0, 300), by: "owner" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  useEffect(() => {
    if (job.finished !== lastFinished.current) {
      lastFinished.current = job.finished;
      send({ t: "built", at: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.finished]);
  useEffect(() => {
    if (job.error) send({ t: "failed" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.error]);

  return (
    <>
      <PresenceAvatars peers={peers} ownerLabel={cc.owner} />
      {!controlled && (
        <button type="button" onClick={() => setOpen(true)} title={cc.sub} aria-label={cc.button} className="lux-btn shrink-0 max-sm:!px-2.5">
          <Users size={15} /> <span className="max-xl:hidden">{cc.button}</span>
        </button>
      )}
      {open && createPortal(<ShareToEdit projectId={projectId} dir={dir} onClose={() => setOpen(false)} peers={peers} />, document.body)}
    </>
  );
}

function ShareToEdit({ projectId, dir, onClose, peers }: { projectId: string; dir: "rtl" | "ltr"; onClose: () => void; peers: Peer[] }) {
  const { lang } = useI18n();
  const cc = collabCopy(lang);
  const inviteFn = useServerFn(getCollabInvite);
  const invite = useQuery({ queryKey: ["collab-invite", projectId], queryFn: () => inviteFn({ data: { projectId } }) });
  const revoke = useMutation({
    mutationFn: () => inviteFn({ data: { projectId, fresh: true } }),
    onSuccess: (r) => { invite.refetch(); if ("token" in r) toast.success(cc.revoked); },
  });
  const [copied, setCopied] = useState(false);
  const token = invite.data && "token" in invite.data ? invite.data.token : null;
  const link = token ? `${SITE_ORIGIN}/collab/${token}` : "";
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={cc.title} dir={dir} onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-t-3xl border border-purple-400/40 bg-[#0d0819]/95 p-5 text-foreground shadow-[0_0_50px_-8px_rgba(168,85,247,.6)] backdrop-blur-2xl sm:rounded-3xl"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
        <button onClick={onClose} aria-label="close" className="absolute end-3 top-3 grid h-8 w-8 place-items-center rounded-full text-foreground/60 hover:bg-foreground/10"><X size={18} /></button>
        <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Users className="text-cyan-300" size={20} /> {cc.title}</h2>
        <p className="mt-1 text-sm text-foreground/65">{cc.sub}</p>
        {invite.isPending ? (
          <div className="grid place-items-center py-10"><Loader2 className="animate-spin text-purple-700 dark:text-purple-300" /></div>
        ) : invite.data && "notReady" in invite.data ? (
          <p className="py-8 text-center text-sm text-amber-700 dark:text-amber-300">{cc.notReady}</p>
        ) : !link ? (
          <p className="py-8 text-center text-sm text-amber-700 dark:text-amber-300">{cc.invalid}</p>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-foreground/10 bg-black/40 p-1.5 ps-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-xs text-cyan-100">{link.replace(/^https?:\/\//, "")}</span>
              <button onClick={() => { void navigator.clipboard.writeText(link); setCopied(true); toast.success(cc.copied); setTimeout(() => setCopied(false), 1600); }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${copied ? "bg-emerald-500" : "bg-gradient-to-r from-purple-600 to-cyan-500"}`}>
                {copied ? <Check size={15} /> : <Copy size={15} />} {cc.copy}
              </button>
            </div>
            <div className="mt-4 flex flex-col items-center">
              <div className="rounded-2xl bg-white p-2.5 shadow-[0_0_30px_rgba(34,211,238,.35)]"><QrCode value={link} size={150} /></div>
              <span className="mt-1.5 text-xs text-foreground/55">{cc.scan}</span>
            </div>
            {peers.length > 1 && (
              <div className="mt-4">
                <div className="text-xs font-semibold text-foreground/55">{cc.online}</div>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {peers.map((p) => (
                    <li key={p.id} className="inline-flex items-center gap-1.5 rounded-full border border-foreground/10 bg-foreground/5 py-0.5 pe-2.5 ps-0.5 text-xs">
                      <span className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold" style={{ background: `hsl(${peerHue(p.id)} 70% 35%)` }}>{initials(p.name)}</span>
                      {p.name}{p.owner ? ` · ${cc.owner}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button onClick={() => revoke.mutate()} disabled={revoke.isPending} className="mt-4 inline-flex items-center gap-1.5 text-xs text-foreground/50 hover:text-rose-300">
              <RefreshCw size={12} /> {cc.revoke}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
