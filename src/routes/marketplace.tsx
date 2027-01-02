import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FadeRow } from "@/components/ui/fade-row";
import { MenuSelect } from "@/components/ui/menu-select";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpDown, BadgeCheck, Copy, Download, Eye, EyeOff, Flag, Loader2, Pencil, Play, Plus, Search, Sparkles, Store, Tag } from "lucide-react";
import { ReportDialog } from "@/components/ReportDialog";
import { REPORT_COPY } from "@/lib/reports";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { SAFETY_COPY, safetyErrorText } from "@/lib/moderation/safety-review";
import { claimFreeListing, cloneMarketplaceListing, createListing, getMyMarketState, getOwnedListingExport, listMarketplace, listMySellerListings, updateMyListing } from "@/lib/marketplace/marketplace.functions";
import { SHELF_COPY } from "@/lib/arcade/shelves";
import { MARKET_SORTS, MARKET_TABS, MARKET_VIEW_COPY, listingsForTab, manageErrorCode, myProducts, type MarketSort, type MarketTab, type SellerListing } from "@/lib/marketplace/views";
import { downloadProjectZip } from "@/lib/project-export";
import { dollarsToCents, editPriceProblem, formatListingPrice, listingAction, ownsListing, MARKET_CATEGORIES, MARKET_COPY, marketErrorCode, marketErrorText, validateListing, type Listing, type MarketCategory } from "@/lib/marketplace/rules";
import { CommunityArt } from "@/components/arcade/GameArt";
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
  // null until known, so a signed-in person never sees the sign-in card flash by.
  const [session, setSession] = useState<boolean | null>(null);
  const signedIn = session === true;
  const [cat, setCat] = useState<MarketCategory | "all">("all");
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<Listing | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);
  const v = MARKET_VIEW_COPY[lang] ?? MARKET_VIEW_COPY.en;
  const [tab, setTab] = useState<MarketTab>("discover");
  const [sort, setSort] = useState<MarketSort>("newest");
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(!!data.session));
  }, []);
  const { data, isLoading } = useQuery({ queryKey: ["marketplace"], queryFn: () => listFn(), staleTime: 30_000 });
  const mine = useQuery({ queryKey: ["my-market"], queryFn: () => mineFn(), enabled: signedIn, staleTime: 30_000 });
  const owned = useMemo(() => new Set(mine.data?.owned ?? []), [mine.data]);
  // The seller's own listings (any state): for "My listings", and their hidden ones in "My items".
  const sellerFn = useServerFn(listMySellerListings);
  const seller = useQuery({ queryKey: ["my-market-listings"], queryFn: () => sellerFn(), enabled: signedIn && tab !== "discover", staleTime: 30_000 });
  const shown = useMemo(() => {
    const base = tab === "mine" ? myProducts(data?.listings ?? [], owned, mine.data?.userId, seller.data?.listings ?? []) : tab === "manage" ? (seller.data?.listings ?? []) : (data?.listings ?? []);
    return listingsForTab(base, cat, q, sort);
  }, [tab, data, owned, mine.data, seller.data, cat, q, sort]);
  const tabLoading = tab === "discover" ? isLoading : session === null ? true : !signedIn ? false : tab === "mine" ? isLoading || mine.isLoading || seller.isLoading : seller.isLoading;
  const tabNotReady = tab === "manage" ? seller.data?.ready === false : data?.ready === false;
  // Until the marketplace is open, the page is only a clean "coming soon" (the shop stays in code, hidden).
  const marketOpen = data?.ready === true;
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
    onSuccess: (r) => downloadProjectZip(r.title, r.zipBase64),
    onError: (e) => toast.error(errText(e)),
  });

  return (
    <div className="min-h-screen pb-10" dir={dir}>
      <header className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
        {/* No bottom bar here: a clear way back to the Arcade. */}
        <Link to="/arcade" className="inline-flex w-full items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {(SHELF_COPY[lang] ?? SHELF_COPY.en).backToArcade}
        </Link>
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-4xl">
            <Store className="h-7 w-7 text-cyan-500 dark:text-cyan-300" /> {c.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{c.subtitle}</p>
        </div>
        {signedIn && marketOpen && (
          <button type="button" onClick={() => setSelling(true)} disabled={!data?.ready}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 text-sm font-bold text-white shadow-[0_0_18px_rgba(168,85,247,.4)] disabled:opacity-50">
            <Plus className="h-4 w-4" /> {c.sell}
          </button>
        )}
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 sm:px-6">
        {!marketOpen ? (
          isLoading ? (
            <div className="grid place-items-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden /></div>
          ) : (
            <div role="status" className="glass mx-auto max-w-lg rounded-3xl p-10 text-center">
              <Store className="mx-auto h-10 w-10 text-cyan-600 dark:text-cyan-300" aria-hidden />
              <p className="mt-3 font-display text-xl font-bold">{c.notReady}</p>
              <Link to="/arcade" className="mt-4 inline-block rounded-full border border-purple-400/40 bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:border-purple-400/70">
                {(SHELF_COPY[lang] ?? SHELF_COPY.en).backToArcade}
              </Link>
            </div>
          )
        ) : (
        <>
        <FadeRow role="tablist" aria-label={c.title} className="glass inline-flex max-w-full gap-1 rounded-full p-1">
          {MARKET_TABS.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {v.tabs[k]}
            </button>
          ))}
        </FadeRow>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="glass flex min-w-0 flex-1 items-center gap-2 rounded-full px-4 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} aria-label={c.search} className="min-w-0 flex-1 bg-transparent text-base outline-hidden sm:text-sm" />
          </label>
          <MenuSelect
            label={v.sortLabel}
            value={sort}
            onChange={setSort}
            options={MARKET_SORTS.map((k) => ({ value: k, label: v.sorts[k] }))}
            icon={<ArrowUpDown aria-hidden className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
            className="glass h-11 shrink-0 rounded-full border-transparent px-4 font-semibold"
          />
        </div>
        <FadeRow role="radiogroup" aria-label={c.title} className="-mx-1 flex gap-1.5 px-1">
          {(["all", ...MARKET_CATEGORIES] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={cat === k} onClick={() => setCat(k)}
              className={`cravio-chip shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${cat === k ? "border-purple-400/60 bg-purple-500/20 text-foreground shadow-[0_0_12px_rgba(168,85,247,.35)]" : "border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground"}`}>
              {k === "all" ? c.all : c.categories[k]}
            </button>
          ))}
        </FadeRow>

        {tab !== "discover" && session === false ? (
          <div className="glass rounded-3xl p-10 text-center">
            <Store className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">{v.signInFor}</p>
            <Link to="/auth" className="mt-3 inline-block rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">{v.signIn}</Link>
          </div>
        ) : tabLoading ? (
          <div className="grid place-items-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : shown.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center">
            <Store className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-display text-lg font-bold">{tabNotReady ? c.notReady : tab === "mine" ? v.mineEmpty : tab === "manage" ? v.manageEmpty : c.empty}</p>
            {tab === "discover" && <p className="text-sm text-muted-foreground">{c.emptyBody}</p>}
            {tab === "discover" && <Link to="/arcade" className="mt-3 inline-block text-sm font-semibold text-purple-600 hover:underline dark:text-purple-300">Arcade {dir === "rtl" ? "←" : "→"}</Link>}
          </div>
        ) : tab === "manage" ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(shown as SellerListing[]).map((l) => <ManageCard key={l.id} l={l} price={price(l)} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((l) => (
              <button key={l.id} type="button" onClick={() => setDetail(l)} className="glass group min-w-0 overflow-hidden rounded-2xl text-start transition hover:-translate-y-0.5">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <CommunityArt id={l.id} name={l.title} image={l.cover} slug={l.slug} />
                  <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white" style={{ color: "#fff" }}>{c.categories[l.category]}</span>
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
        </>
        )}
      </main>

      <GlassSheet open={!!detail} onClose={() => setDetail(null)} dir={dir} title={detail?.title ?? ""} icon={<Tag className="h-5 w-5 text-cyan-300" />} closeLabel="close">
        {detail && (() => {
          const action = listingAction(detail, ownsListing(owned.has(detail.id), detail.sellerId, mine.data?.userId));
          return (
            <>
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl">
                <CommunityArt key={detail.id} id={detail.id} name={detail.title} image={detail.cover} slug={detail.slug} />
              </div>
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

/** One of the seller's own listings: its state, inline title/description/price editing, hide or show. */
function ManageCard({ l, price }: { l: SellerListing; price: string }) {
  const { lang } = useI18n();
  const c = MARKET_COPY[lang] ?? MARKET_COPY.en;
  const v = MARKET_VIEW_COPY[lang] ?? MARKET_VIEW_COPY.en;
  const safety = SAFETY_COPY[lang] ?? SAFETY_COPY.en;
  const qc = useQueryClient();
  const updateFn = useServerFn(updateMyListing);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(l.title);
  const [description, setDescription] = useState(l.description);
  const [dollars, setDollars] = useState(String(l.priceCents / 100));
  const verified = l.sellerVerified;
  const priceCents = dollarsToCents(dollars);
  const priceProblem = editPriceProblem(l.priceCents, priceCents, verified);
  const reset = () => { setTitle(l.title); setDescription(l.description); setDollars(String(l.priceCents / 100)); };
  const errText = (e: unknown) => {
    const code = manageErrorCode(e instanceof Error ? e.message : "");
    if (code === "notReady") return c.notReady;
    if (code === "underReview") return v.underReview;
    if (code === "safety") return v.safety;
    if (code === "title" || code === "description" || code === "price" || code === "verifiedOnly") return c.problems[code];
    return c.unavailable;
  };
  const done = () => {
    void qc.invalidateQueries({ queryKey: ["my-market-listings"] });
    void qc.invalidateQueries({ queryKey: ["marketplace"] });
  };
  const save = useMutation({
    mutationFn: () => updateFn({ data: { listingId: l.id, title, description, ...(priceCents !== l.priceCents ? { priceCents } : {}) } }),
    onSuccess: (r) => { if (r.pending) toast(safety.pending, { duration: 8000 }); else toast.success(v.saved); setEditing(false); done(); },
    onError: (e) => toast.error(errText(e)),
  });
  const toggle = useMutation({
    mutationFn: (visible: boolean) => updateFn({ data: { listingId: l.id, visible } }),
    onSuccess: (_r, visible) => { toast.success(visible ? v.shownToast : v.hiddenToast); done(); },
    onError: (e) => toast.error(errText(e)),
  });
  const state = l.review === "pending" ? v.pending : l.review === "removed" ? v.removed : l.visible ? v.live : v.hidden;
  const tone = l.visible ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : l.review !== "none" ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300" : "border-border bg-foreground/5 text-muted-foreground";
  const field = "w-full rounded-xl border border-border bg-foreground/[0.04] px-3 py-2 text-base text-foreground outline-none focus:border-primary/60 sm:text-sm";
  return (
    <div className="glass flex min-w-0 flex-col gap-3 rounded-2xl p-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-xl">
          <CommunityArt id={l.id} name={l.title} image={l.cover} slug={l.slug} small />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-bold" dir="auto">{l.title}</p>
          <p className="text-xs text-muted-foreground">{c.categories[l.category]} · <span dir="ltr">{price}</span></p>
          <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{state}</span>
        </div>
      </div>
      {editing ? (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (!priceProblem) save.mutate(); }}>
          <label className="text-xs font-semibold text-muted-foreground">{c.listingTitle}
            <input className={`${field} mt-1`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} dir="auto" />
          </label>
          <label className="text-xs font-semibold text-muted-foreground">{c.description}
            <textarea className={`${field} mt-1 min-h-20`} value={description} maxLength={1200} onChange={(e) => setDescription(e.target.value)} dir="auto" />
          </label>
          <label className="text-xs font-semibold text-muted-foreground">{c.price}
            <input className={`${field} mt-1 disabled:opacity-60`} type="number" inputMode="decimal" min={0} max={500} step="0.01" value={dollars} disabled={!verified} onChange={(e) => setDollars(e.target.value)} dir="ltr" aria-describedby={`price-hint-${l.id}`} />
          </label>
          <p id={`price-hint-${l.id}`} className={`text-[11px] ${priceProblem ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"}`}>
            {priceProblem ? c.problems[priceProblem] : verified ? c.priceHint : c.verifiedOnly}
          </p>
          <div className="flex gap-2">
            <button type="submit" disabled={save.isPending || title.trim().length < 2 || !!priceProblem} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {v.save}
            </button>
            <button type="button" onClick={() => { setEditing(false); reset(); }} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/80 hover:bg-foreground/5">{v.cancel}</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { reset(); setEditing(true); }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold text-foreground/85 hover:bg-foreground/5">
            <Pencil className="h-3.5 w-3.5" /> {v.edit}
          </button>
          {l.review !== "removed" && (
            <button type="button" disabled={toggle.isPending || (!l.visible && l.review === "pending")} onClick={() => toggle.mutate(!l.visible)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold text-foreground/85 hover:bg-foreground/5 disabled:opacity-50">
              {toggle.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : l.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {l.visible ? v.hide : v.show}
            </button>
          )}
          {l.slug && (
            <Link to="/p/$publishSlug" params={{ publishSlug: l.slug }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold text-foreground/85 hover:bg-foreground/5">
              <Play className="h-3.5 w-3.5" /> {c.open}
            </Link>
          )}
        </div>
      )}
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
      void qc.invalidateQueries({ queryKey: ["my-market-listings"] });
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
          <div className="text-xs font-semibold text-white/70">{c.pick}
            <MenuSelect
              label={c.pick}
              value={projectId}
              onChange={(id) => {
                const p = published.find((x) => x.id === id);
                setProjectId(id);
                if (p && !title) setTitle(p.name.slice(0, 80));
                if (p?.tagline && !description) setDescription(p.tagline);
              }}
              options={[{ value: "", label: "—" }, ...published.map((p) => ({ value: p.id, label: <span dir="auto">{p.name}</span> }))]}
              className={`${field} mt-1 flex h-auto`}
            />
          </div>
          <label className="text-xs font-semibold text-white/70">{c.listingTitle}
            <input className={`${field} mt-1`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="text-xs font-semibold text-white/70">{c.description}
            <textarea className={`${field} mt-1 min-h-20`} value={description} maxLength={1200} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <div className="text-xs font-semibold text-white/70">{c.category}
              <MenuSelect
                label={c.category}
                value={category}
                onChange={setCategory}
                options={MARKET_CATEGORIES.map((k) => ({ value: k, label: c.categories[k] }))}
                className={`${field} mt-1 flex h-auto`}
              />
            </div>
            <label className="text-xs font-semibold text-white/70">{c.price}
              <input className={`${field} mt-1`} type="number" inputMode="decimal" min={0} max={verified ? 500 : 0} step="0.01" value={dollars} disabled={!verified} onChange={(e) => setDollars(e.target.value)} dir="ltr" />
            </label>
          </div>
          <p className="text-[11px] text-white/50">{verified ? c.priceHint : c.verifiedOnly}</p>
          {projectId && problems.length > 0 && <p className="text-xs text-amber-700 dark:text-amber-300">{c.problems[problems[0]!]}</p>}
          <button type="submit" disabled={!projectId || problems.length > 0 || save.isPending}
            className="rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-sm font-bold disabled:opacity-50">
            {save.isPending ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : c.publish}
          </button>
        </form>
      )}
    </GlassSheet>
  );
}
