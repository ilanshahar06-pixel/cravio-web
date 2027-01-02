// Server only: who the caller is (owner by protected account ID, staff roles from the database)
// and the audit log. Never reads roles from the browser or from user metadata.
import { schemaMissing } from "@/lib/community/admin";
import { NO_ACCESS, actorFrom, can, sanitizeAuditDetails, type AuditAction, type Permission, type StaffActor } from "./permissions";

// The staff tables come from a migration the generated types don't know yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = any;

export async function adminDb(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type AccountIdentity = { id?: string; email_confirmed_at?: string | null };

/** A staff role is usable only after the account's email has been confirmed. */
async function confirmedAccount(db: Db, userId: string): Promise<AccountIdentity | null> {
  try {
    const { data } = await db.auth.admin.getUserById(userId);
    const user = data?.user as AccountIdentity | null | undefined;
    return user?.id === userId && user.email_confirmed_at ? user : null;
  } catch {
    return null;
  }
}

/** Only explicitly enrolled account IDs are owners. Email claims never grant ownership. */
export async function isOwner(db: Db, userId: string): Promise<boolean> {
  const user = await confirmedAccount(db, userId);
  if (!user) return false;
  try {
    const { data: membership, error } = await db.from("app_owner_accounts")
      .select("user_id").eq("user_id", userId).maybeSingle();
    return !error && membership?.user_id === userId;
  } catch {
    return false;
  }
}

export type ActorResult = { actor: StaffActor; migrated: boolean };

/** Reads the caller's roles fresh on every call. Missing tables mean no staff roles (owner still works). */
export async function resolveActor(userId: string, db?: Db): Promise<ActorResult> {
  const d = db ?? (await adminDb());
  const owner = await isOwner(d, userId);
  const [roles, full, account] = await Promise.all([
    d.from("user_roles").select("role").eq("user_id", userId),
    d.from("staff_profiles").select("is_active, must_change_password").eq("user_id", userId).maybeSingle(),
    confirmedAccount(d, userId),
  ]);
  // Before the username update the first-password column is missing: read the active flag alone.
  const profile = full.error && schemaMissing(full.error) ? await d.from("staff_profiles").select("is_active").eq("user_id", userId).maybeSingle() : full;
  const migrated = !schemaMissing(roles.error) && !schemaMissing(profile.error);
  if (roles.error || (profile.error && !schemaMissing(profile.error))) {
    return { actor: { ...NO_ACCESS(userId), isOwner: owner }, migrated };
  }
  // A role row written for an invited or otherwise unconfirmed address grants nothing until
  // the real mailbox owner confirms it. Username staff accounts are created already confirmed.
  const proof = account ? await d.rpc("staff_mailbox_proven", { uid: userId }) : null;
  const roleRows = proof && !proof.error && proof.data === true ? (roles.data ?? []) : [];
  return { actor: actorFrom(userId, owner, roleRows, profile.error ? null : (profile.data ?? null)), migrated };
}

/**
 * Throws unless the caller may do this right now (roles and the active flag are re-read on every
 * call): "disabled" for a staff member whose access was switched off, "forbidden" otherwise.
 */
export async function requirePermission(userId: string, perm: Permission | Permission[], db?: Db): Promise<ActorResult & { db: Db }> {
  const d = db ?? (await adminDb());
  const res = await resolveActor(userId, d);
  const perms = Array.isArray(perm) ? perm : [perm];
  if (!perms.some((p) => can(res.actor, p))) {
    if (res.actor.mustChangePassword && !res.actor.isOwner) throw new Error("password");
    throw new Error(res.actor.disabled && !res.actor.isOwner ? "disabled" : "forbidden");
  }
  return { ...res, db: d };
}

/**
 * Owner-only endpoints: the permission must be owner-only AND the caller must be the owner by
 * protected account membership (a staff role, admin included, is never enough).
 */
export async function requireOwner(userId: string, perm: Permission, db?: Db): Promise<ActorResult & { db: Db }> {
  const res = await requirePermission(userId, perm, db);
  if (res.actor.isOwner !== true) throw new Error("forbidden");
  return res;
}

/**
 * Appends to staff_audit_logs (details sanitized: no secrets, masked emails). Returns false when
 * it could not be written; callers that show private data must stop in that case (fail closed).
 */
export async function writeAudit(
  db: Db,
  staffUserId: string,
  action: AuditAction,
  targetType: string,
  targetId: string | null,
  details: unknown = {},
): Promise<boolean> {
  try {
    const { error } = await db.from("staff_audit_logs").insert({
      staff_user_id: staffUserId,
      action,
      target_type: targetType.slice(0, 40),
      target_id: targetId ? targetId.slice(0, 200) : null,
      details: sanitizeAuditDetails(details),
    });
    if (error) console.error("[staff] audit write failed", error.code ?? "");
    return !error;
  } catch {
    return false;
  }
}

/** A server error as a code for the page (never database text). */
export function staffErrorCode(e: { message?: string; code?: string } | null | undefined): "migration" | "failed" {
  return schemaMissing(e) ? "migration" : "failed";
}
