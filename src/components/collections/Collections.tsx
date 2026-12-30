// Creator Collections (profile shelves + owner editor), Featured Picks (Arcade) and the staff curator.
import { useEscape } from "@/hooks/useEscape";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, FolderHeart, Library, Loader2, Lock, Plus, Sparkles, Star, StarOff, Trash2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fill } from "@/lib/teaser";
import { cravioConfirm } from "@/components/ConfirmHost";
import { COLLECTION_DESC_MAX, COLLECTION_TITLE_MAX, collectionsCopy, collectionTitleProblem, moveItem, type CollectionCard, type CollectionsCopy } from "@/lib/collections/collections";
import { deleteCollection, getFeaturedPicks, listCreatorCollections, listMyCollections, saveCollection, staffListCollections, staffSetCollectionFeatured } from "@/lib/collections/collections.functions";

const errText = (c: CollectionsCopy, e: unknown) => {
  const m = e instanceof Error ? e.message : "";
  if (m === "migration") return c.comingSoon;
  if (m === "title") return c.errors.title;
  if (m === "titleLong") return c.errors.titleLong;
  if (m === "limit") return c.errors.limit;
  if (m === "notFound") return c.errors.notFound;
  return c.failed;
};

function Shelf({ col, c, showCreator }: { col: CollectionCard; c: CollectionsCopy; showCreator?: boolean }) {
  return (
    <article className="glass rounded-2xl p-4">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 truncate font-semibold" dir="auto">
            {!col.isPublic && <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label={c.isPrivate} />}
            {col.title}
          </h3>
          {showCreator && col.creatorName && (
            <a href={`/creator/${col.ownerId}`} className="text-xs text-muted-foreground hover:text-foreground hover:underline" dir="auto">
              {fill(c.by, { name: col.creatorName })}
            </a>
          )}
          {col.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground" dir="auto">{col.description}</p>}
        </div>
        <span className="text-xs text-muted-foreground">{fill(c.count, { n: col.items.length })}</span>
      </header>
      <ul className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {col.items.map((it) => (
          <li key={it.id} className="w-36 shrink-0 snap-start">
            <a href={it.slug ? `/p/${it.slug}` : undefined} className="group block">
              <div className="aspect-video overflow-hidden rounded-xl border border-border bg-secondary">
                {it.thumbnail ? (
                  <img src={it.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                ) : (
                  <div className="grid h-full place-items-center text-primary"><Sparkles className="h-5 w-5" /></div>
                )}
              </div>
              <p className="mt-1.5 truncate text-xs font-medium group-hover:underline" dir="auto">{it.name}</p>
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Collections on /creator/$creatorId; the owner also gets the editor. */
export function CreatorCollections({ creatorId, own }: { creatorId: string; own: boolean }) {
  const { lang } = useI18n();
  const c = collectionsCopy(lang);
  const listFn = useServerFn(listCreatorCollections);
  const q = useQuery({ queryKey: ["creator-collections", creatorId], queryFn: () => listFn({ data: { creatorId } }), retry: false });
  const [open, setOpen] = useState(false);
  const r = q.data;
  // Before the migration, visitors see nothing; the owner sees "coming soon".
  if (q.isPending || q.isError || !r) return null;
  if (!r.ready && !own) return null;
  if (r.ready && !r.collections.length && !own) return null;
  return (
    <section aria-labelledby="creator-collections-h" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="creator-collections-h" className="flex items-center gap-2 font-display text-xl font-bold">
          <Library className="h-5 w-5 text-accent" /> {c.title}
        </h2>
        {own && r.ready && (
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-secondary">
            <FolderHeart className="h-3.5 w-3.5 text-primary" /> {c.manage}
          </button>
        )}
      </div>
      {!r.ready ? (
        <p className="glass rounded-2xl p-4 text-sm text-muted-foreground">{c.comingSoon}</p>
      ) : !r.collections.length ? (
        <p className="glass rounded-2xl p-4 text-sm text-muted-foreground">{c.ownerEmpty}</p>
      ) : (
        <div className="space-y-3">
          {r.collections.map((col) => (
            <Shelf key={col.id} col={col} c={c} />
          ))}
        </div>
      )}
      {open && <CollectionsManager creatorId={creatorId} onClose={() => setOpen(false)} />}
    </section>
  );
}

type Draft = { id?: string; title: string; description: string; isPublic: boolean; projectIds: string[] };

function CollectionsManager({ creatorId, onClose }: { creatorId: string; onClose: () => void }) {
  useEscape(true, onClose);
  const { lang, dir } = useI18n();
  const c = collectionsCopy(lang);
  const qc = useQueryClient();
  const myFn = useServerFn(listMyCollections);
  const saveFn = useServerFn(saveCollection);
  const delFn = useServerFn(deleteCollection);
  const q = useQuery({ queryKey: ["my-collections"], queryFn: () => myFn(), retry: false });
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["my-collections"] });
    void qc.invalidateQueries({ queryKey: ["creator-collections", creatorId] });
    void qc.invalidateQueries({ queryKey: ["featured-picks"] });
  };
  const save = useMutation({
    mutationFn: (d: Draft) => saveFn({ data: d }),
    onSuccess: () => {
      toast.success(c.saved);
      setDraft(null);
      refresh();
    },
    onError: (e) => toast.error(errText(c, e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      toast.success(c.removed);
      setDraft(null);
      refresh();
    },
    onError: (e) => toast.error(errText(c, e)),
  });
  const r = q.data;
  const names = new Map(r?.ready ? r.published.map((p) => [p.id, p.name]) : []);
  const titleProblem = draft && draft.title ? collectionTitleProblem(draft.title) : null;
  const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="collections-manager-h" dir={dir} className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="glass max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-4 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 id="collections-manager-h" className="font-display text-lg font-bold">{c.manage}</h2>
          <button type="button" onClick={onClose} aria-label={c.close} className="grid h-8 w-8 place-items-center rounded-full hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>
        {q.isPending ? (
          <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin" />
        ) : !r || !r.ready ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{q.isError ? c.failed : c.comingSoon}</p>
        ) : draft ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!collectionTitleProblem(draft.title)) save.mutate(draft);
            }}
          >
            <div>
              <label htmlFor="col-title" className="mb-1 block text-sm font-medium">{c.name}</label>
              <input id="col-title" required dir="auto" value={draft.title} maxLength={COLLECTION_TITLE_MAX + 10} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} aria-invalid={!!titleProblem} />
              {titleProblem && <p className="mt-1 text-[11px] text-destructive">{titleProblem === "long" ? c.errors.titleLong : c.errors.title}</p>}
            </div>
            <div>
              <label htmlFor="col-desc" className="mb-1 block text-sm font-medium">{c.description}</label>
              <textarea id="col-desc" dir="auto" rows={2} value={draft.description} maxLength={COLLECTION_DESC_MAX} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={field} />
            </div>
            <div role="radiogroup" className="flex gap-1.5">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" role="radio" aria-checked={draft.isPublic === v} onClick={() => setDraft({ ...draft, isPublic: v })} className={`rounded-full px-3 py-1 text-xs font-semibold ${draft.isPublic === v ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>
                  {v ? c.isPublic : c.isPrivate}
                </button>
              ))}
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{c.pick}</legend>
              {!r.published.length ? (
                <p className="text-xs text-muted-foreground">{c.noPublished}</p>
              ) : (
                <>
                  {draft.projectIds.length > 0 && (
                    <ol className="mb-2 space-y-1">
                      {draft.projectIds.map((id, i) => (
                        <li key={id} className="flex items-center gap-2 rounded-lg border border-border px-2 py-1 text-sm">
                          <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate" dir="auto">{names.get(id) ?? "…"}</span>
                          <button type="button" aria-label={c.moveUp} disabled={i === 0} onClick={() => setDraft({ ...draft, projectIds: moveItem(draft.projectIds, i, -1) })} className="grid h-7 w-7 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" aria-label={c.moveDown} disabled={i === draft.projectIds.length - 1} onClick={() => setDraft({ ...draft, projectIds: moveItem(draft.projectIds, i, 1) })} className="grid h-7 w-7 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                        </li>
                      ))}
                    </ol>
                  )}
                  <ul className="max-h-48 space-y-1 overflow-y-auto">
                    {r.published.map((p) => {
                      const on = draft.projectIds.includes(p.id);
                      return (
                        <li key={p.id}>
                          <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary">
                            <input type="checkbox" checked={on} onChange={() => setDraft({ ...draft, projectIds: on ? draft.projectIds.filter((x) => x !== p.id) : [...draft.projectIds, p.id] })} className="accent-[var(--primary)]" />
                            <span className="truncate" dir="auto">{p.name}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </fieldset>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="submit" disabled={save.isPending || !!collectionTitleProblem(draft.title)} className="lux-btn rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50">
                {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : c.save}
              </button>
              <button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-border px-4 py-2 text-sm">{c.close}</button>
              {draft.id && (
                <button
                  type="button"
                  disabled={del.isPending}
                  onClick={async () => {
                    if (draft.id && (await cravioConfirm(fill(c.confirmRemove, { title: draft.title })))) del.mutate(draft.id);
                  }}
                  className="ms-auto inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" /> {c.remove}
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            <button type="button" onClick={() => setDraft({ title: "", description: "", isPublic: true, projectIds: [] })} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-sm font-semibold transition hover:bg-secondary">
              <Plus className="h-4 w-4" /> {c.newCollection}
            </button>
            {!r.collections.length ? (
              <p className="py-4 text-center text-sm text-muted-foreground">{c.empty}</p>
            ) : (
              <ul className="space-y-1.5">
                {r.collections.map((col) => (
                  <li key={col.id}>
                    <button type="button" onClick={() => setDraft({ id: col.id, title: col.title, description: col.description, isPublic: col.isPublic, projectIds: col.items.map((i) => i.id) })} className="flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2 text-start text-sm transition hover:bg-secondary">
                      {!col.isPublic && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                      {col.isFeatured && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />}
                      <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{col.title}</span>
                      <span className="text-xs text-muted-foreground">{fill(c.count, { n: col.items.length })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Featured Picks at the top of the Arcade. Renders nothing until there is something real to show. */
export function FeaturedPicksShelf() {
  const { lang } = useI18n();
  const c = collectionsCopy(lang);
  const fn = useServerFn(getFeaturedPicks);
  const q = useQuery({ queryKey: ["featured-picks"], queryFn: () => fn(), retry: false, staleTime: 60_000 });
  const r = q.data;
  if (!r || !r.ready || !r.collections.length) return null;
  return (
    <section aria-labelledby="featured-picks-h" className="space-y-3">
      <div>
        <h2 id="featured-picks-h" className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" /> {c.featuredTitle}
        </h2>
        <p className="text-xs text-muted-foreground">{c.featuredSub}</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {r.collections.map((col) => (
          <Shelf key={col.id} col={col} c={c} showCreator />
        ))}
      </div>
    </section>
  );
}

/** /admin → Showcase: choose and order the Featured Picks collections. */
export function CollectionsCurator() {
  const { lang } = useI18n();
  const c = collectionsCopy(lang);
  const qc = useQueryClient();
  const listFn = useServerFn(staffListCollections);
  const setFn = useServerFn(staffSetCollectionFeatured);
  const q = useQuery({ queryKey: ["staff-collections"], queryFn: () => listFn(), retry: false });
  const set = useMutation({
    mutationFn: (v: { id: string; featured: boolean; sortOrder?: number }) => setFn({ data: v }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["staff-collections"] });
      void qc.invalidateQueries({ queryKey: ["featured-picks"] });
    },
    onError: (e) => toast.error(errText(c, e)),
  });
  const r = q.data;
  const featured = r?.ready ? r.collections.filter((x) => x.isFeatured) : [];
  const swap = (i: number, delta: -1 | 1) => {
    const next = moveItem(featured, i, delta);
    next.forEach((col, idx) => {
      if (col.sortOrder !== idx) set.mutate({ id: col.id, featured: true, sortOrder: idx });
    });
  };

  return (
    <section aria-labelledby="curate-h" className="mb-5 space-y-2">
      <h3 id="curate-h" className="flex items-center gap-2 font-semibold">
        <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> {c.curateTitle}
      </h3>
      <p className="text-xs text-muted-foreground">{c.curateHelp}</p>
      {q.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : !r || q.isError ? (
        <p className="text-sm text-muted-foreground">{c.failed}</p>
      ) : !r.ready ? (
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-700 dark:text-amber-200">{c.comingSoon}</p>
      ) : !r.collections.length ? (
        <p className="text-sm text-muted-foreground">{c.curateEmpty}</p>
      ) : (
        <ul className="space-y-1.5">
          {r.collections.map((col) => {
            const fi = featured.findIndex((f) => f.id === col.id);
            return (
              <li key={col.id} className={`flex flex-wrap items-center gap-2 rounded-xl border p-2 text-sm ${col.isFeatured ? "border-amber-400/60 bg-amber-400/10" : "border-border"}`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium" dir="auto">{col.title}</p>
                  <p className="truncate text-xs text-muted-foreground" dir="auto">
                    {col.creatorName ? fill(c.by, { name: col.creatorName }) : ""} · {fill(c.count, { n: col.items.length })}
                  </p>
                </div>
                {col.isFeatured && (
                  <>
                    <button type="button" aria-label={c.moveUp} disabled={set.isPending || fi <= 0} onClick={() => swap(fi, -1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" aria-label={c.moveDown} disabled={set.isPending || fi >= featured.length - 1} onClick={() => swap(fi, 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                  </>
                )}
                <button
                  type="button"
                  disabled={set.isPending}
                  onClick={() => set.mutate(col.isFeatured ? { id: col.id, featured: false } : { id: col.id, featured: true, sortOrder: featured.length })}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 ${col.isFeatured ? "border border-amber-400/60 text-amber-700 dark:text-amber-200" : "bg-amber-400 text-amber-950"}`}
                >
                  {col.isFeatured ? <StarOff className="h-3.5 w-3.5" /> : <Star className="h-3.5 w-3.5" />}
                  {col.isFeatured ? c.unfeature : c.feature}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
