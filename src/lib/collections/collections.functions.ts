// Creator Collections & Featured Picks on the server. Public reads show only public collections
// and published creations; owners manage their own; staff with community.showcase curate featured.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { requirePermission, writeAudit } from "@/lib/staff/actor.server";
import {
  COLLECTION_DESC_MAX,
  COLLECTION_TITLE_MAX,
  MAX_COLLECTIONS,
  MAX_COLLECTION_ITEMS,
  assembleCollections,
  cleanText,
  collectionTitleProblem,
  featuredShelf,
  normalizeItems,
  slugify,
  uniqueSlug,
  type CollectionCard,
  type CollectionRow,
  type ItemRow,
  type PublicProject,
} from "./collections";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const COLS = "id, owner_id, title, description, slug, is_public, is_featured, sort_order, updated_at";

export type CollectionsResult = { ready: false } | { ready: true; collections: CollectionCard[] };

/** Projects by id, with a thumbnail when that column exists. */
async function projectsByIds(d: Db, ids: string[]): Promise<PublicProject[]> {
  if (!ids.length) return [];
  for (const cols of ["id, name, publish_slug, is_published, thumbnail_url", "id, name, publish_slug, is_published"]) {
    const r = await d.from("projects").select(cols).in("id", ids);
    if (!r.error) return (r.data ?? []) as PublicProject[];
    if (!schemaMissing(r.error)) return [];
  }
  return [];
}

async function loadCards(d: Db, cols: CollectionRow[], publicOnly: boolean, withNames = false): Promise<CollectionCard[]> {
  if (!cols.length) return [];
  const items = await d.from("creator_collection_items").select("collection_id, project_id, position").in("collection_id", cols.map((c) => c.id)).limit(2000);
  const itemRows = (items.data ?? []) as ItemRow[];
  const projects = await projectsByIds(d, [...new Set(itemRows.map((i) => i.project_id))]);
  let names: Map<string, string> | undefined;
  if (withNames) {
    const owners = [...new Set(cols.map((c) => c.owner_id))];
    const prof = await d.from("creator_profiles").select("user_id, display_name").in("user_id", owners);
    names = new Map(((prof.data ?? []) as { user_id: string; display_name: string | null }[]).map((p) => [p.user_id, p.display_name || "Cravio Creator"]));
  }
  return assembleCollections(cols, itemRows, projects, { publicOnly, names });
}

/** A creator's public collections (for their profile page). */
export const listCreatorCollections = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ creatorId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<CollectionsResult> => {
    try {
      const d = await db();
      const r = await d.from("creator_collections").select(COLS).eq("owner_id", data.creatorId).eq("is_public", true).order("sort_order").limit(MAX_COLLECTIONS);
      if (r.error) return { ready: false };
      return { ready: true, collections: await loadCards(d, (r.data ?? []) as CollectionRow[], true) };
    } catch {
      return { ready: false };
    }
  });

/** Featured Picks for the top of the Arcade (public). */
export const getFeaturedPicks = createServerFn({ method: "GET" }).handler(async (): Promise<CollectionsResult> => {
  try {
    const d = await db();
    const r = await d.from("creator_collections").select(COLS).eq("is_featured", true).eq("is_public", true).order("sort_order").limit(10);
    if (r.error) return { ready: false };
    return { ready: true, collections: featuredShelf(await loadCards(d, (r.data ?? []) as CollectionRow[], true, true)) };
  } catch {
    return { ready: false };
  }
});

export type MyCollections = { ready: false } | { ready: true; collections: CollectionCard[]; published: { id: string; name: string }[] };

/** The signed-in creator's collections (public and private) and the creations they can add. */
export const listMyCollections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyCollections> => {
    const d = await db();
    const r = await d.from("creator_collections").select(COLS).eq("owner_id", context.userId).order("sort_order").limit(MAX_COLLECTIONS);
    if (r.error) return { ready: false };
    const pub = await d.from("projects").select("id, name").eq("owner_id", context.userId).eq("is_published", true).order("updated_at", { ascending: false }).limit(200);
    return { ready: true, collections: await loadCards(d, (r.data ?? []) as CollectionRow[], false), published: (pub.data ?? []) as { id: string; name: string }[] };
  });

/** Creates or updates one of the creator's collections, and sets its creations in order. */
export const saveCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid().optional(),
        title: z.string().max(400),
        description: z.string().max(2000).optional(),
        isPublic: z.boolean(),
        projectIds: z.array(z.string().uuid()).max(MAX_COLLECTION_ITEMS * 2),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const problem = collectionTitleProblem(data.title);
    if (problem) throw new Error(problem === "empty" ? "title" : "titleLong");
    const title = cleanText(data.title, COLLECTION_TITLE_MAX);
    const description = cleanText(data.description ?? "", COLLECTION_DESC_MAX) || null;
    const d = await db();
    const mine = await d.from("creator_collections").select("id, slug, is_featured").eq("owner_id", context.userId);
    if (mine.error) throw new Error(schemaMissing(mine.error) ? "migration" : "failed");
    const rows = (mine.data ?? []) as { id: string; slug: string; is_featured: boolean }[];

    let id = data.id;
    if (id) {
      const current = rows.find((r) => r.id === id);
      if (!current) throw new Error("notFound");
      // A collection made private leaves Featured Picks.
      const upd = await d
        .from("creator_collections")
        .update({ title, description, is_public: data.isPublic, ...(data.isPublic ? {} : { is_featured: false }) })
        .eq("id", id)
        .eq("owner_id", context.userId);
      if (upd.error) throw new Error("failed");
    } else {
      if (rows.length >= MAX_COLLECTIONS) throw new Error("limit");
      const slug = uniqueSlug(slugify(title), rows.map((r) => r.slug));
      const ins = await d
        .from("creator_collections")
        .insert({ owner_id: context.userId, title, description, slug, is_public: data.isPublic, is_featured: false, sort_order: rows.length })
        .select("id")
        .single();
      if (ins.error) throw new Error("failed");
      id = ins.data.id as string;
    }

    // Only the creator's own published creations.
    const own = await d.from("projects").select("id").eq("owner_id", context.userId).eq("is_published", true).in("id", data.projectIds.length ? data.projectIds : ["00000000-0000-0000-0000-000000000000"]);
    const allowed = new Set(((own.data ?? []) as { id: string }[]).map((p) => p.id));
    const items = normalizeItems(id!, data.projectIds, allowed);
    const del = await d.from("creator_collection_items").delete().eq("collection_id", id);
    if (del.error) throw new Error("failed");
    if (items.length) {
      const ins = await d.from("creator_collection_items").insert(items);
      if (ins.error) throw new Error("failed");
    }
    return { id: id! };
  });

export const deleteCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const r = await d.from("creator_collections").delete().eq("id", data.id).eq("owner_id", context.userId);
    if (r.error) throw new Error(schemaMissing(r.error) ? "migration" : "failed");
    return { ok: true };
  });

// ---------- Staff curation ----------

export type CurationResult = { ready: false } | { ready: true; collections: CollectionCard[] };

/** Public collections for curation: featured first (in order), then the most recently updated. */
export const staffListCollections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CurationResult> => {
    const { db: d } = await requirePermission(context.userId, "community.showcase");
    const r = await d.from("creator_collections").select(COLS).eq("is_public", true).order("is_featured", { ascending: false }).order("updated_at", { ascending: false }).limit(60);
    if (r.error) return { ready: false };
    const cards = await loadCards(d, (r.data ?? []) as CollectionRow[], true, true);
    return { ready: true, collections: cards.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder) };
  });

/** Features, unfeatures or reorders a collection. Writes staff_audit_logs. */
export const staffSetCollectionFeatured = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), featured: z.boolean(), sortOrder: z.number().int().min(-1000).max(1000).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { db: d } = await requirePermission(context.userId, "community.showcase");
    const cur = await d.from("creator_collections").select("id, is_public").eq("id", data.id).maybeSingle();
    if (cur.error) throw new Error(schemaMissing(cur.error) ? "migration" : "failed");
    if (!cur.data) throw new Error("notFound");
    if (data.featured && !cur.data.is_public) throw new Error("notFound");
    const patch: Record<string, unknown> = { is_featured: data.featured };
    if (data.sortOrder !== undefined) patch.sort_order = data.sortOrder;
    const r = await d.from("creator_collections").update(patch).eq("id", data.id);
    if (r.error) throw new Error("failed");
    await writeAudit(d, context.userId, "collection.feature", "collection", data.id, { featured: data.featured, order: data.sortOrder ?? null });
    return { ok: true };
  });
