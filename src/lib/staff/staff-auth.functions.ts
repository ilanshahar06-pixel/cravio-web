// Staff sign-in with a username and password, and setting one's own password on first sign-in.
// The internal sign-in address behind a username never leaves the server. Every answer is
// generic, so nobody can tell from the page whether a username exists.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { adminDb, writeAudit } from "./actor.server";
import {
  STAFF_PASSWORD_MAX,
  isInternalStaffAlias,
  normalizeStaffUsername,
  staffLoginLocked,
  staffPasswordProblem,
  staffUsernameProblem,
  type StaffSignInResult,
} from "./staff-accounts";

export const staffUsernameSignIn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ username: z.string().max(64), password: z.string().min(1).max(STAFF_PASSWORD_MAX) }).parse(d))
  .handler(async ({ data }): Promise<StaffSignInResult> => {
    const username = normalizeStaffUsername(data.username);
    if (staffUsernameProblem(username) === "format") return { ok: false, reason: "invalid" };
    const db = await adminDb();
    const record = async (failed: boolean): Promise<number> => {
      const r = await db.rpc("staff_login_register", { p_username: username, p_failed: failed });
      return r.error ? 0 : Number(r.data ?? 0);
    };
    // Locked after too many failures in 15 minutes (counted per username; no IPs stored).
    const { data: attempts, error: aErr } = await db.from("staff_login_attempts").select("failures, window_start").eq("username", username).maybeSingle();
    if (aErr && schemaMissing(aErr)) return { ok: false, reason: "migration" };
    if (attempts && staffLoginLocked(attempts.failures, attempts.window_start)) return { ok: false, reason: "locked" };

    const { data: prof, error } = await db.from("staff_profiles").select("user_id, is_active, must_change_password").eq("username", username).maybeSingle();
    if (error) return { ok: false, reason: schemaMissing(error) ? "migration" : "failed" };
    if (!prof) {
      await record(true);
      return { ok: false, reason: "invalid" };
    }
    const { data: u } = await db.auth.admin.getUserById(prof.user_id);
    const email = u?.user?.email;
    if (!isInternalStaffAlias(email)) {
      await record(true);
      return { ok: false, reason: "invalid" };
    }
    const { publicClient } = await import("@/lib/public-client.server");
    const auth = publicClient().auth;
    const { data: session, error: signErr } = await auth.signInWithPassword({ email: email as string, password: data.password });
    if (signErr || !session.session) {
      // A switched-off account is banned from signing in, so it lands here too: same answer.
      await record(true);
      return { ok: false, reason: "invalid" };
    }
    await record(false);
    if (!prof.is_active) {
      await auth.signOut().catch(() => {});
      return { ok: false, reason: "disabled" };
    }
    return { ok: true, accessToken: session.session.access_token, refreshToken: session.session.refresh_token, mustChangePassword: !!prof.must_change_password };
  });

/** Sets the signed-in staff member's own password (required after a temporary one). */
export const staffSetOwnPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ password: z.string().max(STAFF_PASSWORD_MAX) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true } | { ok: false; reason: "short" | "long" | "weak" | "username" | "forbidden" | "failed" }> => {
    const db = await adminDb();
    const { data: prof, error } = await db.from("staff_profiles").select("username, is_active, staff_code").eq("user_id", context.userId).maybeSingle();
    if (error || !prof || !prof.is_active) return { ok: false, reason: "forbidden" };
    const problem = staffPasswordProblem(data.password, prof.username ?? "");
    if (problem) return { ok: false, reason: problem };
    const up = await db.auth.admin.updateUserById(context.userId, { password: data.password });
    if (up.error) return { ok: false, reason: "failed" };
    const { error: e2 } = await db.from("staff_profiles").update({ must_change_password: false, updated_at: new Date().toISOString() }).eq("user_id", context.userId);
    if (e2) return { ok: false, reason: "failed" };
    await writeAudit(db, context.userId, "staff.update", "staff", context.userId, { code: prof.staff_code, change: "own_credential_set" });
    return { ok: true };
  });
