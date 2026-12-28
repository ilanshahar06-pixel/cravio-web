// The owner's control drawer for the Arcade showcase: pin the #1 spot, feature or unpublish
// creations. It renders only for accounts the server confirms as super-admin, and every action
// is checked again on the server.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Crown, EyeOff, ShieldCheck, Loader2, Pin, PinOff, ShieldAlert, Star, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useCreatorAccount } from "@/lib/creator-account";
import { communityCopy } from "@/lib/community/copy";
import {
  adminListShowcase,
  adminSetFeatured,
  adminSetPin,
  adminUnpublish,
  getAdminStatus,
} from "@/lib/community/community.functions";
import { cravioConfirm } from "@/components/ConfirmHost";
import { STAFF_COPY } from "@/lib/staff/permissions";

/** Whether the signed-in person is a super-admin, as the server says. False while unknown. */
export function useSuperAdmin(): boolean {
  const { data: viewerId } = useCreatorAccount();
  const statusFn = useServerFn(getAdminStatus);
  const { data } = useQuery({
    queryKey: ["super-admin", viewerId],
    queryFn: () => statusFn(),
    enabled: !!viewerId,
    staleTime: 10 * 60_000,
    retry: false,
  });
  return !!data?.admin;
}

export function SuperAdminButton() {
  const admin = useSuperAdmin();
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  if (!admin) return null;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/60 bg-yellow-400/10 px-3 py-1.5 text-xs font-semibold text-yellow-200 shadow-[0_0_14px_rgba(250,204,21,.35)]"
      >
        <Crown className="h-3.5 w-3.5" /> {communityCopy(lang).adminOpen}
      </button>
      {open && <SuperAdminDrawer onClose={() => setOpen(false)} />}
    </>
  );
}

export function SuperAdminDrawer({ onClose }: { onClose: () => void }) {
  const { lang, dir } = useI18n();
  const c = communityCopy(lang);
  const qc = useQueryClient();
  const listFn = useServerFn(adminListShowcase);
  const pinFn = useServerFn(adminSetPin);
  const featFn = useServerFn(adminSetFeatured);
  const unpubFn = useServerFn(adminUnpublish);
  const list = useQuery({ queryKey: ["admin-showcase"], queryFn: () => listFn() });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-showcase"] });
    void qc.invalidateQueries({ queryKey: ["published-games"] });
    void qc.invalidateQueries({ queryKey: ["showcase-pin"] });
    void qc.invalidateQueries({ queryKey: ["featured-ids"] });
  };
  const onError = (e: Error) =>
    toast.error(e.message === "migration" ? c.needsMigration : c.failed);
  const pin = useMutation({
    mutationFn: (projectId: string | null) => pinFn({ data: { projectId } }),
    onSuccess: () => {
      toast.success(c.done);
      refresh();
    },
    onError,
  });
  const feature = useMutation({
    mutationFn: (v: { id: string; featured: boolean }) => featFn({ data: v }),
    onSuccess: () => {
      toast.success(c.done);
      refresh();
    },
    onError,
  });
  const unpublish = useMutation({
    mutationFn: (id: string) => unpubFn({ data: { id } }),
    onSuccess: () => {
      toast.success(c.done);
      refresh();
    },
    onError,
  });
  const busy = pin.isPending || feature.isPending || unpublish.isPending;

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        dir={dir}
        role="dialog"
        aria-label={c.adminTitle}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-s border-yellow-300/40 bg-[#0b0816]/95 shadow-[0_0_50px_rgba(250,204,21,.18)]"
      >
        <header className="flex items-center gap-3 border-b border-white/10 p-4">
          <Crown className="h-6 w-6 text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,.8)]" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg">{c.adminTitle}</h2>
            <p className="text-xs text-muted-foreground">{c.adminSub}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="close"
            className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <Link
          to="/staff"
          onClick={onClose}
          className="mx-4 mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20"
        >
          <ShieldCheck className="h-4 w-4" /> {(STAFF_COPY[lang] ?? STAFF_COPY.en).title}
        </Link>

        {list.data && !list.data.migrated && (
          <p className="m-4 flex items-start gap-2 rounded-xl border border-amber-300/40 bg-amber-400/10 p-3 text-xs text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0" /> {c.needsMigration}
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {list.isPending ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : list.isError ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{c.failed}</p>
          ) : !list.data.items.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{c.empty}</p>
          ) : (
            <ul className="space-y-2">
              {list.data.items.map((it) => {
                const pinned = list.data.pin === it.id;
                return (
                  <li
                    key={it.id}
                    className={`rounded-2xl border p-3 ${pinned ? "border-yellow-300/70 bg-yellow-400/10 shadow-[0_0_18px_rgba(250,204,21,.25)]" : "border-white/10 bg-white/[.03]"}`}
                  >
                    <div className="flex items-center gap-2">
                      {pinned && (
                        <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-bold text-black">
                          #1
                        </span>
                      )}
                      {it.featured && <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" />}
                      <a
                        href={it.publish_slug ? `/p/${it.publish_slug}` : undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 flex-1 truncate font-semibold hover:underline"
                      >
                        {it.name}
                      </a>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {it.creator_name}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <button
                        disabled={busy}
                        onClick={() => pin.mutate(pinned ? null : it.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${pinned ? "border border-yellow-300/60 text-yellow-200" : "bg-yellow-400 text-black"}`}
                      >
                        {pinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                        {pinned ? c.unpin : c.pin}
                      </button>
                      <button
                        disabled={busy || !list.data.migrated}
                        onClick={() => feature.mutate({ id: it.id, featured: !it.featured })}
                        className="inline-flex items-center gap-1 rounded-full border border-purple-400/50 px-3 py-1 text-purple-100 disabled:opacity-40"
                      >
                        {it.featured ? c.unfeature : c.feature}
                      </button>
                      <button
                        disabled={busy}
                        onClick={async () => {
                          if (await cravioConfirm(c.confirmUnpublish(it.name)))
                            unpublish.mutate(it.id);
                        }}
                        className="ms-auto inline-flex items-center gap-1 rounded-full border border-red-400/50 px-3 py-1 text-red-300"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> {c.unpublish}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
