import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Copy, Download, Flag, Loader2, Play, Plus, Search, Sparkles, Store, Tag } from "lucide-react";
import { ReportDialog } from "@/components/ReportDialog";
import { REPORT_COPY } from "@/lib/reports";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { SAFETY_COPY, safetyErrorText } from "@/lib/moderation/safety-review";
import { claimFreeListing, cloneMarketplaceListing, createListing, getMyMarketState, getOwnedListingExport, listMarketplace } from "@/lib/marketplace/marketplace.functions";
import { downloadProjectZip } from "@/lib/project-export";
import { filterListings, formatListingPrice, listingAction, ownsListing, MARKET_CATEGORIES, MARKET_COPY, marketErrorCode, marketErrorText, validateListing, type Listing, type MarketCategory } from "@/lib/marketplace/rules";
import { GlassSheet } from "@/components/GlassSheet";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Cravio Marketplace · Templates, kits, games and apps" },
      { name: "description", content: "Templates, kits, games and apps from verified Cravio creators." },
      { property: "og:title", content: "Cravio Marketplace" },
    ],
  }),
  component: MarketplacePage,
});

function MarketplacePage() {
  const { lang, dir } = useI18n();
  const c = MARKET_COPY[lang] ?? MARKET_COPY.en;
  const qc = useQueryClient();
  const listFn = useServerFn(listMarketplace);
  const mineFn = useServerFn(getMyMarketState);
  const claimFn = useServerFn(claimFreeListing);
  const cloneFn = useServerFn(cloneMarketplaceListing);
  const exportFn = useServerFn(getOwnedListingExport);
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState(false);
  const [cat, setCat] = useState<MarketCategory | "all">("all");
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<Listing | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  const { data, isLoading } = useQuery({ queryKey: ["marketplace"], queryFn: () => listFn(), staleTime: 30_000 });
  const mine = useQuery({ queryKey: ["my-market"], queryFn: () => mineFn(), enabled: signedIn, staleTime: 30_000 });
  const owned = useMemo(() => new Set(mine.data?.owned ?? []), [mine.data]);
  const shown = useMemo(() => filterListings(data?.listings ?? [], cat, q), [data, cat, q]);
  const price = (l: Listing) => formatListingPrice(l.priceCents, lang, c.free);
  const claim = useMutation({
    mutationFn: (id: string) => claimFn({ data: { listingId: id } }),
    onSuccess: () => {
      toast.success(c.claimed);
      void qc.invalidateQueries({ queryKey: ["my-market"] });
    },
    onError: (e) => toast.error(marketErrorText(marketErrorCode(e instanceof Error ? e.message : ""), c)),
  });
  const errText = (e: unknown) => marketErrorText(marketErrorCode(e instanceof Error ? e.message : ""), c);
  // Owned: an editable copy in the builder…
  const clone = useMutation({
    mutationFn: (id: string) => cloneFn({ data: { listingId: id } }),
    onSuccess: (r) => {
      toast.success(c.cloned);
      setDetail(null);
      void navigate({ to: "/build/$projectId", params: { projectId: r.id } });
    },
    onError: (e) => toast.error(errText(e)),
  });
  // …and the standalone HTML as a ZIP (no Pro plan needed: the person owns it).
  const zip = useMutation({
    mutationFn: (id: string) => exportFn({ data: { listingId: id } }),
    onSuccess: (r) => downloadProjectZip(r.title, r.code, true),
    onError: (e) => toast.error(errText(e)),
  });

  return (
    <div className="min-h-screen pb-28" dir={dir}>
      <header className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-4xl">
            <Store className="h-7 w-7 text-cyan-500 dark:text-cyan-300" /> {c.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{c.subtitle}</p>
        </div>
        {signedIn && (
          <button type="button" onClick={() => setSelling(true)} disabled={!data?.ready}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 text-sm font-bold text-white shadow-[0_0_18px_rgba(168,85,247,.4)] disabled:opacity-50">
            <Plus className="h-4 w-4" /> {c.sell}
          </button>
        )}
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 sm:px-6">
        <label className="glass flex items-center gap-2 rounded-full px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} aria-label={c.search} className="min-w-0 flex-1 bg-transparent outline-hidden" />
        </label>
        <div role="radiogroup" aria-label={c.title} className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {(["all", ...MARKET_CATEGORIES] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={cat === k} onClick={() => setCat(k)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${cat === k ? "border-purple-400/60 bg-purple-500/20 text-foreground shadow-[0_0_12px_rgba(168,85,247,.35)]" : "border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground"}`}>
              {k === "all" ? c.all : c.categories[k]}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid place-items-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : shown.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center">
            <Store className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-display text-lg font-bold">{data?.ready === false ? c.notReady : c.empty}</p>
            <p className="text-sm text-muted-foreground">{c.emptyBody}</p>
            <Link to="/arcade" className="mt-3 inline-block text-sm font-semibold text-purple-600 hover:underline dark:text-purple-300">Arcade {dir === "rtl" ? "←" : "→"}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((l) => (
              <button key={l.id} type="button" onClick={() => setDetail(l)} className="glass group min-w-0 overflow-hidden rounded-2xl text-start transition hover:-translate-y-0.5">
                <div className="relative aspect-[16/10] bg-gradient-to-br from-purple-700/40 via-fuchsia-600/20 to-cyan-500/30">
                  {l.cover && <img src={l.cover} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">{c.categories[l.category]}</span>
                  <span className="absolute end-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-black">{price(l)}</span>
                </div>
                <div className="space-y-1 p-3">
                  <p className="truncate font-display font-bold">{l.title}</p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                    {c.by} {l.sellerName}
                    {l.sellerVerified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-cyan-500 dark:text-cyan-300" aria-label={c.verified} />}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      <GlassSheet open={!!detail} onClose={() => setDetail(null)} dir={dir} title={detail?.title ?? ""} icon={<Tag className="h-5 w-5 text-cyan-300" />} closeLabel="close">
        {detail && (() => {
          const action = listingAction(detail, ownsListing(owned.has(detail.id), detail.sellerId, mine.data?.userId));
          return (
            <>
              {detail.cover && <img src={detail.cover} alt="" className="aspect-[16/10] w-full rounded-2xl object-cover" />}
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">{c.categories[detail.category]}</span>
                <span className="text-2xl font-black" dir="ltr">{price(detail)}</span>
              </div>
              <p className="flex items-center gap-1 text-sm text-white/70">
                {c.by} {detail.sellerName}
                {detail.sellerVerified && <span className="inline-flex items-center gap-0.5 text-cyan-300"><BadgeCheck className="h-4 w-4" /> {c.verified}</span>}
              </p>
              {detail.description && <p className="whitespace-pre-line text-sm text-white/75">{detail.description}</p>}
              {(action === "getFree" || action === "checkoutSoon" || action === "owned") && (
                <p className="flex items-start gap-2 rounded-xl border border-purple-400/25 bg-purple-500/10 px-3 py-2 text-xs text-foreground/85">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-500 dark:text-purple-300" /> {c.includesNote}
                </p>
              )}
              {action === "checkoutSoon" && <p className="rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] px-3 py-2 text-xs text-cyan-100/85">{c.checkoutSoonBody}</p>}
              {action === "owned" && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">✓ {c.owned}</p>}
              <div className="flex flex-wrap gap-2">
                {action === "getFree" && (
                  signedIn ? (
                    <button type="button" disabled={claim.isPending} onClick={() => claim.mutate(detail.id)} className="flex-1 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold disabled:opacity-60">
                      {claim.isPending ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : c.getFree}
                    </button>
                  ) : (
                    <Link to="/auth" className="flex-1 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-center text-sm font-bold">{c.getFree}</Link>
                  )
                )}
                {action === "owned" && (
                  <button type="button" disabled={clone.isPending} onClick={() => clone.mutate(detail.id)} className="on-accent inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                    {clone.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                    {clone.isPending ? c.cloning : c.cloneToEdit}
                  </button>
                )}
                {action === "checkoutSoon" && <button type="button" disabled className="flex-1 rounded-full border border-white/15 px-4 py-2.5 text-sm font-bold text-white/70">{c.checkoutSoon}</button>}
                {action === "unavailable" && <span className="flex-1 text-center text-sm text-white/60">{c.unavailable}</span>}
                {action === "owned" && (
                  <button type="button" disabled={zip.isPending} onClick={() => zip.mutate(detail.id)} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/10 disabled:opacity-60">
                    {zip.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    {c.downloadZip}
                  </button>
                )}
                {detail.slug && (
                  <Link to="/p/$publishSlug" params={{ publishSlug: detail.slug }} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
                    <Play className="h-4 w-4" /> {c.open}
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setReportId(detail.id);
                  setDetail(null);
                }}
                className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-white/55 transition hover:text-red-300"
              >
                <Flag className="h-3.5 w-3.5" /> {REPORT_COPY[lang].title}
              </button>
            </>
          );
        })()}
      </GlassSheet>

      <ReportDialog open={!!reportId} onClose={() => setReportId(null)} targetType="marketplace" targetId={reportId ?? ""} />
      {signedIn && <SellSheet open={selling} onClose={() => setSelling(false)} verified={!!mine.data?.verified} published={mine.data?.published ?? []} />}
    </div>
  );
}

function SellSheet({ open, onClose, verified, published }: { open: boolean; onClose: () => void; verified: boolean; published: { id: string; name: string; tagline: string | null }[] }) {
  const { lang, dir } = useI18n();
  const c = MARKET_COPY[lang] ?? MARKET_COPY.en;
  const safety = SAFETY_COPY[lang] ?? SAFETY_COPY.en;
  const qc = useQueryClient();
  const createFn = useServerFn(createListing);
  const [projectId, setProjectId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<MarketCategory>("game");
  const [dollars, setDollars] = useState("0");
  const priceCents = Math.round((Number.parseFloat(dollars) || 0) * 100);
  const problems = validateListing({ title, description, category, priceCents }, verified);
  const save = useMutation({
    mutationFn: () => createFn({ data: { projectId, title, description, category, priceCents } }),
    onSuccess: (r) => {
      if (r.pending) toast(safety.pending, { duration: 8000 });
      else toast.success(c.published);
      void qc.invalidateQueries({ queryKey: ["marketplace"] });
      onClose();
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : "";
      toast.error(safetyErrorText(msg, safety) ?? marketErrorText(marketErrorCode(msg), c));
    },
  });
  const field = "w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none focus:border-purple-400/60";
  return (
    <GlassSheet open={open} onClose={onClose} dir={dir} title={c.sellTitle} icon={<Store className="h-5 w-5 text-cyan-300" />} closeLabel="close">
      {published.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-4 text-center text-sm text-white/60">{c.pickEmpty}</p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (projectId && !problems.length) save.mutate(); }}>
          <label className="text-xs font-semibold text-white/70">{c.pick}
            <select className={`${field} mt-1`} value={projectId} onChange={(e) => {
              const p = published.find((x) => x.id === e.target.value);
              setProjectId(e.target.value);
              if (p && !title) setTitle(p.name.slice(0, 80));
              if (p?.tagline && !description) setDescription(p.tagline);
            }}>
              <option value="">—</option>
              {published.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-white/70">{c.listingTitle}
            <input className={`${field} mt-1`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="text-xs font-semibold text-white/70">{c.description}
            <textarea className={`${field} mt-1 min-h-20`} value={description} maxLength={1200} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-white/70">{c.category}
              <select className={`${field} mt-1`} value={category} onChange={(e) => setCategory(e.target.value as MarketCategory)}>
                {MARKET_CATEGORIES.map((k) => <option key={k} value={k}>{c.categories[k]}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-white/70">{c.price}
              <input className={`${field} mt-1`} type="number" inputMode="decimal" min={0} max={verified ? 500 : 0} step="0.01" value={dollars} disabled={!verified} onChange={(e) => setDollars(e.target.value)} dir="ltr" />
            </label>
          </div>
          <p className="text-[11px] text-white/50">{verified ? c.priceHint : c.verifiedOnly}</p>
          {projectId && problems.length > 0 && <p className="text-xs text-amber-300">{c.problems[problems[0]!]}</p>}
          <button type="submit" disabled={!projectId || problems.length > 0 || save.isPending}
            className="rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold disabled:opacity-50">
            {save.isPending ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : c.publish}
          </button>
        </form>
      )}
    </GlassSheet>
  );
}
