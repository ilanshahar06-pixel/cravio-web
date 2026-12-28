// "Contact support" links with details filled in: /support?category=bug&projectId=…&ref=…&error=…
// Everything that goes into, or comes out of, the URL passes through here: only known
// categories, Cravio ids/links, and a short error summary with secrets, emails and stack traces
// removed. Never prompts, never HTML.
import { isTicketCategory, cleanCreationRef, type TicketCategory } from "./tickets";

export const ERROR_SUMMARY_MAX = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SECRET_PATTERNS: RegExp[] = [
  /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}/g, // JWTs
  /\bBearer\s+\S+/gi,
  /\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{4,}/g,
  /\b(whsec|sb_secret|sb_publishable|ghp|gho|github_pat|xox[abprs])_[A-Za-z0-9_-]{4,}/g,
  /\bAKIA[0-9A-Z]{12,}/g,
  /\bAIza[0-9A-Za-z_-]{20,}/g,
  /\b(api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret|password|passwd|pwd|cookie|session|authorization|apikey|key)\s*[:=]\s*("[^"]*"|'[^']*'|[^\s&;,]+)/gi,
  /[?&][^=\s&]*(token|key|secret|sig|signature|code|auth|session)[^=\s&]*=[^\s&]*/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, // emails
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}\b/g, // card-like numbers
  /\b[A-Fa-f0-9]{32,}\b/g, // long hex strings
  /\b[A-Za-z0-9+/_-]{40,}={0,2}/g, // long base64-ish strings
];

/**
 * A short, safe error summary: the first meaningful line, no stack trace, no HTML, no secrets
 * or emails, at most 200 characters.
 */
export function sanitizeErrorSummary(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^at\s|^\s*at\s|^(Error|TypeError|ReferenceError)?\s*stack/i.test(l) && !/\.(tsx?|jsx?|mjs):\d+/.test(l));
  let s = (lines[0] ?? "").replace(/<[^>]*>/g, " ").replace(/[<>"'`]/g, " ");
  for (const p of SECRET_PATTERNS) s = s.replace(p, "[hidden]");
  s = s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  return s.length > ERROR_SUMMARY_MAX ? `${s.slice(0, ERROR_SUMMARY_MAX - 1).trimEnd()}…` : s;
}

export type SupportPrefill = { category?: TicketCategory; creationRef?: string; error?: string };

/** Reads /support's query string (anything untrusted is dropped). Used as the route's validateSearch. */
export function parseSupportSearch(search: Record<string, unknown>): SupportPrefill {
  const out: SupportPrefill = {};
  const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
  const cat = one(search.category);
  if (isTicketCategory(cat)) out.category = cat;
  const pid = one(search.projectId);
  const ref = one(search.ref);
  if (typeof pid === "string" && UUID.test(pid.trim())) out.creationRef = pid.trim().toLowerCase();
  else if (typeof ref === "string" && ref.length <= 600) {
    const r = cleanCreationRef(ref);
    if (r && r !== "invalid") out.creationRef = r;
  }
  const err = sanitizeErrorSummary(one(search.error));
  if (err) out.error = err;
  return out;
}

/** The query object for a "Contact support" link. */
export function supportSearch(o: { category?: TicketCategory; projectId?: string | null; slug?: string | null; error?: unknown }): SupportPrefill & { projectId?: string; ref?: string } {
  const out: { category?: TicketCategory; projectId?: string; ref?: string; error?: string } = {};
  if (o.category && isTicketCategory(o.category)) out.category = o.category;
  if (o.projectId && UUID.test(o.projectId)) out.projectId = o.projectId.toLowerCase();
  else if (o.slug && /^[A-Za-z0-9_-]{1,120}$/.test(o.slug)) out.ref = `/p/${o.slug}`;
  const err = sanitizeErrorSummary(typeof o.error === "string" ? o.error : o.error instanceof Error ? o.error.message : "");
  if (err) out.error = err;
  return out;
}

/** The same as a ready-to-use path, e.g. for plain links. */
export function supportHref(o: Parameters<typeof supportSearch>[0]): string {
  const q = new URLSearchParams(Object.entries(supportSearch(o)).filter(([, v]) => typeof v === "string") as [string, string][]);
  const s = q.toString();
  return s ? `/support?${s}` : "/support";
}

/** The ticket message's opening line for an error report (the person adds the rest). */
export function errorPrefillMessage(error: string | undefined, label: string): string {
  return error ? `${label}: ${error}\n\n` : "";
}
