// Cloud Save on the server: reads and writes a creation's saved values, after checking who may use
// which save (cloud-state.ts). Every write goes through the database function cloud_state_put,
// which enforces the size, key-count and rate caps. Before the database update, every call answers
// { ok: false, reason: "migration" } and the page keeps the save on the device instead.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveCreationDevice } from "@/lib/auth/creation-device-middleware";
import {
  CLOUD_KEY_MAX,
  CLOUD_OPS,
  CLOUD_SCOPES,
  cloudAccess,
  cloudDbReason,
  cloudOwnerFor,
  encodeCloudValue,
  isCloudKey,
  type CloudReason,
  type CloudTarget,
} from "./cloud-state";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
async function db(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const target = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("project"), projectId: z.string().uuid() }),
  z.object({ kind: z.literal("publish"), slug: z.string().min(1).max(120).regex(/^[A-Za-z0-9_-]+$/) }),
  z.object({ kind: z.literal("share"), shareId: z.string().min(1).max(120).regex(/^[A-Za-z0-9_-]+$/) }),
]);

/** The creation behind a page, or null when it is not reachable that way. */
async function resolveProject(d: Db, t: CloudTarget): Promise<{ id: string; ownerId: string } | null | "migration"> {
  let q = d.from("projects").select("id, owner_id, is_published, share_permission");
  if (t.kind === "project") q = q.eq("id", t.projectId);
  else if (t.kind === "publish") q = q.eq("publish_slug", t.slug).eq("is_published", true);
  else q = q.eq("share_id", t.shareId);
  const { data, error } = await q.maybeSingle();
  if (error) return cloudDbReason(error) === "migration" ? "migration" : null;
  if (!data) return null;
  if (t.kind === "share" && data.share_permission === "none") return null;
  return { id: data.id, ownerId: data.owner_id };
}

async function readSettings(d: Db, projectId: string): Promise<{ sharedPublish: boolean; sharedLink: boolean } | "migration"> {
  const { data, error } = await d.from("creation_cloud_settings").select("shared_publish, shared_link").eq("project_id", projectId).maybeSingle();
  if (error) return cloudDbReason(error) === "migration" ? "migration" : { sharedPublish: false, sharedLink: false };
  return { sharedPublish: !!data?.shared_publish, sharedLink: !!data?.shared_link };
}

export type CloudOpResult = { ok: true; json?: string | null; keys?: string[] } | { ok: false; reason: CloudReason };

export const cloudStateOp = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) =>
    z
      .object({
        target,
        scope: z.enum(CLOUD_SCOPES),
        op: z.enum(CLOUD_OPS),
        key: z.string().max(CLOUD_KEY_MAX).optional(),
        // The value travels as JSON text and is checked again below and in the database.
        json: z.string().max(40_000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<CloudOpResult> => {
    const d = await db();
    const project = await resolveProject(d, data.target);
    if (project === "migration") return { ok: false, reason: "migration" };
    if (!project) return { ok: false, reason: "forbidden" };
    const settings = await readSettings(d, project.id);
    if (settings === "migration") return { ok: false, reason: "migration" };
    const access = cloudAccess({ scope: data.scope, signedIn: true, via: data.target.kind, isProjectOwner: project.ownerId === context.userId, settings });
    if (access !== "ok") return { ok: false, reason: access };
    const owner = cloudOwnerFor(data.scope, context.userId, project.ownerId);
    const rows = () => d.from("creation_cloud_state").eq("project_id", project.id).eq("scope", data.scope).eq("owner_id", owner);

    if (data.op === "list") {
      const { data: list, error } = await d.from("creation_cloud_state").select("key").eq("project_id", project.id).eq("scope", data.scope).eq("owner_id", owner).order("key").limit(250);
      if (error) return { ok: false, reason: cloudDbReason(error) };
      return { ok: true, keys: ((list ?? []) as { key: string }[]).map((r) => r.key) };
    }
    if (!isCloudKey(data.key)) return { ok: false, reason: "invalid" };
    if (data.op === "get") {
      const { data: row, error } = await d.from("creation_cloud_state").select("value").eq("project_id", project.id).eq("scope", data.scope).eq("owner_id", owner).eq("key", data.key).maybeSingle();
      if (error) return { ok: false, reason: cloudDbReason(error) };
      return { ok: true, json: row ? JSON.stringify(row.value) : null };
    }
    if (data.op === "remove") {
      const { error } = await rows().delete().eq("key", data.key);
      if (error) return { ok: false, reason: cloudDbReason(error) };
      return { ok: true };
    }
    // set
    let value: unknown;
    try {
      value = JSON.parse(data.json ?? "");
    } catch {
      return { ok: false, reason: "invalid" };
    }
    const enc = encodeCloudValue(value);
    if (!enc.ok) return { ok: false, reason: enc.reason };
    const { error } = await d.rpc("cloud_state_put", { p_project: project.id, p_scope: data.scope, p_owner: owner, p_actor: context.userId, p_key: data.key, p_value: value });
    if (error) return { ok: false, reason: cloudDbReason(error) };
    return { ok: true };
  });

// ---------- The owner's switches ----------

export type CloudSettings = { ready: boolean; sharedPublish: boolean; sharedLink: boolean };

async function ownProject(d: Db, projectId: string, userId: string): Promise<boolean> {
  const { data } = await d.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  return data?.owner_id === userId;
}

export const getCloudSettings = createServerFn({ method: "GET" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<CloudSettings> => {
    const d = await db();
    if (!(await ownProject(d, data.projectId, context.userId))) throw new Error("forbidden");
    const s = await readSettings(d, data.projectId);
    return s === "migration" ? { ready: false, sharedPublish: false, sharedLink: false } : { ready: true, ...s };
  });

export const setCloudSettings = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), sharedPublish: z.boolean(), sharedLink: z.boolean() }).parse(d))
  .handler(async ({ data, context }): Promise<CloudSettings> => {
    const d = await db();
    if (!(await ownProject(d, data.projectId, context.userId))) throw new Error("forbidden");
    const { error } = await d
      .from("creation_cloud_settings")
      .upsert({ project_id: data.projectId, shared_publish: data.sharedPublish, shared_link: data.sharedLink, updated_at: new Date().toISOString() }, { onConflict: "project_id" });
    if (error) {
      if (cloudDbReason(error) === "migration") return { ready: false, sharedPublish: false, sharedLink: false };
      throw new Error("failed");
    }
    return { ready: true, sharedPublish: data.sharedPublish, sharedLink: data.sharedLink };
  });
