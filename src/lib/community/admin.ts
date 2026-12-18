// Super-admin access. The repository is public, so the owner's addresses are stored only as
// SHA-256 hashes; the check runs on the server, against a confirmed sign-in email.

/** SHA-256 of the owner's sign-in emails (lowercase, trimmed). */
export const SUPER_ADMIN_HASHES: readonly string[] = [
  "bfbe3126290a10707f90fb957148a1afb0497a21c49d99d2d94b907fd96a154a",
  "00829161c5ddaee40eff38462f2cac39d60c172f600cf6da8788e662040ed89a",
];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Extra hashes from the server environment (comma separated), for adding admins without a deploy. */
export function extraHashes(env: string | undefined): string[] {
  return (env ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[0-9a-f]{64}$/.test(s));
}

export async function isSuperAdminEmail(
  email: string | null | undefined,
  extra: string[] = [],
): Promise<boolean> {
  if (!email) return false;
  const h = await sha256Hex(normalizeEmail(email));
  return SUPER_ADMIN_HASHES.includes(h) || extra.includes(h);
}

/** The pinned #1 showcase item, read from the arcade settings value. */
export function readPin(value: unknown): string | null {
  const v = value as { projectId?: unknown } | null;
  return v && typeof v.projectId === "string" && /^[0-9a-f-]{36}$/i.test(v.projectId)
    ? v.projectId
    : null;
}

export const MAX_BIO = 280;
export function cleanBio(bio: string): string {
  return bio
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_BIO);
}

/** True when an error says a column or table from a later migration is not there yet. */
export function schemaMissing(
  error: { message?: string; code?: string } | null | undefined,
): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "42P01" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    /column .* does not exist|relation .* does not exist|could not find the .* (column|table)|schema cache/i.test(
      error.message ?? "",
    )
  );
}
