// The share sheet for any creation: the creator's card (name, verified mark, follow, counts), a large
// scannable QR code, WhatsApp / Telegram / X and copy link. One component for the published page,
// the builder, the launch window and every creation's "•••" menu, in Dark Glass and Light Frost.

import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, BellPlus, Check, Copy, Eye, Gamepad2, Image as ImageIcon, Loader2, Lock, Send, Users, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { shareUrl } from "@/lib/share-links";
import { shareMessage, sharePageCopy } from "@/lib/share-page";
import { canFollow, creatorInitials } from "@/lib/creator-rules";
import { useCreatorAccount } from "@/lib/creator-account";
import { getCreatorCard } from "@/lib/creators.functions";
import { QrCode } from "@/components/QrCode";
import { SharePosterDialog } from "@/components/SharePosterDialog";
import { POSTER_COPY } from "@/lib/share-poster";

export type Creator = {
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

/** `iconOnlyMobile`: on narrow phones only the icon shows (the label stays for screen readers). */
export function FollowButton({ creator, small = false, iconOnlyMobile = false }: { creator: Creator; small?: boolean; iconOnlyMobile?: boolean }) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const { viewerId, following, follow } = useFollow(creator);
  if (viewerId === creator.id) return null;
  const size = `${small ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"}${iconOnlyMobile ? " max-sm:px-2" : ""}`;
  const label = (text: string) => <span className={iconOnlyMobile ? "max-sm:sr-only" : undefined}>{text}</span>;
  if (!viewerId)
    return (
      <Link to="/auth" className={`on-accent shrink-0 rounded-full bg-purple-600 font-semibold text-white hover:bg-purple-500 ${size}`}>
        <BellPlus size={12} className="inline" /> {label(c.follow)}
      </Link>
    );
  return (
    <button
      onClick={() => follow.mutate()}
      disabled={follow.isPending}
      aria-pressed={following}
      title={iconOnlyMobile ? (following ? c.following : c.follow) : undefined}
      className={`shrink-0 rounded-full font-semibold transition ${size} ${following ? "border border-cyan-500/50 text-cyan-700 dark:border-cyan-300/50 dark:text-cyan-200" : "on-accent bg-purple-600 text-white hover:bg-purple-500"}`}
    >
      {follow.isPending ? (
        <Loader2 size={13} className="animate-spin" />
      ) : following ? (
        <>
          <Check size={12} className="inline" /> {label(c.following)}
        </>
      ) : (
        <>
          <BellPlus size={12} className="inline" /> {label(c.follow)}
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
        <span className="on-accent grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white bg-gradient-to-br from-purple-600 to-cyan-500 text-lg font-bold shadow-[0_0_18px_-4px_rgba(168,85,247,.9)]">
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
            {creator.verified && <BadgeCheck size={15} className="shrink-0 text-cyan-600 dark:text-cyan-300" />}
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
          <div key={label} className="rounded-xl border border-white/10 bg-black/30 py-2">
            <Icon size={14} className="mx-auto text-purple-700 dark:text-purple-300" />
            <dd className="mt-1 text-sm font-bold">{n(value)}</dd>
            <dt className="text-[10px] text-white/50">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SharePanel({ url, name }: { url: string; name: string }) {
  const { lang } = useI18n();
  const c = GROWTH_COPY[lang];
  const sp = sharePageCopy(lang);
  const [copied, setCopied] = useState(false);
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
          className={`on-accent flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition-all duration-300 ${copied ? "scale-105 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,.6)]" : "bg-purple-600 hover:bg-purple-500"}`}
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

/** The creator card, loaded when only the creator's id is known (or the viewer's own). */
function useCreatorCard(creator: Creator | undefined, creatorId: string | null | undefined) {
  const cardFn = useServerFn(getCreatorCard);
  const id = creator?.id ?? creatorId ?? null;
  const { data } = useQuery({
    queryKey: ["creator-card", id],
    enabled: !creator && !!id,
    queryFn: () => cardFn({ data: { creatorId: id! } }),
    staleTime: 60_000,
  });
  return creator ?? data ?? null;
}

/**
 * The sheet's contents, for a dialog of its own (`ShareSheet`) or inside another window.
 * `creator` when already known; else `creatorId`; else the signed-in viewer (sharing their own).
 */
export function ShareSheetBody({ url, name, creator, creatorId, isPublic = true, cover, tagline, brand = true }: { url: string; name: string; creator?: Creator; creatorId?: string | null; isPublic?: boolean; /** For the share poster. */ cover?: string | null; tagline?: string | null; brand?: boolean }) {
  const { lang, locale } = useI18n();
  const sp = sharePageCopy(lang);
  const { data: viewerId = null } = useCreatorAccount();
  const card = useCreatorCard(creator, creatorId ?? viewerId);
  const [poster, setPoster] = useState(false);
  return (
    <div className="space-y-4">
      {card && <CreatorBadge creator={card} locale={locale} />}
      {!isPublic && (
        <p className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
          <Lock size={14} className="mt-0.5 shrink-0" /> {sp.privateNote}
        </p>
      )}
      <SharePanel url={url} name={name} />
      {/^https?:\/\//.test(url) && (
        <button
          type="button"
          onClick={() => setPoster(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-purple-600/25 to-cyan-500/25 py-3 text-sm font-semibold text-white shadow-[0_0_18px_-6px_rgba(34,211,238,.7)] transition hover:brightness-125"
        >
          <ImageIcon size={16} /> {POSTER_COPY[lang].create}
        </button>
      )}
      {poster && (
        <SharePosterDialog
          open
          onClose={() => setPoster(false)}
          info={{ url, title: name, tagline: tagline ?? null, creator: card?.name ?? null, cover: cover ?? null, brand }}
        />
      )}
    </div>
  );
}

/** The share sheet as its own window: a bottom sheet on phones, a centred card on larger screens. */
export function ShareSheet({ open, onClose, url, name, creator, creatorId, isPublic = true, brand = true, children }: { open: boolean; onClose: () => void; url: string; name: string; creator?: Creator; creatorId?: string | null; isPublic?: boolean; brand?: boolean; children?: ReactNode }) {
  const { lang, dir } = useI18n();
  const c = GROWTH_COPY[lang];
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          dir={dir}
          aria-describedby={undefined}
          onClick={(e) => e.stopPropagation()}
          className="share-sheet fixed inset-x-0 bottom-0 z-[91] mx-auto max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl border border-white/10 bg-[#100a1e]/95 p-4 text-white shadow-[0_0_60px_-10px_rgba(168,85,247,.55)] outline-none backdrop-blur-2xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <DialogPrimitive.Title className="min-w-0 truncate font-display text-lg">
              {c.share} · <span className="text-white/60">{name}</span>
            </DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label={c.close} className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/10">
              <X size={18} />
            </DialogPrimitive.Close>
          </div>
          {children}
          <ShareSheetBody url={url} name={name} creator={creator} creatorId={creatorId} isPublic={isPublic} brand={brand} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
