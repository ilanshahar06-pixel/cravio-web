import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { thumbnailOf } from "@/lib/time-machine/thumbnail";
import { canAccessListing, editPriceProblem, isMarketCategory, MARKET_CATEGORIES, marketDbError, validateListing, type Listing } from "./rules";
import type { SellerListing } from "./views";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
type Row = { id: string; seller_id: string; project_id: string | null; title: string; description: string; category: string; price_cents: number; cover_url: string | null; created_at: string };

type ProjectArt = { slug: string | null; thumbnail: string | null };

/**
 * The creations behind listings: the public address (only while published) and the saved picture,
 * for a listing without a cover. An unpublished creation's picture is only for its owner.
 */
async function projectArt(d: Db, ids: string[], owner = false): Promise<Map<string, ProjectArt>> {
  if (!ids.length) return new Map();
  let res = await d.from("projects").select("id, publish_slug, is_published, thumbnail_url").in("id", ids);
  // Before the thumbnail column exists.
  if (res.error) res = await d.from("projects").select("id, publish_slug, is_published").in("id", ids);
  const rows = (res.data ?? []) as { id: string; publish_slug: string | null; is_published: boolean; thumbnail_url?: string | null }[];
  return new Map(rows.map((p) => [p.id, { slug: p.is_published ? p.publish_slug : null, thumbnail: p.is_published || owner ? thumbnailOf(p.thumbnail_url) : null }]));
}

/** Published listings with their sellers' public names and badges. Empty (ready: false) before the tables exist. */
export const listMarketplace = createServerFn({ method: "GET" }).handler(async (): Promise<{ ready: boolean; listings: Listing[] }> => {
  try {
    const d = await db();
    const { data, error } = await d
      .from("marketplace_listings")
      .select("id, seller_id, project_id, title, description, category, price_cents, cover_url, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) return { ready: false, listings: [] };
    const rows = (data ?? []) as Row[];
    const sellers = [...new Set(rows.map((r) => r.seller_id))];
    const projectIds = rows.map((r) => r.project_id).filter((x): x is string => !!x);
    const [profiles, art] = await Promise.all([
      sellers.length ? d.from("creator_profiles").select("user_id, display_name, verified").in("user_id", sellers) : { data: [] },
      projectArt(d, projectIds),
    ]);
    const prof = new Map(((profiles.data ?? []) as { user_id: string; display_name: string | null; verified: boolean | null }[]).map((p) => [p.user_id, p]));
    const listings: Listing[] = rows
      .filter((r) => isMarketCategory(r.category))
      .map((r) => {
        const verified = !!prof.get(r.seller_id)?.verified;
        return {
          id: r.id,
          title: r.title,
          description: r.description,
          category: r.category as Listing["category"],
          priceCents: Math.max(0, r.price_cents),
          cover: r.cover_url ?? (r.project_id ? (art.get(r.project_id)?.thumbnail ?? null) : null),
          sellerId: r.seller_id,
          sellerName: prof.get(r.seller_id)?.display_name ?? "Cravio Creator",
          sellerVerified: verified,
          slug: r.project_id ? (art.get(r.project_id)?.slug ?? null) : null,
          createdAt: r.created_at,
        };
      })
      // A paid listing whose seller lost verification is hidden, never sold.
      .filter((l) => l.priceCents === 0 || l.sellerVerified);
    return { ready: true, listings };
  } catch {
    return { ready: false, listings: [] };
  }
});

/** The signed-in person's library, verified badge and published creations (for selling). */
export const getMyMarketState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const d = await db();
    const [ent, prof, pub] = await Promise.all([
      d.from("marketplace_entitlements").select("listing_id").eq("buyer_id", context.userId).limit(1000),
      d.from("creator_profiles").select("verified").eq("user_id", context.userId).maybeSingle(),
      d.from("projects").select("id, name, tagline").eq("owner_id", context.userId).eq("is_published", true).order("updated_at", { ascending: false }).limit(50),
    ]);
    return {
      userId: context.userId,
      verified: !!prof.data?.verified,
      owned: ent.error ? [] : ((ent.data ?? []) as { listing_id: string }[]).map((e) => e.listing_id),
      published: (pub.data ?? []) as { id: string; name: string; tagline: string | null }[],
    };
  });

/** Free listings only: adds it to the person's library. Paid items go through checkout (not open yet). */
export const claimFreeListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ listingId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const { data: l, error } = await d.from("marketplace_listings").select("price_cents, status").eq("id", data.listingId).maybeSingle();
    if (error) throw new Error(marketDbError(error));
    if (!l || l.status !== "published") throw new Error("notFound");
    if (l.price_cents > 0) throw new Error("CHECKOUT_SOON");
    const ins = await d.from("marketplace_entitlements").upsert({ listing_id: data.listingId, buyer_id: context.userId, price_paid_cents: 0 }, { onConflict: "listing_id,buyer_id", ignoreDuplicates: true });
    if (ins.error) throw new Error(marketDbError(ins.error));
    return { ok: true };
  });

/** Lists one of the seller's own published creations. Paid prices need a verified creator. */
export const createListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      title: z.string().max(80),
      description: z.string().max(1200),
      category: z.enum(MARKET_CATEGORIES),
      priceCents: z.number().int().min(0).max(50_000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const d = await db();
    const { data: prof } = await d.from("creator_profiles").select("verified").eq("user_id", context.userId).maybeSingle();
    const problems = validateListing(data, !!prof?.verified);
    if (problems.length) throw new Error(problems[0]);
    const { data: p } = await d.from("projects").select("owner_id, is_published, cover_url, thumbnail_url, code").eq("id", data.projectId).maybeSingle()
      .then((r: { data: unknown; error: unknown }) => (r.error ? d.from("projects").select("owner_id, is_published, cover_url, code").eq("id", data.projectId).maybeSingle() : r))
      .then((r: { data: unknown; error: unknown }) => (r.error ? d.from("projects").select("owner_id, is_published, code").eq("id", data.projectId).maybeSingle() : r));
    if (!p || p.owner_id !== context.userId || !p.is_published) throw new Error("notFound");
    const { data: dup } = await d.from("marketplace_listings").select("id").eq("project_id", data.projectId).limit(1);
    if ((dup ?? []).length) throw new Error("alreadyListed");
    const cover = typeof p.cover_url === "string" && p.cover_url.startsWith("https://") ? p.cover_url : thumbnailOf(p.thumbnail_url);
    // Safety review before it is listed publicly.
    const { runSafetyReview, queueForModerators } = await import("@/lib/moderation/safety-review.server");
    const review = await runSafetyReview({ title: data.title, description: data.description, html: typeof p.code === "string" ? p.code : "" });
    if (review.verdict === "block") throw new Error("SAFETY_BLOCKED");
    const held = review.verdict === "review";
    const row = {
      seller_id: context.userId,
      project_id: data.projectId,
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      price_cents: data.priceCents,
      cover_url: cover,
      // Held listings stay drafts until a moderator approves them.
      status: held ? "draft" : "published",
    };
    let ins = await d
      .from("marketplace_listings")
      .insert({ ...row, moderation_status: held ? "pending_review" : "approved", moderation_note: held ? `auto:${review.category}` : null, moderated_at: new Date().toISOString() })
      .select("id")
      .single();
    if (ins.error && schemaMissing(ins.error)) ins = await d.from("marketplace_listings").insert(row).select("id").single();
    if (ins.error) throw new Error(marketDbError(ins.error));
    if (held && ins.data?.id) await queueForModerators(d, { type: "marketplace", id: ins.data.id }, review);
    return { ok: true, pending: held };
  });

// ---------- Owned listings: an editable copy and a ZIP ----------

type OwnedSource = { listingId: string; title: string; projectId: string; code: string; tagline: string | null };

/**
 * Loads a listing's creation for someone who owns it (an entitlement, or the seller). Only the
 * standalone code and the public title/tagline leave this function: never chat history, settings,
 * secrets or the seller's account details. Throws "notOwned" / "notFound" / "notReady".
 */
async function ownedSource(d: Db, listingId: string, userId: string): Promise<OwnedSource> {
  let l = await d.from("marketplace_listings").select("seller_id, project_id, title, status, moderation_status").eq("id", listingId).maybeSingle();
  if (l.error && schemaMissing(l.error)) {
    // Before the moderation columns exist (a missing table fails again below as "notReady").
    l = await d.from("marketplace_listings").select("seller_id, project_id, title, status").eq("id", listingId).maybeSingle();
  }
  if (l.error) throw new Error(marketDbError(l.error));
  const listing = l.data as { seller_id: string; project_id: string | null; title: string; status: string; moderation_status?: string | null } | null;
  if (!listing) throw new Error("notFound");
  const seller = listing.seller_id === userId;
  let hasEntitlement = false;
  if (!seller) {
    const ent = await d.from("marketplace_entitlements").select("listing_id").eq("listing_id", listingId).eq("buyer_id", userId).maybeSingle();
    if (ent.error) throw new Error(marketDbError(ent.error));
    hasEntitlement = !!ent.data;
  }
  if (!canAccessListing({ userId, sellerId: listing.seller_id, hasEntitlement })) throw new Error("notOwned");
  // Content moderators took down can't be copied out again (the seller still has their own project).
  if (!seller && (listing.moderation_status === "hidden" || listing.moderation_status === "blocked")) throw new Error("notFound");
  if (!listing.project_id) throw new Error("notFound");
  const p = await d.from("projects").select("code, tagline").eq("id", listing.project_id).maybeSingle();
  const proj = (p.error ? null : p.data) as { code: string | null; tagline: string | null } | null;
  if (!proj || typeof proj.code !== "string" || !proj.code.trim()) throw new Error("notFound");
  return { listingId, title: listing.title, projectId: listing.project_id, code: proj.code, tagline: typeof proj.tagline === "string" ? proj.tagline : null };
}

/** An editable copy of an owned listing in the caller's own projects (unpublished). */
export const cloneMarketplaceListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ listingId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const d = await db();
    const src = await ownedSource(d, data.listingId, context.userId);
    const name = src.title.trim().slice(0, 80) || "Cravio";
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, name, code: src.code, is_published: false, ...(src.tagline ? { tagline: src.tagline.slice(0, 200) } : {}) })
      .select("id")
      .single();
    if (error || !row) throw new Error("failed");
    // The original's Stats: one remix per person per day. Best effort.
    try {
      const { recordEvent } = await import("@/lib/analytics/creation-stats.server");
      await recordEvent(d, src.projectId, "remix", `u-${context.userId}`);
    } catch {
      /* stats never block a copy */
    }
    return { id: row.id as string };
  });

/** The standalone HTML of an owned listing, for a ZIP download (no Pro plan needed: it's theirs). */
export const getOwnedListingExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ listingId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ title: string; zipBase64: string }> => {
    const src = await ownedSource(await db(), data.listingId, context.userId);
    const { projectZipBase64 } = await import("@/lib/project-export.server");
    return { title: src.title, zipBase64: projectZipBase64(src.title, src.code) };
  });

// ---------- The seller's own listings: edit title/description, hide or show ----------

type SellerRow = Row & { status: string; moderation_status?: string | null };

/** Every listing of the signed-in seller, in any state (ready: false before the tables exist). */
export const listMySellerListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ready: boolean; listings: SellerListing[] }> => {
    try {
      const d = await db();
      const cols = "id, seller_id, project_id, title, description, category, price_cents, cover_url, created_at, status";
      let res = await d.from("marketplace_listings").select(`${cols}, moderation_status`).eq("seller_id", context.userId).order("created_at", { ascending: false }).limit(200);
      // Before the moderation columns exist.
      if (res.error && schemaMissing(res.error)) res = await d.from("marketplace_listings").select(cols).eq("seller_id", context.userId).order("created_at", { ascending: false }).limit(200);
      if (res.error) return { ready: false, listings: [] };
      const rows = (res.data ?? []) as SellerRow[];
      const projectIds = rows.map((r) => r.project_id).filter((x): x is string => !!x);
      const [prof, art] = await Promise.all([
        d.from("creator_profiles").select("display_name, verified").eq("user_id", context.userId).maybeSingle(),
        projectArt(d, projectIds, true),
      ]);
      const name = (prof.data?.display_name as string | null) ?? "Cravio Creator";
      const verified = !!prof.data?.verified;
      return {
        ready: true,
        listings: rows.filter((r) => isMarketCategory(r.category)).map((r) => {
          const mod = r.moderation_status ?? "approved";
          return {
            id: r.id,
            title: r.title,
            description: r.description,
            category: r.category as Listing["category"],
            priceCents: Math.max(0, r.price_cents),
            cover: r.cover_url ?? (r.project_id ? (art.get(r.project_id)?.thumbnail ?? null) : null),
            sellerId: r.seller_id,
            sellerName: name,
            sellerVerified: verified,
            slug: r.project_id ? (art.get(r.project_id)?.slug ?? null) : null,
            createdAt: r.created_at,
            visible: r.status === "published" && mod === "approved",
            review: mod === "pending_review" ? "pending" : mod === "hidden" || mod === "blocked" ? "removed" : "none",
          } satisfies SellerListing;
        }),
      };
    } catch {
      return { ready: false, listings: [] };
    }
  });

/**
 * The seller changes the title/description/price of their own listing, or hides/shows it. New public
 * text goes through the same safety review as a new listing; a listing a moderator holds or took
 * down can't be shown again by its seller ("underReview").
 */
export const updateMyListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      listingId: z.string().uuid(),
      title: z.string().max(80).optional(),
      description: z.string().max(1200).optional(),
      visible: z.boolean().optional(),
      priceCents: z.number().int().min(0).max(50_000).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; pending: boolean }> => {
    const d = await db();
    const cols = "seller_id, project_id, title, description, category, price_cents, status";
    let hasModeration = true;
    let l = await d.from("marketplace_listings").select(`${cols}, moderation_status`).eq("id", data.listingId).maybeSingle();
    if (l.error && schemaMissing(l.error)) {
      hasModeration = false;
      l = await d.from("marketplace_listings").select(cols).eq("id", data.listingId).maybeSingle();
    }
    if (l.error) throw new Error(marketDbError(l.error));
    const cur = l.data as { seller_id: string; project_id: string | null; title: string; description: string; category: string; price_cents: number; status: string; moderation_status?: string } | null;
    if (!cur || cur.seller_id !== context.userId) throw new Error("notFound");
    const title = (data.title ?? cur.title).trim();
    const description = (data.description ?? cur.description).trim();
    const { data: prof } = await d.from("creator_profiles").select("verified").eq("user_id", context.userId).maybeSingle();
    const verified = !!prof?.verified;
    const problem = validateListing({ title, description, category: cur.category, priceCents: cur.price_cents }, true)[0];
    if (problem === "title" || problem === "description") throw new Error(problem);
    const priceCents = data.priceCents ?? cur.price_cents;
    const priceProblem = editPriceProblem(cur.price_cents, priceCents, verified);
    if (priceProblem) throw new Error(priceProblem);
    const mod = cur.moderation_status ?? "approved";
    const willShow = data.visible ?? cur.status === "published";
    if (data.visible === true && cur.status !== "published") {
      if (mod !== "approved") throw new Error("underReview");
      if (priceCents > 0 && !verified) throw new Error("verifiedOnly");
    }
    const textChanged = title !== cur.title || description !== cur.description;
    let pending = false;
    let queue: (() => Promise<unknown>) | null = null;
    const patch: Record<string, unknown> = { title, description, status: willShow ? "published" : "draft" };
    if (priceCents !== cur.price_cents) patch.price_cents = priceCents;
    if (textChanged && willShow) {
      const { runSafetyReview, queueForModerators } = await import("@/lib/moderation/safety-review.server");
      let html = "";
      if (cur.project_id) {
        const p = await d.from("projects").select("code").eq("id", cur.project_id).maybeSingle();
        html = typeof p.data?.code === "string" ? p.data.code : "";
      }
      const review = await runSafetyReview({ title, description, html });
      if (review.verdict === "block") throw new Error("SAFETY_BLOCKED");
      if (review.verdict === "review") {
        pending = true;
        patch.status = "draft";
        if (hasModeration) Object.assign(patch, { moderation_status: "pending_review", moderation_note: `auto:${review.category}`, moderated_at: new Date().toISOString() });
        queue = () => queueForModerators(d, { type: "marketplace", id: data.listingId }, review);
      }
    }
    const up = await d.from("marketplace_listings").update(patch).eq("id", data.listingId).eq("seller_id", context.userId);
    if (up.error) throw new Error(marketDbError(up.error));
    // Moderators hear about it only once the held text is saved.
    if (queue) await queue();
    return { ok: true, pending };
  });
