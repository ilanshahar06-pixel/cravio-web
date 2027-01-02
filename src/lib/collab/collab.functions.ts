import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveCreationDevice } from "@/lib/auth/creation-device-middleware";
import { COLLAB_TOKEN_RE } from "./collab";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
const missing = (e: { message?: string } | null) => !!e && /collab_|project_collaborators|does not exist|schema cache/i.test(e.message ?? "");

async function ownerOf(projectId: string): Promise<string | null> {
  const { data } = await (await db()).from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  return data?.owner_id ?? null;
}

/** The owner's invite link token (one live link per creation; made on first use). */
export const getCollabInvite = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), fresh: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    if ((await ownerOf(data.projectId)) !== context.userId) throw new Error("not found");
    const d = await db();
    if (data.fresh) {
      const { error } = await d.from("collab_invites").update({ revoked: true }).eq("project_id", data.projectId);
      if (missing(error)) return { notReady: true as const };
    } else {
      const { data: row, error } = await d.from("collab_invites").select("token").eq("project_id", data.projectId).eq("revoked", false).maybeSingle();
      if (missing(error)) return { notReady: true as const };
      if (row) return { token: row.token as string };
    }
    const token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await d.from("collab_invites").insert({ token, project_id: data.projectId, owner_id: context.userId });
    if (error) return missing(error) ? { notReady: true as const } : Promise.reject(new Error(error.message));
    return { token };
  });

/** Joins a creation from an invite link; returns its id. */
export const acceptCollabInvite = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ token: z.string().regex(COLLAB_TOKEN_RE) }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const { data: inv, error } = await d.from("collab_invites").select("project_id, owner_id, revoked").eq("token", data.token).maybeSingle();
    if (error) throw new Error(missing(error) ? "NOT_READY" : "INVALID");
    if (!inv || inv.revoked) throw new Error("INVALID");
    if (inv.owner_id !== context.userId) {
      await d.from("project_collaborators").upsert({ project_id: inv.project_id, user_id: context.userId }, { onConflict: "project_id,user_id", ignoreDuplicates: true });
    }
    return { projectId: inv.project_id as string, owner: inv.owner_id === context.userId };
  });

/** The creation as a collaborator sees it (the owner too); never its private chat or prompts. */
export const getCollabProject = createServerFn({ method: "POST" })
  .middleware([requireActiveCreationDevice])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const d = await db();
    const { data: p } = await d.from("projects").select("id, name, code, owner_id, updated_at").eq("id", data.projectId).maybeSingle();
    if (!p) throw new Error("NO_ACCESS");
    if (p.owner_id !== context.userId) {
      const { data: m, error } = await d.from("project_collaborators").select("user_id").eq("project_id", data.projectId).eq("user_id", context.userId).maybeSingle();
      if (error || !m) throw new Error(missing(error) ? "NOT_READY" : "NO_ACCESS");
    }
    const { data: owner } = await d.from("creator_profiles").select("display_name").eq("user_id", p.owner_id).maybeSingle();
    return { id: p.id as string, name: p.name as string, code: (p.code as string | null) ?? "", updatedAt: p.updated_at as string, ownerId: p.owner_id as string, ownerName: (owner?.display_name as string | undefined) ?? "Cravio Creator", isOwner: p.owner_id === context.userId };
  });
