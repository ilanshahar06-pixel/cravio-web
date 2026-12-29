import { useQuery } from "@tanstack/react-query";
import { displayableEmail } from "@/lib/staff/staff-accounts";
import { supabase } from "@/integrations/supabase/client";

export type SettingsAccount = {
  id: string;
  email: string;
  name: string;
  verified: boolean;
  metadata: Record<string, unknown>;
  /** Signed up with email and password (Google-only accounts have none). */
  hasPassword: boolean;
  viaGoogle: boolean;
  mfaOn: boolean;
};

export const SETTINGS_ACCOUNT_KEY = ["settings-account"] as const;

/** Everything the settings tabs need about the signed-in person, or null when signed out. */
export function useSettingsAccount() {
  return useQuery({
    queryKey: SETTINGS_ACCOUNT_KEY,
    staleTime: 30_000,
    queryFn: async (): Promise<SettingsAccount | null> => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return null;
      const [{ data: profile }, factors] = await Promise.all([
        supabase
          .from("creator_profiles")
          .select("display_name, verified")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase.auth.mfa.listFactors().catch(() => null),
      ]);
      const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
      const providers = (user.identities ?? []).map((i) => i.provider);
      const fallback =
        typeof metadata.full_name === "string"
          ? metadata.full_name
          : typeof metadata.name === "string"
            ? metadata.name
            : displayableEmail(user.email).split("@")[0];
      return {
        id: user.id,
        email: displayableEmail(user.email),
        name: profile?.display_name || fallback,
        verified: profile?.verified === true,
        metadata,
        hasPassword: providers.includes("email"),
        viaGoogle: providers.includes("google"),
        mfaOn: (factors?.data?.totp ?? []).some((f) => f.status === "verified"),
      };
    },
  });
}

/**
 * Uploads a picture to the "avatars" bucket under the person's own folder, removes their
 * older picture of the same kind, and returns the new public address.
 */
export async function uploadPicture(
  userId: string,
  kind: "avatar" | "banner",
  blob: Blob,
): Promise<string> {
  const bucket = supabase.storage.from("avatars");
  const path = `${userId}/${kind}-${Date.now()}.jpg`;
  const { error } = await bucket.upload(path, blob, {
    contentType: "image/jpeg",
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) throw error;
  await removePictures(userId, kind, path);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Removes the person's pictures of one kind, except `keep`. */
export async function removePictures(userId: string, kind: "avatar" | "banner", keep?: string) {
  try {
    const bucket = supabase.storage.from("avatars");
    const { data: files } = await bucket.list(userId);
    const old = (files ?? [])
      .map((f) => `${userId}/${f.name}`)
      .filter((p) => p !== keep && p.startsWith(`${userId}/${kind}-`));
    if (old.length) await bucket.remove(old);
  } catch {
    // Old pictures that stay behind are harmless.
  }
}

/** Storage that was never set up answers with "Bucket not found". */
export function storageMissing(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message: unknown }).message)
        : "";
  return /bucket not found|not found/i.test(msg);
}
