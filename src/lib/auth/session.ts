/**
 * Signing in and out quickly and cleanly: instant sign-out (the screen turns to the guest state
 * at once, the server is told in the background), the "auto-login to saved account" setting,
 * and switching between saved accounts.
 */
import type { QueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { dropToken, loadSaved, rememberAccount } from "./saved-accounts";

export const AUTO_LOGIN_KEY = "cravio_auto_login";
const SESSION_FLAG = "cravio_session_started";

const store = () => (typeof window === "undefined" ? null : window.localStorage);

/** On unless the person turned it off. */
export function autoLoginOn(): boolean {
  try {
    return store()?.getItem(AUTO_LOGIN_KEY) !== "off";
  } catch {
    return true;
  }
}
export function setAutoLogin(on: boolean) {
  try {
    store()?.setItem(AUTO_LOGIN_KEY, on ? "on" : "off");
  } catch {
    /* storage blocked */
  }
}

/**
 * With auto-login off, each new visit (a new browser session) starts signed out; the saved
 * accounts stay one tap away on the sign-in page.
 */
export async function applyAutoLogin(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(SESSION_FLAG)) return;
    window.sessionStorage.setItem(SESSION_FLAG, "1");
  } catch {
    return;
  }
  if (autoLoginOn()) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  keepAccount(data.session);
  await supabase.auth.signOut({ scope: "local" }).catch(() => null);
}

/** Saves the signed-in account and its newest token on this device. */
export function keepAccount(session: Session) {
  const u = session.user;
  const m = (u.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    typeof m.full_name === "string" ? m.full_name : typeof m.name === "string" ? m.name : "";
  rememberAccount(
    store(),
    {
      id: u.id,
      email: u.email ?? "",
      name,
      avatarUrl: typeof m.avatar_url === "string" ? m.avatar_url : null,
      provider: typeof u.app_metadata?.provider === "string" ? u.app_metadata.provider : "email",
      token: session.refresh_token,
    },
    Date.now(),
  );
}

/** Keeps the saved-account list in step with sign-ins and token refreshes. */
export function startSavedAccounts(): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (
      session &&
      (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION")
    ) {
      keepAccount(session);
    }
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Signs out at once: every cached piece of the account is cleared before anything else, so no
 * name or credit count lingers; the session on the server is revoked in the background.
 */
export async function signOutNow(qc: QueryClient): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  await qc.cancelQueries();
  qc.clear();
  qc.setQueryData(["app-header-user"], null);
  if (session) dropToken(store(), session.user.id);
  // Local sign-out is instant (no network); the server revokes this session in the background.
  await supabase.auth.signOut({ scope: "local" }).catch(() => null);
  if (session) void supabase.auth.admin.signOut(session.access_token, "local").catch(() => null);
  qc.setQueryData(["app-header-user"], null);
}

/**
 * Switches to another saved account in one tap. The current account's newest token is kept
 * (it is not signed out, so it stays one tap away). Returns false when the saved sign-in has
 * expired: the person then signs in to that account again.
 */
export async function switchAccount(qc: QueryClient, id: string): Promise<boolean> {
  const target = loadSaved(store()).find((a) => a.id === id);
  if (!target?.token) return false;
  const { data } = await supabase.auth.getSession();
  if (data.session) keepAccount(data.session);
  const { data: next, error } = await supabase.auth.refreshSession({ refresh_token: target.token });
  if (error || !next.session) {
    dropToken(store(), id);
    // Stay in the account we were in.
    if (data.session) await supabase.auth.setSession(data.session).catch(() => null);
    return false;
  }
  keepAccount(next.session);
  await qc.cancelQueries();
  qc.clear();
  return true;
}
