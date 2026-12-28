import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cleanBio, extraHashes, isSuperAdminEmail, MAX_BIO, readPin, schemaMissing } from "./admin";
import { requirePermission, writeAudit } from "@/lib/staff/actor.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

// The tables below come from a later migration, so the generated types do not know them yet.
type Loose = {
  from: (t: string) => {
    select: (c: string) => {
      eq: (
        k: string,
        v: unknown,
      ) => {
        maybeSingle: () => Promise<{
          data: unknown;
          error: { message?: string; code?: string } | null;
        }>;
      };
    };
    upsert: (
      row: Record<string, unknown>,
    ) => Promise<{ error: { message?: string; code?: string } | null }>;
  };
};

/** True only for a confirmed sign-in whose email hashes to a super-admin. */
async function checkAdmin(userId: string): Promise<boolean> {
  const db = await admin();
  const { data } = await db.auth.admin.getUserById(userId);
  const user = data?.user;
  if (!user?.email || !user.email_confirmed_at) return false;
  return isSuperAdminEmail(user.email, extraHashes(process.env.SUPER_ADMIN_EMAIL_HASHES));
}

/**
 * The showcase tools: the owner, admins and community managers (pin / feature); unpublishing
 * needs the owner or an admin. Roles are re-read from the database on every call.
 */
async function requireStaff(userId: string, perm: "community.showcase" | "content.unpublish") {
  await requirePermission(userId, perm);
}

export const getAdminStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ admin: await checkAdmin(context.userId) }));

async function readShowcasePin(): Promise<string | null> {
  const db = (await admin()) as unknown as Loose;
  const { data, error } = await db
    .from("arcade_settings")
    .select("value")
    .eq("key", "showcase_pin")
    .maybeSingle();
  if (error) return null;
  return readPin((data as { value?: unknown } | null)?.value ?? null);
}

/** The pinned #1 showcase creation, for everyone. Null when nothing is pinned or before the migration. */
export const getShowcasePin = createServerFn({ method: "GET" }).handler(async () => {
  const id = await readShowcasePin();
  if (!id) return null;
  const db = await admin();
  const { data } = await db
    .from("projects")
    .select("id, owner_id, name, category, tagline, publish_slug, remix_locked")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();
  if (!data) return null;
  const { data: prof } = await db
    .from("creator_profiles")
    .select("display_name")
    .eq("user_id", data.owner_id)
    .maybeSingle();
  return { ...data, creator_name: prof?.display_name ?? "Cravio Creator" };
});

/** Published creations with their featured flag, for the admin drawer. */
export const adminListShowcase = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.userId, "community.showcase");
    const db = await admin();
    const cols = "id, owner_id, name, publish_slug, published_at";
    let res = await db
      .from("projects")
      .select(`${cols}, featured` as typeof cols)
      .eq("is_published", true)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(100);
    let migrated = true;
    if (res.error && schemaMissing(res.error)) {
      migrated = false;
      res = await db
        .from("projects")
        .select(cols)
        .eq("is_published", true)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(100);
    }
    if (res.error) throw new Error("failed");
    const rows = (res.data ?? []) as unknown as {
      id: string;
      owner_id: string;
      name: string;
      publish_slug: string | null;
      published_at: string | null;
      featured?: boolean;
    }[];
    const ids = [...new Set(rows.map((r) => r.owner_id))];
    const profiles = ids.length
      ? await db.from("creator_profiles").select("user_id, display_name").in("user_id", ids)
      : { data: [] };
    const names = new Map((profiles.data ?? []).map((p) => [p.user_id, p.display_name]));
    return {
      migrated,
      pin: await readShowcasePin(),
      items: rows.map((r) => ({
        ...r,
        featured: !!r.featured,
        creator_name: names.get(r.owner_id) ?? "Cravio Creator",
      })),
    };
  });

export const adminSetPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(context.userId, "community.showcase");
    const before = await readShowcasePin();
    const db = (await admin()) as unknown as Loose;
    const { error } = await db
      .from("arcade_settings")
      .upsert({
        key: "showcase_pin",
        value: { projectId: data.projectId },
        updated_at: new Date().toISOString(),
      });
    if (error) throw new Error(schemaMissing(error) ? "migration" : "failed");
    await writeAudit(await admin(), context.userId, "community.pin", "project", data.projectId ?? before, { from: before, to: data.projectId });
    return { ok: true };
  });

export const adminSetFeatured = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), featured: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(context.userId, "community.showcase");
    const db = await admin();
    const { error } = await db
      .from("projects")
      .update({ featured: data.featured } as never)
      .eq("id", data.id);
    if (error) throw new Error(schemaMissing(error) ? "migration" : "failed");
    await writeAudit(db, context.userId, "community.feature", "project", data.id, { featured: data.featured });
    return { ok: true };
  });

export const adminUnpublish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(context.userId, "content.unpublish");
    const db = await admin();
    const { error } = await db.from("projects").update({ is_published: false }).eq("id", data.id);
    if (error) throw new Error("failed");
    await writeAudit(db, context.userId, "community.unpublish", "project", data.id);
    // An unpublished creation can't stay pinned.
    if ((await readShowcasePin()) === data.id) {
      const loose = db as unknown as Loose;
      await loose
        .from("arcade_settings")
        .upsert({
          key: "showcase_pin",
          value: { projectId: null },
          updated_at: new Date().toISOString(),
        });
    }
    return { ok: true };
  });

/** Ids of featured creations, for the arcade. Empty before the migration. */
export const listFeaturedIds = createServerFn({ method: "GET" }).handler(async () => {
  const db = await admin();
  const { data, error } = await db
    .from("projects")
    .select("id")
    .eq("is_published", true)
    .eq("featured" as never, true as never)
    .limit(30);
  if (error) return [] as string[];
  return (data ?? []).map((r) => r.id);
});

// ---------- Creator bio ----------

export const getCreatorBio = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ creatorId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: row, error } = await db
      .from("creator_profiles")
      .select("bio" as "display_name")
      .eq("user_id", data.creatorId)
      .maybeSingle();
    if (error) return { bio: "", stored: !schemaMissing(error) };
    return {
      bio: ((row as unknown as { bio?: string | null } | null)?.bio ?? "").slice(0, MAX_BIO),
      stored: true,
    };
  });

export const saveCreatorBio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ bio: z.string().max(MAX_BIO * 2) }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { error } = await db
      .from("creator_profiles")
      .update({ bio: cleanBio(data.bio) } as never)
      .eq("user_id", context.userId);
    if (error) {
      if (schemaMissing(error)) return { saved: false };
      throw new Error(error.message);
    }
    return { saved: true };
  });
