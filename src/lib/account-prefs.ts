import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mirrorChatSaving } from "./device-prefs";
import { readAccountPrefs, type AccountPrefs } from "./prefs-core";

export const ACCOUNT_PREFS_KEY = ["account-prefs"] as const;

export async function fetchAccountPrefs(): Promise<AccountPrefs> {
  const { data } = await supabase.auth.getSession();
  const prefs = readAccountPrefs(data.session?.user.user_metadata);
  mirrorChatSaving(prefs.saveChats);
  return prefs;
}

/** The signed-in person's account choices (defaults when signed out). */
export function useAccountPrefs() {
  return useQuery({ queryKey: ACCOUNT_PREFS_KEY, queryFn: fetchAccountPrefs, staleTime: 60_000 });
}

/**
 * Saves account choices into the user metadata, then refreshes the login token so the
 * server sees the new choice on the next request.
 */
export async function saveAccountPrefs(patch: Partial<AccountPrefs>): Promise<AccountPrefs> {
  const current = await fetchAccountPrefs();
  const next = { ...current, ...patch };
  const { error } = await supabase.auth.updateUser({ data: { cravio_prefs: next } });
  if (error) throw error;
  mirrorChatSaving(next.saveChats);
  await supabase.auth.refreshSession().catch(() => null);
  return next;
}
