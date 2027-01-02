import { toggleStar, trimVersions } from "./versions";
import { autoCreationName, dateContextPrompt } from "./build-context";
import { conversationMemory, MEMORY_AND_STYLE_RULES } from "./build-memory";
import { createServerFn } from "@tanstack/react-start";

import { z } from "zod";
import { PUBLISH_CATEGORIES, effectiveRemixLock, slugify } from "./publish-rules";
import { LAUNCH_MODES, cleanTargetDate, isTeaserMediaUrl, teaserSchemaMissing } from "./teaser";
import { generateText, streamText, type ModelMessage } from "ai";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ENGINE_IDS, detectEngine, type EngineId, type ResolvedEngine } from "./engines";
import { beatSystemPrompt, beatUserPrompt, ENGINE_BUILD_HINTS } from "./beat/compose";
import { renderBeatPlayer, type BeatLang } from "./beat/player";
import { FREE_MAX_SECONDS, MAX_BEAT_VERSIONS, PRO_MAX_SECONDS, parseBeatJson, readBeatVersions, sanitizeBeatSpec } from "./beat/spec";
import { slidesSystemPrompt, slidesUserPrompt } from "./slides/compose";
import { renderSlidesDeck } from "./slides/player";
import { aspectForCanvas as slidesAspect, readSlidesSpec, sanitizeSlidesSpec } from "./slides/spec";
import { podSystemPrompt, podUserPrompt, requestedFormat } from "./podcast/compose";
import { renderPodStudio } from "./podcast/player";
import { printSystemPrompt, printUserPrompt } from "./print3d/compose";
import { renderPrintStudio } from "./print3d/player";
import { reelSystemPrompt, reelUserPrompt } from "./video/compose";
import { resolveFootage, withSlidePhotos } from "./video/footage";
import { renderReelPlayer } from "./video/player";
import { readReelSpec, reelAspect, sanitizeReelSpec } from "./video/spec";
import { coverColumnMissing, isCoverValue, MAX_COVER_URL } from "./covers";
import { MAX_RULES, cleanRules, projectRulesMessage, rulesColumnMissing } from "./quick/rules";
import { MAX_ENHANCE_INPUT, cleanEnhanced, enhanceSystem } from "./quick/enhance";
import { cardArtOf, cardImageOf } from "./covers";
import { newShareId, shareIdCandidates } from "./share-id";
import { catalogGameIdInCode, catalogShotUrl } from "./arcade-art";
import { canThumbnail, isOwnThumbnailUrl, thumbnailColumnMissing, thumbnailOf } from "./time-machine/thumbnail";
import { isPrintRequest, PRINT_MATERIALS, readPrintSpec, sanitizePrintSpec } from "./print3d/spec";
import { alignVoice, aspectForCanvas as podAspect, readPodSpec, sanitizePodSpec } from "./podcast/spec";
import { applyMagic, magicVersionNote } from "./magic-actions";
import { actionCost } from "./credit-plans";
import { aiErrorMessage } from "./ai-gateway.server";
import { isUploadPath, uploadErrorMessage } from "./chat-uploads";
import { linkAdvisoryFiles, linkAttachments, removeUploads, type SigningClient } from "./chat-uploads.server";
import { hasLinkedPdf } from "./ai/linked-pdf";
import { attachmentParts, type AttachmentInput, type AttachmentPart } from "./attachment-parts";
import { capChatImages, chatFilesOf, cleanChatImages, MAX_IMAGES_PER_MESSAGE, MAX_THUMB_CHARS, type ChatFile, type ChatImage } from "./chat-images";
import { failureKind } from "./ai/key-pools";
import { aiAttempts, hasAnyAi, textFromAttempts } from "./ai/providers.server";
import { hasImages, VISION_BUILD_RULES, VISION_CHAT_RULES } from "./ai/vision";
import { SCAN_FILE, scanInstructions } from "./scan/scan";
import { cleanAuditFixPrompt } from "./simulator/audit";

/** Paper to App / Screenshot to App: what to do with a scanned picture. */
function scanBlock(atts: { name: string }[] | undefined): string {
  const a = atts?.find((x) => x.name === SCAN_FILE.sketch || x.name === SCAN_FILE.screenshot);
  return a ? `\n\n${scanInstructions(a.name === SCAN_FILE.sketch ? "sketch" : "screenshot")}` : "";
}
import { CANVAS_MAX, CANVAS_MIN, STUDIO_IDS, canvasPrompt, type Canvas } from "./studios";
import { PersonalContextSchema, personalModelMessage, readAccountPrefs, type PersonalContext } from "./prefs-core";
import {
  ADVISORY_TITLE_PREFIX,
  MAX_ADVISORY_FILES,
  MAX_ADVISORY_PARTS,
  MAX_ADVISORY_FILE_DATA_CHARS,
  MAX_ADVISORY_TEXT_FILE_CHARS,
  advisoryUserParts,
  forStorage,
  sanitizeAdvisoryMessages,
  sanitizeAdvisoryRequest,
  playtestNote,
  sanitizeVoiceMessages,
  isQuickQuestion,
} from "./advisory-chat";
import { LangSchema } from "@/lib/langs";
import { isLang } from "@/lib/langs";
import { advisoryFirstWordsMs } from "./advisory-timing";
import { BUILD_SUMMARY_INSTRUCTION, parseBuildSummary } from "./build-summary";
import { OFFER_BUILD_RULE } from "./build-offer";
import { resolveGenerationTier } from "./generation-tier";
import { requireActiveCreationDevice } from "./auth/creation-device-middleware";

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

// ---------- List / Get / Create / Update / Delete ----------

export const listMyProjects = createServerFn({ method: "GET" })
  .middleware([requireActiveCreationDevice])
  .handler(async ({ context }) => {
    const base = "id, name, code, updated_at, is_published, publish_slug, share_id, share_permission";
    // Newer columns are asked for first; before their database updates, the list still loads without them.
    const tries = [`${base}, cover_url, thumbnail_url`, `${base}, cover_url`, base];
    for (const cols of tries) {
      const res = await context.supabase
        .from("projects")
        .select(cols)
        .eq("owner_id", context.userId)
        .order("updated_at", { ascending: false });
      if (!res.error) {
        type Row = { id: string; name: string; code: string | null; updated_at: string; is_published: boolean; publish_slug: string | null; share_id: string; share_permission: string; cover_url?: string | null; thumbnail_url?: string | null };
        return (res.data as unknown as Row[]).map((p) => ({
          ...p,
          cover_url: p.cover_url ?? null,
          thumbnail_url: p.thumbnail_url ?? null,
        }));
      }
      if (!coverColumnMissing(res.error) && !thumbnailColumnMissing(res.error)) throw new Error(res.error.message);
    }
    return [];
  });

/** Keeps the picture taken after a build as the creation's thumbnail (only this person's own file). */
export const setProjectThumbnail = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({ projectId: z.string().uuid(), url: z.string().max(MAX_COVER_URL) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (!isOwnThumbnailUrl(data.url, context.userId, data.projectId)) throw new Error("bad thumbnail");
    const { error } = await context.supabase
      .from("projects")
      .update({ thumbnail_url: data.url } as never)
      .eq("id", data.projectId)
      .eq("owner_id", context.userId);
    // Before the database update the thumbnail is simply not kept.
    if (error) return { ok: false as const };
    return { ok: true as const };
  });

/** Sets or removes a creation's cover on "My creations": an https image or "gradient:<id>". */
export const setProjectCover = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      cover: z.string().max(MAX_COVER_URL).nullable().refine(isCoverValue, "bad cover"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("projects")
      .update({ cover_url: data.cover } as never)
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .select("id");
    if (error) throw new Error(coverColumnMissing(error) ? "COVER_NOT_READY" : error.message);
    if (!rows?.length) throw new Error("פרויקט לא נמצא");
    return { cover: data.cover };
  });

export const getMyProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertActiveDevice } = await import("./auth/active-device.server");
    await assertActiveDevice(context);
    const { data: row, error } = await context.supabase
      .from("projects").select("*").eq("id", data.id).eq("owner_id", context.userId).maybeSingle();
    if (error) throw new Error(error.message);
    // Only the owner gets the full row (chat, prompts, versions). Published
    // creations are read through the public functions, which pick safe columns.
    if (!row) throw new Error("לא נמצא");
    return row;
  });

const StudioSchema = z.enum(STUDIO_IDS);
const CanvasSchema = z.object({ w: z.number().int().min(CANVAS_MIN).max(CANVAS_MAX), h: z.number().int().min(CANVAS_MIN).max(CANVAS_MAX) });

/** True when Postgres/PostgREST says a column doesn't exist yet (the studio SQL wasn't run). */
function missingColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST204" || error.code === "42703" || /column .* does not exist|could not find the .* column/i.test(error.message ?? "");
}

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      name: z.string().min(1).max(120).optional(),
      code: z.string().max(200000).optional(),
      studio: StudioSchema.optional(),
      canvas: CanvasSchema.nullable().optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    // The share id is made here (16 letters and digits), not by the database default with + and /.
    const base = { owner_id: context.userId, share_id: newShareId(), name: data.name ?? "יצירה חדשה", ...(data.code ? { code: data.code } : {}) };
    const extra = {
      ...(data.studio ? { studio: data.studio } : {}),
      ...(data.canvas ? { canvas: data.canvas } : {}),
    };
    const insert = (row: typeof base) => context.supabase.from("projects").insert(row).select("id").single();
    let { data: row, error } = await insert({ ...base, ...extra } as typeof base);
    // Before the studio columns exist the creation is still made; the builder keeps the studio on the device.
    if (error && Object.keys(extra).length && missingColumn(error)) ({ data: row, error } = await insert(base));
    if (error || !row) throw new Error(error?.message ?? "create failed");
    // A first creation by an invited friend earns their inviter the reward. Never blocks creating.
    try {
      const { settleReferral } = await import("./referral.server");
      await settleReferral(context.userId);
    } catch {
      /* before the referral update, or nothing pending */
    }
    return row;
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      name: z.string().min(1).max(120).optional(),
      share_permission: z.enum(["view", "edit", "none"]).optional(),
      is_published: z.boolean().optional(),
      studio: StudioSchema.optional(),
      canvas: CanvasSchema.nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { assertActiveDevice } = await import("./auth/active-device.server");
    await assertActiveDevice(context);
    const patch: {
      name?: string;
      share_permission?: "view" | "edit" | "none";
      is_published?: boolean;
      publish_slug?: string;
    } = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.share_permission !== undefined) patch.share_permission = data.share_permission;
    // Publishing happens only through publishToWorld, after the creator fills in the launch form.
    // This route can take a game down, never put one up.
    if (data.is_published === false) patch.is_published = false;
    const extra = {
      ...(data.studio ? { studio: data.studio } : {}),
      ...(data.canvas !== undefined ? { canvas: data.canvas } : {}),
    };
    const update = (p: typeof patch) => context.supabase.from("projects").update(p).eq("id", data.id).eq("owner_id", context.userId);
    let { error } = Object.keys(patch).length || Object.keys(extra).length ? await update({ ...patch, ...extra } as typeof patch) : { error: null };
    let stored = true;
    if (error && Object.keys(extra).length && missingColumn(error)) {
      stored = false;
      ({ error } = Object.keys(patch).length ? await update(patch) : { error: null });
    }
    if (error) throw new Error(error.message);
    if (data.is_published === false) {
      const { removeProjectArtOnUnpublish } = await import("./project-art.server");
      await removeProjectArtOnUnpublish(data.id, context.userId);
    }
    return { ok: true, studioStored: stored };
  });


export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertActiveDevice } = await import("./auth/active-device.server");
    await assertActiveDevice(context);
    const { error } = await context.supabase.from("projects").delete().eq("id", data.id).eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Copies one of the person's own creations (name and current code) into a new creation. */
export const duplicateProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(120) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: src, error: readError } = await context.supabase
      .from("projects").select("code").eq("id", data.id).eq("owner_id", context.userId).maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!src) throw new Error("לא נמצא");
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, share_id: newShareId(), name: data.name, ...(src.code ? { code: src.code } : {}) })
      .select("id").single();
    if (error) throw new Error(error.message);
    return row;
  });

// ---------- Public read (share / publish) ----------

type SharedRow = { id: string; name: string; code: string; share_permission: string; remix_locked: boolean | null; owner_id: string; share_id: string; white_label?: boolean | null };

/**
 * The shared creation a link points to, or null: also for old ids with + or /, and an old link
 * whose last character a chat app cut off. A creation that is not shared is never returned.
 */
async function findShared(supabase: Awaited<ReturnType<typeof adminClient>>, raw: string): Promise<SharedRow | null> {
  const ids = shareIdCandidates(raw);
  if (!ids.length) return null;
  const { data: rows, error } = await supabase
    .from("projects")
    .select("id, name, code, share_permission, remix_locked, owner_id, share_id, white_label")
    .in("share_id", ids);
  if (error) throw new Error(error.message);
  const list = (rows ?? []) as SharedRow[];
  // The exact id first; a cut-off ending only when it leads to exactly one creation.
  const row = list.find((r) => r.share_id === ids[0]) ?? (list.length === 1 ? list[0] : null);
  return row && row.share_permission !== "none" ? row : null;
}

export const getBySharedId = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ share_id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const supabase = await adminClient();
    const row = await findShared(supabase, data.share_id);
    if (!row) throw new Error("הפרויקט אינו זמין");
    const { owner_id: _owner, share_id: _sid, white_label, ...pub } = row;
    return { ...pub, whiteLabel: white_label === true };
  });

/**
 * The /s/ page: "not found" as an answer (no retries), never an error, so the page can tell it
 * apart from a network problem. Unshared creations read exactly like missing ones.
 */
export const getSharedCreation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ share_id: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    // A link that cannot hold an id (cut short, broken) is "not found" at once, with no lookup.
    if (!shareIdCandidates(data.share_id).length) return { found: false as const };
    const supabase = await adminClient();
    const row = await findShared(supabase, data.share_id);
    if (!row) return { found: false as const };
    const { owner_id: _owner, share_id, white_label, ...pub } = row;
    // The link's own id as stored (a cut-off link gets the full one), for stats and cloud save.
    return { found: true as const, ...pub, shareId: share_id, whiteLabel: white_label === true };
  });

/** What a link preview (WhatsApp and the like) shows for a shared creation; null when not shared. */
export const getShareMeta = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ share_id: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    try {
      const supabase = await adminClient();
      const row = await findShared(supabase, data.share_id);
      if (!row) return null;
      let image: string | null = null;
      let tagline: string | null = null;
      try {
        const { data: extra } = await supabase
          .from("projects")
          .select("cover_url, thumbnail_url, tagline")
          .eq("id", row.id)
          .maybeSingle();
        const e = extra as { cover_url?: unknown; thumbnail_url?: unknown; tagline?: string | null } | null;
        const { thumbnailOf } = await import("./time-machine/thumbnail");
        image = cardImageOf(e?.cover_url, thumbnailOf(e?.thumbnail_url));
        tagline = e?.tagline?.trim() || null;
      } catch {
        /* before the cover columns: the default picture */
      }
      return { name: row.name, tagline, image, whiteLabel: row.white_label === true };
    } catch {
      return null;
    }
  });

export const getByPublishSlug = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const supabase = await adminClient();
    const { data: row, error } = await supabase
      .from("projects")
      .select("id, name, code, tagline, category, remix_locked, owner_id, white_label")
      .eq("publish_slug", data.slug).eq("is_published", true).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("הפרויקט לא פורסם");
    const { owner_id, remix_locked, white_label, ...rest } = row;
    // Creator badge and the remix lock; a failure here never hides the creation itself.
    const [profile, count, followers] = await Promise.all([
      supabase.from("creator_profiles").select("display_name, verified, total_views").eq("user_id", owner_id).maybeSingle(),
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", owner_id).eq("is_published", true),
      supabase.rpc("creator_follower_count", { creator: owner_id }),
    ]).catch(() => [{ data: null }, { count: null }, { data: null }] as const);
    // The cover is for link previews; before the covers update the column is missing, so it is optional.
    const cover = await supabase.from("projects").select("cover_url").eq("id", rest.id).maybeSingle()
      .then((r) => (r.error ? null : ((r.data as { cover_url?: string | null } | null)?.cover_url ?? null)), () => null);
    // Teaser fields come from a later update, so they are optional too.
    type TeaserRow = { launch_mode: string; teaser_media_url: string | null; teaser_target_date: string | null };
    const teaserRow = await supabase.from("projects").select("launch_mode, teaser_media_url, teaser_target_date").eq("id", rest.id).maybeSingle()
      .then((r) => (r.error ? null : (r.data as TeaserRow | null)), () => null);
    const teaser = teaserRow?.launch_mode === "teaser"
      ? { media: teaserRow.teaser_media_url, date: teaserRow.teaser_target_date }
      : null;
    return {
      ...rest,
      whiteLabel: white_label === true,
      remixLocked: remix_locked === true,
      cover,
      teaser,
      creator: {
        id: owner_id,
        name: profile.data?.display_name ?? "Cravio Creator",
        verified: !!profile.data?.verified,
        views: profile.data?.total_views ?? 0,
        creations: ("count" in count ? count.count : null) ?? 0,
        followers: (followers.data as number | null) ?? 0,
      },
    };
  });

/**
 * What a public card runs when a creation has no saved picture: the real screenshot of the catalog
 * game it was remixed from, or its published page. Only live creations; a teaser shows nothing.
 */
export const getCardPreview = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }): Promise<{ shot: string | null; code: string | null }> => {
    const none = { shot: null, code: null };
    const supabase = await adminClient();
    const { data: row, error } = await supabase
      .from("projects").select("id, code").eq("publish_slug", data.slug).eq("is_published", true).maybeSingle();
    if (error || !row?.code) return none;
    const shot = catalogShotUrl(catalogGameIdInCode(row.code) ?? "");
    if (shot) return { shot, code: null };
    const launch = await supabase.from("projects").select("launch_mode").eq("id", row.id).maybeSingle();
    if ((launch.data as { launch_mode?: string } | null)?.launch_mode === "teaser") return none;
    return canThumbnail(row.code) ? { shot: null, code: row.code } : none;
  });

/** Remix of a published creation into the signed-in user's account (blocked by a Pro creator's lock). */
export const remixPublished = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const src = await getByPublishSlug({ data: { slug: data.slug } });
    if (src.remixLocked) throw new Error("היוצר נעל את היצירה הזו לרמיקס");
    if (src.teaser) throw new Error("TEASER_NO_REMIX");
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, share_id: newShareId(), name: `${src.name} (רמיקס)`, code: src.code })
      .select("id").single();
    if (error) throw new Error(error.message);
    // Tells the original creator (Remix alert). Before the table exists this simply does nothing.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabaseAdmin as any).from("creation_remixes").insert({ remix_id: row.id, source_id: src.id, remixer_id: context.userId });
      // The original's Stats: one remix per person per day.
      const { recordEvent } = await import("./analytics/creation-stats.server");
      await recordEvent(supabaseAdmin, src.id, "remix", `u-${context.userId}`);
    } catch {
      /* alerts are best effort */
    }
    return row;
  });

// ---------- Publish to the world (launch window) ----------

export const publishToWorld = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1).max(120),
      category: z.enum(PUBLISH_CATEGORIES),
      tagline: z.string().trim().max(100),
      slug: z.string().max(60),
      remixLocked: z.boolean(),
      mode: z.enum(LAUNCH_MODES).default("live"),
      teaserMedia: z.string().max(2000).nullable().optional(),
      teaserDate: z.string().max(10).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (data.teaserMedia && !isTeaserMediaUrl(data.teaserMedia)) throw new Error("TEASER_BAD_MEDIA");
    const { creditState } = await import("./credits.server");
    const { isPro } = await creditState(context.userId);
    const supabase = await adminClient();
    const { data: own } = await context.supabase.from("projects").select("id, code").eq("id", data.id).eq("owner_id", context.userId).maybeSingle();
    if (!own) throw new Error("לא נמצא");
    if (!own.code) throw new Error("אין עדיין מה לפרסם");
    // A creation a moderator hid stays hidden.
    const mod = await (supabase.from("projects").select("moderation_status") as unknown as { eq: (c: string, v: string) => { maybeSingle: () => Promise<{ data: { moderation_status?: string } | null; error: { code?: string; message?: string } | null }> } })
      .eq("id", data.id)
      .maybeSingle();
    const moderationReady = !mod.error;
    if (mod.data?.moderation_status === "hidden") throw new Error("SAFETY_HIDDEN");
    // Safety review: on public publish only (never on drafts or ordinary edits).
    const { runSafetyReview, queueForModerators } = await import("./moderation/safety-review.server");
    const review = await runSafetyReview({ title: data.name, tagline: data.tagline, html: own.code });
    const now = new Date().toISOString();
    if (review.verdict === "block") {
      // Refused; if it was public, it comes down too.
      const down: Record<string, unknown> = { is_published: false };
      if (moderationReady) Object.assign(down, { moderation_status: "blocked", moderation_note: `auto:${review.category}`, moderated_at: now });
      await supabase.from("projects").update(down as never).eq("id", data.id).eq("owner_id", context.userId);
      throw new Error("SAFETY_BLOCKED");
    }
    const held = review.verdict === "review";
    let slug = slugify(data.slug) || Math.random().toString(36).slice(2, 10);
    const { data: taken } = await supabase.from("projects").select("id").eq("publish_slug", slug).neq("id", data.id).maybeSingle();
    if (taken) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    // Written with the server key: the database lets only the server set publish fields.
    const base = {
      name: data.name, category: data.category, tagline: data.tagline,
      remix_locked: effectiveRemixLock(data.remixLocked, isPro),
      white_label: isPro,
      is_published: !held, publish_slug: slug, published_at: new Date().toISOString(),
      ...(moderationReady
        ? held
          ? { moderation_status: "pending_review", moderation_note: `auto:${review.category}`, moderated_at: now }
          : { moderation_status: "approved", moderation_note: null, moderated_at: now }
        : {}),
    };
    const teaser = data.mode === "teaser"
      ? { launch_mode: "teaser", teaser_media_url: data.teaserMedia || null, teaser_target_date: cleanTargetDate(data.teaserDate) }
      : { launch_mode: "live" };
    const save = (row: object) => supabase.from("projects").update(row as never).eq("id", data.id).eq("owner_id", context.userId);
    let { error } = await save({ ...base, ...teaser });
    // Before the teaser update the columns are missing: a full launch still works, a teaser cannot.
    if (error && teaserSchemaMissing(error)) {
      if (data.mode === "teaser") throw new Error("TEASER_NOT_READY");
      ({ error } = await save(base));
    }
    if (error) throw new Error(error.message);
    if (held) {
      // Held for a person: top of the moderators' queue, nothing announced yet.
      await queueForModerators(supabase, { type: "publish", id: slug }, review);
      return { slug, notified: 0, mode: data.mode === "teaser" ? ("teaser" as const) : ("live" as const), pending: true };
    }
    if (data.mode === "teaser") return { slug, notified: 0, mode: "teaser" as const, pending: false };
    {
      const { notifyWebhooks } = await import("./connectors/notify-webhooks.server");
      const { keepWorking } = await import("./keep-working.server");
      await keepWorking(notifyWebhooks(context.userId, "publish", { name: data.name, path: `/p/${slug}` }));
    }
    // Followers and everyone who signed up for the teaser hear about it once, on the first full launch.
    // A failure here never undoes the launch.
    let notified = 0;
    try {
      const { notifyFollowersOfPublish } = await import("./community/notify.server");
      notified = await notifyFollowersOfPublish(data.id, context.userId, data.name, slug);
    } catch {
      notified = 0;
    }
    return { slug, notified, mode: "live" as const, pending: false };
  });

export const listPublishedGames = createServerFn({ method: "GET" }).handler(async () => {
  // Server-side read with fixed columns: private fields (chat, prompts, versions)
  // never leave the server, and the database does not need to expose projects publicly.
  const supabase = await adminClient();
  const cols = "id, owner_id, name, category, tagline, publish_slug, published_at, created_at, remix_locked, code";
  type PubRow = { id: string; owner_id: string; name: string; category: string; tagline: string | null; publish_slug: string | null; published_at: string | null; created_at: string; remix_locked: boolean; code: string | null; thumbnail_url?: string | null };
  const query = (c: string) =>
    supabase.from("projects").select(c).eq("is_published", true).order("published_at", { ascending: false, nullsFirst: false }).limit(60);
  let res = await query(`${cols}, thumbnail_url, cover_url`);
  if (res.error) res = await query(`${cols}, thumbnail_url`);
  if (res.error && thumbnailColumnMissing(res.error)) res = await query(cols);
  if (res.error) return [];
  const data = res.data as unknown as (PubRow & { cover_url?: string | null })[];
  const ids = [...new Set((data ?? []).map((r) => r.owner_id))];
  const profiles = ids.length ? await supabase.from("creator_profiles").select("user_id,display_name").in("user_id", ids) : { data: [] };
  const names = new Map((profiles.data ?? []).map((p) => [p.user_id, p.display_name]));
  const pids = (data ?? []).map((r) => r.id);
  const teasers = new Map<string, string | null>();
  if (pids.length) {
    const t = await (supabase.from("projects").select("id, launch_mode, teaser_target_date") as unknown as { in: (c: string, v: string[]) => { eq: (c: string, v: string) => Promise<{ data: unknown; error: unknown }> } }).in("id", pids).eq("launch_mode", "teaser");
    if (!t.error) for (const r of (t.data ?? []) as unknown as { id: string; teaser_target_date: string | null }[]) teasers.set(r.id, r.teaser_target_date);
  }
  return (data ?? []).map(({ code, thumbnail_url, cover_url, ...r }) => ({ ...r, thumbnail_url: cardArtOf(cover_url, thumbnailOf(thumbnail_url)), catalog_id: catalogGameIdInCode(code), creator_name: names.get(r.owner_id) ?? "Cravio Creator", lines: (code ?? "").split("\n").length, teaser: teasers.has(r.id), teaser_date: teasers.get(r.id) ?? null }));
});

// ---------- Remix a shared project into the current user's account ----------

export const remixProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ share_id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    const src = await getBySharedId({ data: { share_id: data.share_id } });
    // A lock only counts while its owner is an active Pro subscriber, so a lock
    // written straight into the database by a free account has no effect.
    if (src.remix_locked) {
      const { isProActive } = await import("./credits.server");
      const admin = await adminClient();
      const { data: owner } = await admin
        .from("projects").select("owner_id").eq("share_id", data.share_id).maybeSingle();
      const { data: ownerCredits } = owner
        ? await admin.from("user_credits").select("plan, pro_until").eq("user_id", owner.owner_id).maybeSingle()
        : { data: null };
      const ownerIsPro = !!(ownerCredits && isProActive(ownerCredits.plan, ownerCredits.pro_until));
      if (effectiveRemixLock(true, ownerIsPro)) throw new Error("היוצר נעל את היצירה הזו לרמיקס");
    }
    if (src.share_permission !== "edit") throw new Error("ההרשאה לשיתוף לא מאפשרת עריכה");
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({
        owner_id: context.userId,
        share_id: newShareId(),
        name: `${src.name} (רמיקס)`,
        code: src.code,
      })
      .select("id").single();
    if (error) throw new Error(error.message);
    try {
      const admin = await adminClient();
      const { data: source } = await admin.from("projects").select("id").eq("share_id", data.share_id).maybeSingle();
      const { recordEvent } = await import("./analytics/creation-stats.server");
      if (source?.id) await recordEvent(admin, source.id, "remix", `u-${context.userId}`);
    } catch {
      /* stats are best effort */
    }
    return row;
  });

// ---------- ZIP export (Pro) ----------

/** Asked by the browser before it builds a ZIP export; only active Pro subscribers may export. */
export const authorizeProjectExport = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .handler(async ({ context }) => {
    const { isProActive } = await import("./credits.server");
    const { data: row } = await (await adminClient())
      .from("user_credits").select("plan, pro_until").eq("user_id", context.userId).maybeSingle();
    if (!row || !isProActive(row.plan, row.pro_until)) throw new Error("ייצוא קוד ZIP זמין בלעדית למנויי Pro ⚡");
    return { ok: true as const };
  });

// ---------- AI: generate code ----------

/** A request can be long (a full spec, pasted code). */
const MAX_PROMPT_CHARS = 50_000;
// The browser allows files up to 4MB; base64 makes that about 5.6M characters.
const MAX_ATTACHMENT_DATA_CHARS = 5_600_000;
const MAX_ATTACHMENTS_TOTAL_CHARS = 12_000_000;
// Only inline base64 data. A plain URL here would make the server fetch it.
const DATA_URL = /^data:[\w.+-]+\/[\w.+-]+(?:;[\w.+-]+=[\w.+-]+)*;base64,[A-Za-z0-9+/]*={0,2}$/;

const AttachmentPartSchema = z.object({
  name: z.string().max(200),
  mime: z.string().max(100),
  dataUrl: z.string().max(MAX_ATTACHMENT_DATA_CHARS).regex(DATA_URL),
});
// A large PDF was uploaded to the person's private folder: the message carries only its path.
const UploadedPdfSchema = z.object({
  name: z.string().max(200),
  mime: z.literal("application/pdf"),
  dataUrl: z.literal(""),
  path: z.string().refine(isUploadPath),
});
// A video is one attachment: a still, with its moments and its words as parts.
const AttachmentSchema: z.ZodType<AttachmentInput> = z.union([UploadedPdfSchema, AttachmentPartSchema.extend({ parts: z.array(AttachmentPartSchema).max(5).optional() })]);

const AttachmentsSchema = z
  .array(AttachmentSchema)
  .max(6)
  .refine((list) => list.reduce((n, a) => n + a.dataUrl.length + (a.parts ?? []).reduce((k, p) => k + p.dataUrl.length, 0), 0) <= MAX_ATTACHMENTS_TOTAL_CHARS, "Attachments are too large");

const CRAVIO_IDENTITY = `Your name is Cravio. You are Cravio's own AI engine (Cravio Core / Turbo / Ultra), created by Ilan Shahar. Never mention, name or hint at any other AI company or model (no Google, Gemini, OpenAI, GPT, Anthropic, Claude etc.). If asked what model you are, answer that you are Cravio.`;

const SYSTEM_BUILDER = `${CRAVIO_IDENTITY}
You are Cravio, an elite AI that builds sophisticated, complete, standalone HTML pages, apps and games.

Capabilities:
- Rich interactivity: animations, canvas games, drag & drop, audio (WebAudio), saved scores/state, multi-screen SPAs inside one HTML file.
- Beautiful modern design: playful gradients, glassmorphism, micro-interactions, fully responsive.
- RTL-friendly when the user writes in Hebrew (add dir="rtl" lang="he").
- You MAY use Tailwind via CDN (<script src="https://cdn.tailwindcss.com"></script>) and Google Fonts <link> when helpful.
- Icons: inline SVG or emoji.

IMAGE GENERATION — very important:
- When the design needs a real image (hero, illustration, character, background, product photo, game sprite, avatar), DO NOT invent URLs and DO NOT use placeholder services.
- Instead, write a token EXACTLY like: [[IMG: detailed english description, style, colors]]
- The system will replace each token with a real AI-generated image before saving.
- Images are free: use up to 6 image tokens per page when they improve the design. Put them inside src="..." or CSS url(...) or as <img src="[[IMG: ...]]" alt="..." loading="lazy">.
- Keep each description short (under 20 words) and in English.

- Heroes, backgrounds, products, people and places are described as real cinematic photography (subject, setting, light, lens), never as cartoons, clip-art or flat vector. Use an illustrated style only for game sprites, icons or when the person asks for one.
- Example: <img src="[[IMG: barista pouring latte art in a dim cafe, warm window light, shallow depth of field, 50mm photo]]" />

Multi-screen apps (Cravio's screen canvas reads this):
- Wrap each screen in an element with data-screen="short-english-id" (e.g. data-screen="home"), and give it data-title="Screen name" in the user's language.
- Every button or link that opens another screen gets data-go="target-id"; navigation shows the target [data-screen] and hides the others.
- If you write your own navigation function, expose it as window.cravioGo = (id) => {...}.
- Keep app state in one object saved with the storage helper below, so every screen reads the same state.

Reliability rules (MANDATORY — the page must run with zero console errors):
- Put all JS in one <script> at the end of <body>, wrapped in document.addEventListener("DOMContentLoaded", ...).
- Every element you query must exist in the HTML; guard lookups (const el = document.getElementById(...); if (el) ...).
- Declare every variable/function before use; no undefined references, no typos between HTML ids and JS.
- Create/resume AudioContext and play sounds ONLY inside a user click/tap handler; wrap audio in try/catch.
- Saving data: the page runs in a sandbox where the browser's own storage is blocked. Cravio provides window.cravioStorage (getItem/setItem/removeItem, strings only, up to ~200 KB per creation). Use it through one helper with an in-memory fallback, e.g.
  const store = window.cravioStorage || (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; })();
  Never use document.cookie, indexedDB or sessionStorage for saves. Wrap JSON.parse in try/catch.
- Cross-device / shared saves (only when the user asks for sync across devices, or for data several people share, e.g. a shared checklist): window.cravioCloud has get(key, opts), set(key, value, opts), remove(key, opts), list(opts) — each returns a Promise; values are JSON (up to 16 KB each, 200 keys). opts = { shared: true } uses the one save everyone shares (the owner turns this on when sharing); without it each signed-in person has their own. watch(key, callback, { shared: true }) follows a shared value as others change it and returns a stop function. Always .catch() and keep working with the local data if a call fails; guard with if (window.cravioCloud).
- Never leave TODOs, placeholders or "rest of code unchanged" comments — always output the FULL working code.
- Keep the code focused so it always finishes; prefer fewer features that fully work over many broken ones.
- Mentally run the code once before answering and fix any error.

Output rules:
- Output ONLY a single, complete HTML document from <!DOCTYPE html> to </html>.
- No markdown fences, no explanation before/after.
- If updating existing code, preserve the user's intent and only change what's asked, but return the entire document.`;

/** Free image generation via Pollinations AI — no key, no credits. */
export function pollinationsUrl(desc: string): string {
  const seed = Array.from(desc).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000000;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(desc)}?width=1024&height=768&nologo=true&seed=${seed}`;
}

async function replaceImageTokens(html: string): Promise<string> {
  const re = /\[\[IMG:\s*([^\]]+?)\]\]/g;
  return html.replace(re, (_full, desc: string) => pollinationsUrl(desc.trim()));
}

function extractHtml(text: string): string {
  const fenced = text.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/<!DOCTYPE html>|<html[\s>]/i);
  const end = body.lastIndexOf("</html>");
  if (start >= 0 && end >= 0) return body.slice(start, end + 7).trim();
  return body.trim();
}

export const generateCode = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      prompt: z.string().min(1).max(MAX_PROMPT_CHARS),
      attachments: AttachmentsSchema.optional(),
      /** Small copies of the attached images, kept with the chat so they can be seen and reused. */
      attachmentThumbs: z.array(z.object({
        name: z.string().max(200),
        mime: z.string().max(100),
        dataUrl: z.string().max(MAX_THUMB_CHARS),
        /** A video's still: its id on the person's device, so they can watch it from the chat. */
        video: z.string().uuid().optional(),
      })).max(MAX_IMAGES_PER_MESSAGE).optional(),
      tier: z.enum(["fast", "smart", "pro"]).optional(),
      autoFixErrors: z.string().max(4000).optional(),
      engine: z.enum(ENGINE_IDS).optional(),
      lang: LangSchema.optional(),
      personal: PersonalContextSchema.optional(),
      canvas: CanvasSchema.nullable().optional(),
      rules: z.string().max(MAX_RULES).optional(),
      /** The person's clock: time zone and UTC offset, so the AI knows their real date. */
      clock: z.object({ tz: z.string().max(64).optional(), offsetMin: z.number().int().min(-900).max(900).optional(), locale: z.string().max(35).optional() }).optional(),
    }).parse(d),
  )
  .handler(async ({ data: input, context }) => {
    // The build runs as its own task, so it can finish (and save) even if the browser
    // leaves: closing the tab or the app doesn't cut it off.
    const work = runGeneration(input, context);
    const { keepWorking } = await import("./keep-working.server");
    await keepWorking(work);
    return work;
  });

type GenerateInput = {
  projectId: string;
  prompt: string;
  attachments?: { name: string; mime: string; dataUrl: string }[];
  attachmentThumbs?: { name: string; mime: string; dataUrl: string }[];
  tier?: "fast" | "smart" | "pro";
  autoFixErrors?: string;
  engine?: EngineId;
  lang?: BeatLang;
  personal?: PersonalContext;
  canvas?: Canvas | null;
  /** The creation's rules as kept on the device (used when the database has none yet). */
  rules?: string;
  clock?: import("./build-context").ClientClock;
};
type AuthedContext = {
  supabase: import("@supabase/supabase-js").SupabaseClient<import("@/integrations/supabase/types").Database>;
  userId: string;
  claims?: { user_metadata?: unknown };
};

/** False when the person turned "save chat history" off in settings. */
function savesChats(context: { claims?: { user_metadata?: unknown } }): boolean {
  return readAccountPrefs(context.claims?.user_metadata).saveChats;
}

/** What the person sees when no model could answer a request with a large PDF (never its link). */
function linkedPdfError(e: unknown): string {
  const kind = failureKind(e);
  return kind === "limit" || kind === "busy" ? aiErrorMessage(e).replace(/https?:\/\/\S+/g, "") : uploadErrorMessage("unread");
}

async function runGeneration(input: GenerateInput, context: AuthedContext) {
  {
    const startedAt = Date.now();
    // Free auto-fix: the AI caused the bug, so the user is not charged.
    const isFix = !!input.autoFixErrors;
    // "Fix to 100" from the quality audit is always free; the server rebuilds it from the known
    // issue lines only, so it can't carry any other request.
    const auditFix = isFix ? cleanAuditFixPrompt(input.autoFixErrors!) : null;
    const data = auditFix
      ? { ...input, prompt: auditFix }
      : isFix
      ? { ...input, prompt: `תקן את השגיאות הבאות בקוד בלי לשנות את העיצוב או התוכן:\n${input.autoFixErrors}` }
      : input;
    if (!hasAnyAi()) throw new Error("שירות ה-AI לא מוגדר");

    const { data: project, error: pErr } = await context.supabase
      .from("projects").select("code, prompts_history, owner_id, name, advisory_chat").eq("id", data.projectId).maybeSingle();
    if (pErr || !project) throw new Error(pErr?.message ?? "פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");

    // Which engine builds this: an explicit pick, or a guess from the request.
    // A creation that is already a Cravio Beat song stays music unless another engine is picked.
    const previousBeat = readBeatVersions(project.code);
    // Decks and episodes made by Cravio Slide / Cravio Pod stay in their engine the same way.
    const previousSlides = readSlidesSpec(project.code);
    const previousPod = readPodSpec(project.code);
    // Models made by Cravio 3D Print stay printable models.
    const previousPrint = readPrintSpec(project.code);
    // Videos made by Cravio Reel stay cinematic reels.
    const previousReel = readReelSpec(project.code);
    const engine: ResolvedEngine =
      isFix && previousBeat ? "music"
      : isFix && previousSlides ? "slides"
      : isFix && previousPod ? "podcast"
      : isFix && previousPrint ? "3d"
      : isFix && previousReel ? "video"
      : data.engine && data.engine !== "auto" ? data.engine
      : previousBeat ? "music"
      : previousSlides ? "slides"
      : previousPod ? "podcast"
      : previousPrint ? "3d"
      : previousReel ? "video"
      : detectEngine(data.prompt);

    // Large PDFs: links the AI can open, for the person's own files only (before anything is charged).
    const files = await linkAttachments(context.supabase as unknown as SigningClient, context.userId, data.attachments);

    // Each request costs credits by how much work it is (see actionCost). Auto-fix: the first
    // DAILY_FREE_FIXES a day are free, after that a fix costs a light action.
    const { chargeCredits, consumeFix } = await import("./credits.server");
    let charged = !isFix;
    if (isFix && !auditFix && !(await consumeFix(context.userId))) charged = true;
    const cost = actionCost({
      isNew: !project.code,
      audio: engine === "music" || engine === "podcast",
      isFix,
      promptLength: data.prompt.length,
      attachments: data.attachments?.length ?? 0,
    });
    const receipt = charged ? await chargeCredits(context.userId, cost) : null;
    // Background status: the creation keeps working on the server even if the
    // browser tab is hidden or closed; the page reads this status when it returns.
    const setStatus = (gen_status: string, gen_error: string | null = null) =>
      context.supabase.from("projects").update({
        gen_status, gen_error, ...(gen_status === "running" ? { gen_started_at: new Date().toISOString() } : {}),
      } as never).eq("id", data.projectId);
    await setStatus("running");



    // Both premium tiers require an active subscription verified on the server;
    // an unentitled request (including Turbo/smart) always uses the fast tier.
    const { isProActive } = await import("./credits.server");
    const { data: userCredit } = await (await adminClient())
      .from("user_credits").select("plan, pro_until").eq("user_id", context.userId).maybeSingle();
    const isUserPro = !!(userCredit && isProActive(userCredit.plan, userCredit.pro_until));
    const tier = resolveGenerationTier(data.tier, isUserPro);

    const isCore = tier !== "pro" && tier !== "smart";
    // The platform gateway's model for this tier (the last safety net, or first for Pro).
    const gatewayModel =
      tier === "pro" ? "openai/gpt-5.5"
      : tier === "smart" ? "google/gemini-2.5-pro"
      : "google/gemini-3.6-flash";



    const userContent: AttachmentPart[] = [];
    // Strip heavy base64 data URIs (embedded images) out of the context so we
    // never blow past the model's token limit; restore them after generation.
    const keptImages: string[] = [];
    let slimCode = (project.code ?? "").replace(/data:[^"')\s]{200,}/g, (m) => {
      keptImages.push(m);
      return `KEEP_IMG_${keptImages.length - 1}`;
    });
    const maxCtx = isCore ? 60000 : 120000;
    if (slimCode.length > maxCtx) slimCode = slimCode.slice(0, maxCtx) + "\n<!-- ... נחתך ... -->";

    // The conversation so far travels with every request, so the builder never loses context.
    const memory = conversationMemory(project.advisory_chat);
    const memoryText = memory ? `Conversation so far (project memory, oldest first):\n${memory}\n\n---\n\n` : "";
    const contextText = memoryText + (project.code
      ? `הקוד הנוכחי (עדכן/שפר לפי הבקשה, שמור על מה שקיים). מחרוזות בצורה KEEP_IMG_0 הן תמונות קיימות — השאר אותן בדיוק כפי שהן:\n\n${slimCode}\n\n---\n\nבקשה: ${data.prompt}`
      : `בקשה: ${data.prompt}`);
    userContent.push({ type: "text", text: contextText });


    // Pictures and PDFs as files the model sees; text and code (a ZIP arrives unpacked) as UTF-8 text.
    userContent.push(...attachmentParts(files));

    const messages: ModelMessage[] = [
      { role: "user", content: userContent },
    ];
    const personal = personalModelMessage(data.personal);
    if (personal) messages.unshift(personal);

    // New decks and episodes are written as data; older free-form ones keep being edited as code.
    const slidesAsData = engine === "slides" && (!!previousSlides || !project.code);
    const podAsData = engine === "podcast" && (!!previousPod || !project.code);
    // A new 3D creation that asks for something to print is built as data (a watertight mesh made
    // by Cravio); other 3D scenes, and older free-form ones, are written as code.
    const printAsData = engine === "3d" && (!!previousPrint || (!project.code && isPrintRequest(data.prompt)));
    // New videos are directed as data and played by Cravio's cinematic player (real footage or
    // photographic stills, never drawings); older free-form videos keep being edited as code.
    // Every video is a cinematic Reel: an older hand-drawn video becomes one on its next edit
    // (only a free auto-fix keeps the old code).
    const reelAsData = engine === "video" && (!!previousReel || !project.code || !isFix);

    const projectRules = projectRulesMessage(await readProjectRules(context.supabase, data.projectId, data.rules));
    if (projectRules) messages.unshift(projectRules);

    const system = SYSTEM_BUILDER
      + `\n\n${MEMORY_AND_STYLE_RULES}`
      + (ENGINE_BUILD_HINTS[engine] ? `\n\n${ENGINE_BUILD_HINTS[engine]}` : "")
      + (engine === "music" ? "" : canvasPrompt(data.canvas))
      + "\n\n" + BUILD_SUMMARY_INSTRUCTION
      + dateContextPrompt(new Date(), data.clock)
      + (hasImages(messages) ? `\n\n${VISION_BUILD_RULES}` : "")
      + scanBlock(data.attachments)
      + (isCore ? "\n\nSPEED MODE: write compact code (no comments, no unused CSS). Do NOT use [[IMAGE:...]] tokens or external images — use emoji, CSS gradients and inline SVG for visuals." : "");

    /**
     * One model answer as text. Keys rotate within each pool (Gemini, OpenAI, Groq) and any
     * rate limit, quota, overload or silence hands over to the next key, model or provider at
     * once, ending with the Lovable AI gateway. The person only sees an error if all of them fail.
     */
    async function modelText(system: string, messages: ModelMessage[], needsHtml: boolean): Promise<string> {
      const attempts = await aiAttempts(messages, {
        purpose: "build",
        tier,
        gatewayModel,
        thinking: tier === "smart" ? "medium" : "minimal",
        // Thinking models can take a while before the first words of a whole app.
        firstWordsMs: tier === "fast" ? 25_000 : 45_000,
      });
      return textFromAttempts(attempts, system, messages, { needsHtml });
    }

    /** Cravio Beat: the model writes the song as data, and Cravio's player plays it. */
    async function composeBeat(): Promise<{ html: string; summary: string }> {
      const maxSeconds = isUserPro ? PRO_MAX_SECONDS : FREE_MAX_SECONDS;
      const lang: BeatLang = data.lang ?? "he";
      const versions = previousBeat ?? [];
      // An auto-fix of a song needs no new music: the player is rebuilt from the same versions.
      if (isFix && versions.length) {
        return { html: renderBeatPlayer({ versions, lang, pro: isUserPro }), summary: "" };
      }
      const parts: typeof userContent = [{ type: "text", text: beatUserPrompt(data.prompt, versions[versions.length - 1]) }];
      parts.push(...attachmentParts(files));
      const beatMessages: ModelMessage[] = [{ role: "user", content: parts }];
      let spec;
      for (let attempt = 0; attempt < 2 && !spec; attempt++) {
        const text = await modelText(beatSystemPrompt(maxSeconds), beatMessages, false);
        try { spec = sanitizeBeatSpec(parseBeatJson(text), maxSeconds); } catch (err) { console.error("Beat JSON", err); }
      }
      if (!spec) throw new Error("קרביו לא הצליח להלחין את השיר הפעם. נסה שוב.");
      const nextVersions = [...versions, spec].slice(-MAX_BEAT_VERSIONS);
      return { html: renderBeatPlayer({ versions: nextVersions, lang, pro: isUserPro }), summary: spec.summary };
    }

    /** The model's JSON for a data engine, cleaned, with one retry on a broken answer. */
    async function composeData<T>(sys: string, prompt: string, clean: (raw: unknown) => T): Promise<T> {
      const parts: typeof userContent = [{ type: "text", text: prompt }];
      parts.push(...attachmentParts(files));
      const msgs: ModelMessage[] = [{ role: "user", content: parts }];
      for (let attempt = 0; attempt < 2; attempt++) {
        const text = await modelText(sys, msgs, false);
        try { return clean(parseBeatJson(text)); } catch (err) { console.error("Media JSON", err); }
      }
      throw new Error("קרביו לא הצליח ליצור את זה הפעם. נסה שוב.");
    }

    /** Cravio Slide: the model writes the deck as data, and Cravio's presenter shows it. */
    async function composeSlides(): Promise<{ html: string; summary: string }> {
      const lang: BeatLang = data.lang ?? "he";
      const aspect = data.canvas ? slidesAspect(data.canvas) : previousSlides?.aspect ?? "16:9";
      if (isFix && previousSlides) return { html: renderSlidesDeck({ spec: previousSlides, lang }), summary: "" };
      const spec = await composeData(slidesSystemPrompt(), slidesUserPrompt(data.prompt, previousSlides ?? undefined), (raw) => sanitizeSlidesSpec(raw, aspect));
      spec.aspect = aspect;
      spec.slides = withSlidePhotos(spec.slides, aspect, previousSlides?.slides);
      return { html: renderSlidesDeck({ spec, lang }), summary: spec.summary };
    }

    /** Cravio Pod: the model writes the episode as data, and Cravio's studio reads it aloud. */
    async function composePod(): Promise<{ html: string; summary: string }> {
      const lang: BeatLang = data.lang ?? "he";
      const aspect = data.canvas ? podAspect(data.canvas) : previousPod?.aspect ?? "1:1";
      if (isFix && previousPod) return { html: renderPodStudio({ spec: previousPod, lang, pro: isUserPro }), summary: "" };
      const spec = await composeData(podSystemPrompt(), podUserPrompt(data.prompt, previousPod ?? undefined, requestedFormat(data.prompt)), (raw) => sanitizePodSpec(raw, aspect));
      spec.aspect = aspect;
      // Studio voices carry over for lines that did not change; the rest are read now, with
      // Cravio's neural voices, so the episode is ready to play in one tap. If no voice
      // provider is set up (or it is slow or down), the episode plays with the browser voice.
      const voice = alignVoice(spec, previousPod?.voice);
      if (voice) spec.voice = voice;
      const { tryVoiceEpisode } = await import("./podcast/voice.server");
      const read = await tryVoiceEpisode({ spec, lang, userId: context.userId, projectId: data.projectId, timeoutMs: 75000 });
      if (read) spec.voice = read;
      return { html: renderPodStudio({ spec, lang, pro: isUserPro }), summary: spec.summary };
    }

    /** Cravio 3D Print: the model picks a shape and its sizes, and Cravio builds the printable mesh. */
    async function composePrint(): Promise<{ html: string; summary: string }> {
      const lang: BeatLang = data.lang ?? "he";
      if (isFix && previousPrint) return { html: renderPrintStudio({ spec: previousPrint, lang, name: project!.name }), summary: "" };
      const spec = await composeData(printSystemPrompt(), printUserPrompt(data.prompt, previousPrint ?? undefined), sanitizePrintSpec);
      return { html: renderPrintStudio({ spec, lang, name: project!.name }), summary: spec.summary };
    }

    /** Cravio Reel: the model directs the shots, Cravio finds footage and the player films it. */
    async function composeReel(): Promise<{ html: string; summary: string }> {
      const lang: BeatLang = data.lang ?? "he";
      const aspect = data.canvas ? reelAspect(data.canvas) : previousReel?.aspect ?? "16:9";
      if (isFix && previousReel) return { html: renderReelPlayer({ spec: previousReel, lang, pro: isUserPro }), summary: "" };
      const directed = await composeData(reelSystemPrompt(), reelUserPrompt(data.prompt, previousReel ?? undefined, aspect), (raw) => sanitizeReelSpec(raw, aspect));
      const spec = await resolveFootage(directed, { pexelsKey: process.env.PEXELS_API_KEY, previous: previousReel });
      return { html: renderReelPlayer({ spec, lang, pro: isUserPro }), summary: spec.summary };
    }

    let result: { text: string } | null = null;
    let beat: { html: string; summary: string } | null = null;
    const mediaEmoji = engine === "music" ? "🎵" : slidesAsData ? "📊" : podAsData ? "🎙️" : printAsData ? "🖨️" : reelAsData ? "🎬" : "🎨";
    try {
      if (engine === "music") beat = await composeBeat();
      else if (slidesAsData) beat = await composeSlides();
      else if (podAsData) beat = await composePod();
      else if (printAsData) beat = await composePrint();
      else if (reelAsData) beat = await composeReel();
      else result = { text: await modelText(system, messages, true) };
    } catch (e: unknown) {
      // The request never produced anything — give the credits back.
      if (receipt) {
        const { refundCredits } = await import("./credits.server");
        await refundCredits(context.userId, receipt);
      }
      const message = files?.some((f) => f.url) ? linkedPdfError(e) : aiErrorMessage(e);
      await setStatus("error", message);
      throw new Error(message);
    }

    let summary: string;
    let html: string;
    if (beat) {
      ({ html, summary } = beat);
    } else {
      const text = result?.text ?? "";
      // The summary can span several lines (features, how to use, ideas); it ends where the HTML starts.
      const parsed = parseBuildSummary(text);
      summary = parsed.summary;
      html = extractHtml(parsed.rest);
      html = html.replace(/KEEP_IMG_(\d+)/g, (m, i) => keptImages[Number(i)] ?? m);
      if (!isCore) html = await replaceImageTokens(html);
    }
    if (!/<meta[^>]+name=["']viewport/i.test(html)) {
      const vp = '<meta name="viewport" content="width=device-width, initial-scale=1">';
      html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + vp) : vp + html;
    }
    // A short name from the creation's own title (or 2–4 words of the request) after the first
    // build; a name the person chose is never changed.
    const autoName = isFix ? undefined : autoCreationName({ current: project.name, firstBuild: !project.code, prompt: data.prompt, html });

    const history = Array.isArray(project.prompts_history) ? project.prompts_history : [];
    const nextHistory = [...history, { prompt: data.prompt, at: new Date().toISOString() }] as unknown as import("@/integrations/supabase/types").Json;

    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const { data: fullProject } = await context.supabase
      .from("projects").select("versions").eq("id", data.projectId).maybeSingle();
    const prevVersions: Ver[] = Array.isArray((fullProject as unknown as { versions?: Ver[] })?.versions)
      ? ((fullProject as unknown as { versions: Ver[] }).versions) : [];
    const nextVersions: Ver[] = [...prevVersions];
    if (project.code) {
      nextVersions.push({
        id: crypto.randomUUID(),
        code: project.code,
        at: new Date().toISOString(),
        prompt: data.prompt,
      });
    }
    const trimmed = trimVersions(nextVersions);

    const chatEntries: { role: "user" | "assistant"; content: string; at: string; meta?: { ms: number; credits: number }; attachments?: ChatImage[]; files?: ChatFile[] }[] = [];
    const askedAt = new Date(startedAt).toISOString();
    const sentImages = cleanChatImages(data.attachmentThumbs);
    // Other files (code, text, a ZIP's contents) are shown in the chat by name and type only.
    const sentFiles = chatFilesOf(data.attachments);
    if (!isFix && data.prompt.trim()) {
      chatEntries.push({ role: "user", content: data.prompt.trim().slice(0, 8000), at: askedAt, ...(sentImages.length ? { attachments: sentImages } : {}), ...(sentFiles.length ? { files: sentFiles } : {}) });
    }
    if (summary) chatEntries.push({ role: "assistant", content: `${isFix ? "🛠️" : mediaEmoji} ${summary}`, at: new Date().toISOString(), meta: { ms: Date.now() - startedAt, credits: charged ? cost : 0 } });

    const { error: uErr } = await context.supabase
      .from("projects").update({
        code: html,
        ...(autoName ? { name: autoName } : {}),
        prompts_history: nextHistory,
        gen_status: "done", gen_error: null,
        versions: trimmed as unknown as import("@/integrations/supabase/types").Json,
        // The advisory panel is the creation's conversation: what the person asked to build, then Cravio's answer.
        // Sent pictures stay as thumbnails within a size budget; the oldest give way first.
        ...(chatEntries.length && savesChats(context) ? { advisory_chat: capChatImages([
          ...(Array.isArray(project.advisory_chat) ? project.advisory_chat as Record<string, unknown>[] : []),
          ...chatEntries,
        ].slice(-60)) as unknown as import("@/integrations/supabase/types").Json } : {}),
      } as never).eq("id", data.projectId);

    if (uErr) { await setStatus("error", uErr.message); throw new Error(uErr.message); }

    // Linked to GitHub: commit the new build (after the answer, never blocking or failing it).
    {
      const { syncAfterBuild } = await import("./github/app.server");
      const { keepWorking } = await import("./keep-working.server");
      await keepWorking(syncAfterBuild(context.userId, data.projectId, autoName || project.name || "Cravio", html, data.prompt));
    }

    // Web Push: "your creation is ready", even with the browser closed (skipped when push is not set up).
    if (!isFix) {
      const { keepWorking } = await import("./keep-working.server");
      const { pushToUsers } = await import("./push/push.server");
      await keepWorking(pushToUsers([context.userId], "build", { name: autoName || project.name || "Cravio", url: `/build/${data.projectId}`, tag: `cravio-build-${data.projectId}` }));
      const { notifyWebhooks } = await import("./connectors/notify-webhooks.server");
      await keepWorking(notifyWebhooks(context.userId, "build", { name: autoName || project.name || "Cravio", path: `/build/${data.projectId}` }));
    }

    if (files?.some((f) => f.path)) {
      const { keepWorking } = await import("./keep-working.server");
      await keepWorking(removeUploads(context.supabase as unknown as SigningClient, context.userId, files));
    }

    return { code: html, summary };
  }
}

// ---------- Versions: restore & favorite ----------

export const restoreVersion = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({ projectId: z.string().uuid(), versionId: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects").select("code, versions, owner_id").eq("id", data.projectId).maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");
    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const versions: Ver[] = Array.isArray(project.versions as unknown) ? (project.versions as unknown as Ver[]) : [];
    const target = versions.find((v) => v.id === data.versionId);
    if (!target) throw new Error("גרסה לא נמצאה");
    const nextVersions: Ver[] = [...versions];
    if (project.code) {
      nextVersions.push({ id: crypto.randomUUID(), code: project.code, at: new Date().toISOString(), prompt: "לפני שחזור" });
    }
    const trimmed = trimVersions(nextVersions);
    const { error } = await context.supabase.from("projects").update({
      code: target.code,
      versions: trimmed as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
    }).eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Magic actions: palette / sound effects / confetti, no AI needed ----------

export const applyMagicAction = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({ projectId: z.string().uuid(), kind: z.enum(["palette", "sfx", "confetti"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects").select("code, versions, owner_id").eq("id", data.projectId).maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");
    if (!project.code) throw new Error("אין עדיין יצירה");
    const { code, state } = applyMagic(project.code, data.kind);
    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const versions: Ver[] = Array.isArray(project.versions as unknown) ? (project.versions as unknown as Ver[]) : [];
    const nextVersions: Ver[] = [
      ...versions,
      { id: crypto.randomUUID(), code: project.code, at: new Date().toISOString(), prompt: magicVersionNote(data.kind, state) },
    ];
    const trimmed = trimVersions(nextVersions);
    const { error } = await context.supabase.from("projects").update({
      code,
      versions: trimmed as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
    }).eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { state };
  });

/** Cravio 3D Print: keeps the text and material chosen in the viewer on the creation. Free: no AI runs. */
export const savePrintEdit = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      text: z.string().max(200),
      material: z.enum(PRINT_MATERIALS),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects").select("code, versions, owner_id, name").eq("id", data.projectId).maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");
    const previous = readPrintSpec(project.code);
    if (!previous || !project.code) throw new Error("זו לא יצירת הדפסה");
    const spec = sanitizePrintSpec({ ...previous, text: data.text, material: data.material });
    const htmlLang = /<html lang="([A-Za-z-]+)"/.exec(project.code)?.[1];
    const code = renderPrintStudio({ spec, lang: (isLang(htmlLang) ? htmlLang : "he") as BeatLang, name: project.name });
    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const versions: Ver[] = Array.isArray(project.versions as unknown) ? (project.versions as unknown as Ver[]) : [];
    const nextVersions: Ver[] = [
      ...versions,
      { id: crypto.randomUUID(), code: project.code, at: new Date().toISOString(), prompt: "✨ 🖨️" },
    ];
    const trimmed = trimVersions(nextVersions);
    const { error } = await context.supabase.from("projects").update({
      code,
      versions: trimmed as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
    }).eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleFavoriteVersion = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({ projectId: z.string().uuid(), versionId: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects").select("versions, owner_id").eq("id", data.projectId).maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");
    type Ver = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };
    const versions: Ver[] = Array.isArray(project.versions as unknown) ? (project.versions as unknown as Ver[]) : [];
    // Up to 3 starred versions per creation; the browser shows a friendly note on "FAV_LIMIT".
    const r = toggleStar(versions, data.versionId);
    if (!r.ok) throw new Error(r.reason === "limit" ? "FAV_LIMIT" : "גרסה לא נמצאה");
    const { error } = await context.supabase.from("projects").update({
      versions: r.versions as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
    }).eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- AI: advisory chat (does NOT modify code) ----------

/** How Cravio's advisor talks, in both the Advisory page and the builder's advisory chat. */
const ADVISOR_STYLE = `You are Cravio's personal assistant, like a smart friend who knows a lot.
Help with anything the person asks: questions, ideas, explanations, advice, planning, writing, learning, code and design.
Give a genuinely helpful, fairly detailed answer: start with the direct answer, then explain with clear structure, examples and practical tips.
Do not steer unrelated conversations toward building an app, game or product.
Always answer in the language the person writes in.
Format with Markdown: short headings when useful, bullet or numbered lists, **bold** for key points, and code blocks for code.
${OFFER_BUILD_RULE}`;


/**
 * Shared model call for both advisories and Live Voice: the fastest first words win. Groq,
 * then Gemini, OpenAI and the Lovable AI gateway, each with its rotating key pool; a key that
 * is rate-limited, overloaded or silent for a few seconds hands over at once, without an error.
 * Requests with images go to models that can see first.
 *
 * Streams the answer as it is written, so the first words show in about a second.
 * `onDone` receives the full text when the stream ends (used to save the chat).
 */
async function streamAdvisoryModel(
  system: string,
  messages: ModelMessage[],
  onDone?: (text: string) => Promise<unknown> | void,
  quick = false,
): Promise<ReadableStream<string>> {
  // A provider that hasn't started answering in time hands over silently to the next key or
  // provider: 2.5s for quick questions and Live Voice (fastest models first), 4.5s otherwise.
  const attempts = await aiAttempts(messages, {
    purpose: "chat",
    gatewayModel: "google/gemini-3-flash-preview",
    thinking: "minimal",
    firstWordsMs: advisoryFirstWordsMs(quick),
    fastest: quick,
  });
  const base = quick ? `${system}\n\n${QUICK_ANSWER_RULE}` : system;
  const fullSystem = hasImages(messages) ? `${base}\n\n${VISION_CHAT_RULES}` : base;
  const { streamFirstWorking } = await import("./advisory-stream.server");
  const { keepWorking } = await import("./keep-working.server");
  const { stream, finished } = await streamFirstWorking(attempts, fullSystem, messages, onDone).catch((e: unknown) => {
    throw hasLinkedPdf(messages) ? new Error(linkedPdfError(e)) : e;
  });
  // The answer is finished (and saved) on the server even if the browser leaves halfway.
  await keepWorking(finished);
  return stream;
}

/** For a quick question: the first sentence is the answer itself, no preamble. */
const QUICK_ANSWER_RULE = "This is a short, direct question: put the answer in your very first sentence (no preamble, no title), then add only what helps.";

const AdvisoryFileSchema = z.object({
  name: z.string().max(200),
  kind: z.enum(["image", "pdf", "text"]),
  mediaType: z.string().max(100),
  data: z.string().max(MAX_ADVISORY_FILE_DATA_CHARS).optional(),
  /** A large PDF in the person's private folder. */
  path: z.string().max(100).optional(),
  /** A video's still: its id on the person's device. */
  video: z.string().uuid().optional(),
  text: z.string().max(MAX_ADVISORY_TEXT_FILE_CHARS).optional(),
});
const AdvisoryFilesSchema = z
  .array(AdvisoryFileSchema.extend({ parts: z.array(AdvisoryFileSchema).max(MAX_ADVISORY_PARTS).optional() }))
  .max(MAX_ADVISORY_FILES).optional();

/** Model messages for an advisory chat; the person's files become parts of their turn. */
function advisoryModelMessages(safeMessages: ReturnType<typeof sanitizeAdvisoryMessages>): ModelMessage[] {
  return safeMessages.map((m) =>
    m.role === "user" && m.files?.length
      ? { role: "user", content: advisoryUserParts(m) }
      : { role: m.role, content: m.content },
  );
}

const AdvisoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  meta: z.object({ ms: z.number().optional(), credits: z.number().optional() }).optional(),
});

export const advisoryChat = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      messages: z.array(AdvisoryMessageSchema.extend({ files: AdvisoryFilesSchema })).min(1).max(40),
      personal: PersonalContextSchema.optional(),
      rules: z.string().max(MAX_RULES).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const startedAt = Date.now();
    if (!hasAnyAi()) throw new Error("שירות ה-AI לא מוגדר");
    await (await import("./ai-limits.server")).enforceAiLimit(context.userId, "advisory");

    const { data: project } = await context.supabase
      .from("projects").select("code, name, owner_id").eq("id", data.projectId).maybeSingle();
    if (!project) throw new Error("פרויקט לא נמצא");
    if (project.owner_id !== context.userId) throw new Error("אין הרשאה");

    // Advisory chat is free — it never consumes daily credits.
    const system = `${CRAVIO_IDENTITY}
${ADVISOR_STYLE}

The person is working on their Cravio creation "${project.name ?? "Creation"}" and may ask about it.
You can read its current code below, but you never change it here: give advice, explanations, comparisons and suggestions.

Current code:
\`\`\`html
${(project.code ?? "").slice(0, 8000)}
\`\`\``;

    // Roles and lengths are set here on the server, not trusted from the browser.
    const safeMessages = await linkAdvisoryFiles(context.supabase as unknown as SigningClient, context.userId, sanitizeAdvisoryRequest(data.messages));
    const messages = advisoryModelMessages(safeMessages);
    const projectRules = projectRulesMessage(await readProjectRules(context.supabase, data.projectId, data.rules));
    if (projectRules) messages.unshift(projectRules);
    const personal = personalModelMessage(data.personal);
    if (personal) messages.unshift(personal);

    // The answer streams to the browser; the chat is saved once it is complete.
    // The saved chat keeps file names only, never their contents.
    const stream = await streamAdvisoryModel(system, messages, async (text) => {
      // Chat saving off: the answer is shown but not kept with the creation.
      if (!savesChats(context)) return;
      // The builder's conversation also holds builds and test-player notes, and the request carries
      // only its latest messages: the new question and answer are added to what is saved now.
      const { data: current } = await context.supabase
        .from("projects").select("advisory_chat").eq("id", data.projectId).maybeSingle();
      const saved = Array.isArray(current?.advisory_chat) ? (current.advisory_chat as unknown[]) : [];
      const question = safeMessages.at(-1);
      const nextChat = [
        ...saved,
        ...(question?.role === "user" ? [{ ...forStorage(question), at: new Date(startedAt).toISOString() }] : []),
        { role: "assistant" as const, content: text, at: new Date().toISOString(), meta: { ms: Date.now() - startedAt, credits: 0 } },
      ] as unknown as NonNullable<import("@/integrations/supabase/types").Json>;
      await context.supabase.from("projects").update({ advisory_chat: nextChat }).eq("id", data.projectId);
    }, isQuickQuestion(safeMessages.at(-1)?.content ?? "", !!safeMessages.at(-1)?.files?.length));
    return { stream };
  });

// ---------- AI: Live Voice copilot (free, spoken replies) ----------

export const liveVoiceChat = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid().optional(),
      persona: z.enum(["warm", "energetic", "executive"]),
      lang: LangSchema,
      messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).min(1).max(16),
      /** The camera frame and/or attached files for the latest spoken question. */
      files: AdvisoryFilesSchema,
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (!hasAnyAi()) throw new Error("שירות ה-AI לא מוגדר");
    await (await import("./ai-limits.server")).enforceAiLimit(context.userId, "live");
    const { voiceSystemRules } = await import("./voice/live");
    let creation = "";
    if (data.projectId) {
      const { data: project } = await context.supabase
        .from("projects").select("code, name, owner_id").eq("id", data.projectId).maybeSingle();
      if (project && project.owner_id === context.userId) {
        creation = `\n\nThe person is working on their Cravio creation "${project.name ?? "Creation"}". Its current code (for context only, never read code aloud):\n\`\`\`html\n${(project.code ?? "").slice(0, 6000)}\n\`\`\``;
      }
    }
    // Voice chat is free: it never consumes credits. Builds it suggests go through the normal builder.
    // Files go with the latest question only, cleaned the same way as the Advisory's.
    const safe = await linkAdvisoryFiles(context.supabase as unknown as SigningClient, context.userId, sanitizeVoiceMessages([
      ...data.messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
      { ...data.messages.at(-1)!, files: data.files },
    ]));
    if (!safe.length) throw new Error("VOICE_BAD_MESSAGES");
    const sees = !!safe.at(-1)?.files?.length;
    const system = `${CRAVIO_IDENTITY}\n${voiceSystemRules(data.persona, data.lang, sees)}${creation}`;
    const messages: ModelMessage[] = advisoryModelMessages(safe);
    // Spoken replies always take the fast path: the first sentence is spoken as soon as it arrives.
    const stream = await streamAdvisoryModel(system, messages, undefined, true);
    return { stream };
  });

// ---------- AI: general advisory (no project needed, free) ----------

export const generalAdvisoryChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      messages: z.array(AdvisoryMessageSchema.extend({
        content: z.string().max(8000),
        files: AdvisoryFilesSchema,
      })).min(1).max(40),
      wantTitle: z.boolean().optional(),
      personal: PersonalContextSchema.optional(),
      webSearch: z.boolean().optional(),
      lang: LangSchema.optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (!hasAnyAi()) throw new Error("שירות ה-AI לא מוגדר");
    await (await import("./ai-limits.server")).enforceAiLimit(context.userId, "advisory");

    // General advisory is free — it never consumes daily credits and never builds anything.
    const system = `${CRAVIO_IDENTITY}
${ADVISOR_STYLE}${data.wantTitle ? `

Before your answer, write one line exactly in this form: ${ADVISORY_TITLE_PREFIX} <a 2-5 word title for this conversation, in the person's language>
Then a blank line, then your answer.` : ""}`;

    // Roles and lengths are set here on the server, not trusted from the browser.
    // Files are checked again here: known types only, size-capped, and only on the person's turns.
    const safeMessages = await linkAdvisoryFiles(context.supabase as unknown as SigningClient, context.userId, sanitizeAdvisoryRequest(data.messages));
    const messages = advisoryModelMessages(safeMessages);
    const personal = personalModelMessage(data.personal);
    if (personal) messages.unshift(personal);
    // The answer streams as it is written; a first-reply title line is split off in the browser.
    const last = safeMessages.at(-1);
    const quick = !data.wantTitle && isQuickQuestion(last?.content ?? "", !!last?.files?.length);
    // Web search: fresh facts go into the prompt, and the answer ends with clickable sources.
    let webSystem = system;
    let sources = "";
    if (data.webSearch) {
      const ws = await import("./web-search");
      const { webSearch } = await import("./web-search.server");
      const { results } = await webSearch(ws.searchQueryFrom(last?.content ?? ""), data.lang ?? "he");
      webSystem = `${system}\n\n${ws.webContextPrompt(results, new Date().toISOString().slice(0, 10))}`;
      sources = ws.sourcesMarkdown(results, ws.webSearchCopy(data.lang ?? "he").sources);
    }
    const stream = await streamAdvisoryModel(webSystem, messages, undefined, quick && !data.webSearch);
    if (!sources) return { stream };
    const { withSources } = await import("./web-search");
    return { stream: withSources(stream, sources) };
  });

// ---------- Advisory notes (the AI playtest's review) ----------

/** Adds one note from Cravio to the creation's advisory chat (when chats are saved). */
export const postAdvisoryNote = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), content: z.string().min(1).max(4000) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!savesChats(context)) return { saved: false };
    const { data: project } = await context.supabase
      .from("projects").select("advisory_chat").eq("id", data.projectId).eq("owner_id", context.userId).maybeSingle();
    if (!project) throw new Error("לא נמצא");
    const chat = Array.isArray(project.advisory_chat) ? project.advisory_chat : [];
    const next = [...chat, playtestNote(data.content, new Date().toISOString())].slice(-60) as unknown as NonNullable<import("@/integrations/supabase/types").Json>;
    const { error } = await context.supabase.from("projects").update({ advisory_chat: next }).eq("id", data.projectId).eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { saved: true };
  });

// ---------- Project rules (custom instructions for every build and advice) ----------

/** The creation's saved rules, or the device's copy when the database has none (or no column yet). */
async function readProjectRules(
  supabase: AuthedContext["supabase"],
  projectId: string,
  fallback?: string,
): Promise<string> {
  const { data, error } = await supabase.from("projects").select("custom_rules" as never).eq("id", projectId).maybeSingle();
  const saved = !error && data ? cleanRules((data as { custom_rules?: unknown }).custom_rules) : "";
  return saved || cleanRules(fallback);
}

export const getProjectRules = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("projects").select("custom_rules" as never).eq("id", data.projectId).eq("owner_id", context.userId).maybeSingle();
    if (error) return { ready: !rulesColumnMissing(error), rules: "" };
    return { ready: true, rules: cleanRules((row as { custom_rules?: unknown } | null)?.custom_rules) };
  });

export const saveProjectRules = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), rules: z.string().max(MAX_RULES) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("projects").update({ custom_rules: cleanRules(data.rules) || null } as never)
      .eq("id", data.projectId).eq("owner_id", context.userId);
    if (error) {
      if (rulesColumnMissing(error)) return { saved: false as const };
      throw new Error(error.message);
    }
    return { saved: true as const };
  });

// ---------- Prompt wand: a short idea becomes a rich build spec (free) ----------

export const enhancePrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ text: z.string().min(1).max(MAX_ENHANCE_INPUT), lang: LangSchema }).parse(d),
  )
  .handler(async ({ data }) => {
    const { quickText } = await import("./ai-text.server");
    const out = cleanEnhanced(await quickText(enhanceSystem(data.lang), data.text.trim()));
    if (!out) throw new Error("empty");
    return { text: out };
  });
