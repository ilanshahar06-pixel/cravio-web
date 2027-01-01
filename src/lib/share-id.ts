// Share links: new ids made on the server, and finding old ones however a link arrives.
// Pure (no server or browser imports), so it can be tested and used on both sides.

import { SITE_ORIGIN } from "./share-page";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const SHARE_ID_LENGTH = 16;

/** A new share id: 16 random letters and digits (no + / = that break links). */
export function newShareId(random: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  let out = "";
  // 248 = 4 × 62: bytes above it are skipped so every character is equally likely.
  while (out.length < SHARE_ID_LENGTH) {
    for (const b of random(new Uint8Array(32))) {
      if (b < 248 && out.length < SHARE_ID_LENGTH) out += ALPHABET[b % 62];
    }
  }
  return out;
}

/** Ids a share link can carry: new ones (letters, digits) and old base64 ones (+ / =). */
const LOOKS_LIKE_ID = /^[A-Za-z0-9+/=_-]{6,64}$/;

/**
 * The ids to look for, from a link as it arrived: decoded, a "+" that became a space put back, and
 * for an old 12-character id whose last "+" or "/" a chat app cut off, the two possible endings.
 * Empty when it cannot be a share id at all (the page says "not found" at once).
 */
export function shareIdCandidates(raw: string): string[] {
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    /* keep it as it came */
  }
  id = id.trim().replace(/ /g, "+");
  if (!LOOKS_LIKE_ID.test(id)) return [];
  const out = [id];
  // Old ids are 12 base64 characters; one character short means a cut-off ending.
  if (id.length === 11 && /^[A-Za-z0-9+/]+$/.test(id)) out.push(`${id}+`, `${id}/`);
  return out;
}

/** Every link a person copies or sends points to the real site, wherever the page runs. */
export function siteUrl(path: string): string {
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The share page path for an id (old ids with + or / are encoded). */
export const sharePath = (shareId: string) => `/s/${encodeURIComponent(shareId)}`;
