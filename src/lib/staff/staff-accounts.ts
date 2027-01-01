// Staff accounts that sign in with a username and password (no personal email needed). Pure, so
// the rules are tested. Behind each such account is an internal sign-in address on a
// non-routable domain (".invalid" can never receive mail); it is never shown to anyone, never
// written to the audit log and never sent to the browser by Cravio's own screens.

export const STAFF_ALIAS_DOMAIN = "staff.cravio.invalid";
const USERNAME_RE = /^[a-z0-9][a-z0-9_.-]{2,31}$/;
/** Names nobody may take: they look official or impersonate the owner. */
export const RESERVED_USERNAMES = new Set(["admin", "administrator", "owner", "root", "cravio", "staff", "support", "moderator", "billing", "security", "system", "help", "official", "team", "superadmin", "super-admin"]);

/** "  @Dana.K " → "dana.k" (lower case, NFKC, no leading @, no spaces). */
export function normalizeStaffUsername(v: unknown): string {
  if (typeof v !== "string") return "";
  return v.normalize("NFKC").trim().replace(/^@+/, "").replace(/\s+/g, "").toLowerCase();
}

export type UsernameProblem = "format" | "reserved";

/** Why a (normalized) username can't be used, or null when it is fine. */
export function staffUsernameProblem(username: string): UsernameProblem | null {
  if (!USERNAME_RE.test(username) || /[._-]{2}/.test(username) || /[._-]$/.test(username)) return "format";
  if (RESERVED_USERNAMES.has(username) || /^(cravio|admin|owner|staff)[._-]/.test(username)) return "reserved";
  return null;
}

export const isStaffUsername = (v: unknown): v is string => typeof v === "string" && staffUsernameProblem(v) === null;

// ---------- Passwords ----------

export const STAFF_PASSWORD_MIN = 12;
export const STAFF_PASSWORD_MAX = 72; // bcrypt's limit

export type PasswordProblem = "short" | "long" | "weak" | "username";

/** A new password: 12–72 characters, letters AND digits, not containing the username. */
export function staffPasswordProblem(password: string, username = ""): PasswordProblem | null {
  if (typeof password !== "string" || password.length < STAFF_PASSWORD_MIN) return "short";
  if (password.length > STAFF_PASSWORD_MAX) return "long";
  if (!/[A-Za-z\u0080-\uffff]/.test(password) || !/\d/.test(password) || new Set(password).size < 6) return "weak";
  if (username.length >= 3 && password.toLowerCase().includes(username.toLowerCase())) return "username";
  return null;
}

const UPPER = "ABCDEFGHJKMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "-_.!@#";
const ALL = UPPER + LOWER + DIGITS + SYMBOLS;

type RandomBytes = (n: number) => Uint8Array;
const cryptoBytes: RandomBytes = (n) => {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
};

/** Uniform pick from a set using rejection sampling (no modulo bias). */
function pick(set: string, random: RandomBytes): string {
  const limit = 256 - (256 % set.length);
  for (;;) {
    for (const b of random(8)) if (b < limit) return set[b % set.length];
  }
}

/** A one-time password the owner hands over: 16 characters with every kind, easy to read. */
export function generateTempPassword(random: RandomBytes = cryptoBytes, length = 16): string {
  const chars = [pick(UPPER, random), pick(LOWER, random), pick(DIGITS, random), pick(SYMBOLS, random)];
  while (chars.length < length) chars.push(pick(ALL, random));
  // Shuffle (Fisher–Yates) so the guaranteed kinds aren't always first.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(1)[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** What was typed in the sign-in field is a staff username, not an email. */
export function isStaffUsernameLogin(value: string): boolean {
  const v = value.trim();
  return v.length > 0 && !v.includes("@") && staffUsernameProblem(normalizeStaffUsername(v)) !== "format";
}

// ---------- Internal sign-in address ----------

/** A random internal address, unrelated to the username (so it reveals nothing). */
export function internalStaffAlias(random: RandomBytes = cryptoBytes): string {
  const hex = [...random(12)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `staff-${hex}@${STAFF_ALIAS_DOMAIN}`;
}

export function isInternalStaffAlias(email: unknown): boolean {
  return typeof email === "string" && /^staff-[0-9a-f]{24}@staff\.cravio\.invalid$/i.test(email.trim());
}

/** An email fit to show on screen: internal staff addresses become empty. */
export function displayableEmail(email: string | null | undefined): string {
  return email && !isInternalStaffAlias(email) ? email : "";
}

// ---------- Sign-in throttling ----------

export const STAFF_LOGIN_WINDOW_MIN = 15;
export const STAFF_LOGIN_MAX_FAILURES = 8;

/** True while a username has had too many failed sign-ins in the current window. */
export function staffLoginLocked(failures: number, windowStart: string | null, now = new Date()): boolean {
  if (!windowStart) return false;
  const start = Date.parse(windowStart);
  if (!Number.isFinite(start) || now.getTime() - start > STAFF_LOGIN_WINDOW_MIN * 60_000) return false;
  return failures >= STAFF_LOGIN_MAX_FAILURES;
}

/** Sign-in results the page may show (always generic: never says whether a username exists). */
export type StaffSignInResult =
  | { ok: true; accessToken: string; refreshToken: string; mustChangePassword: boolean }
  | { ok: false; reason: "invalid" | "locked" | "disabled" | "migration" | "failed" };

// ---------- Audit payloads ----------

/** What staff.create records for a username account: never the password or the internal address. */
export function staffCreateAuditDetails(v: { username: string; staffCode: string; role: string; method: "email" | "username"; invited?: boolean }) {
  return { method: v.method, username: v.method === "username" ? v.username : null, code: v.staffCode, role: v.role, invited: !!v.invited, firstSignInChange: v.method === "username" };
}
