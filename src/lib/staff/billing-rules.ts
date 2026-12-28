// Compensation credits: who may grant, how much, and the owner-set daily cap per staff member.
// Pure; the server checks these first and the database function enforces the cap atomically.
import { can, type StaffActor } from "./permissions";

export const DEFAULT_DAILY_CAP = 50;
export const MAX_DAILY_CAP = 1000;
export const MAX_GRANT = 500;
export const REASON_MIN = 5;
export const REASON_MAX = 500;

export type GrantCheck = "ok" | "forbidden" | "self" | "amount" | "reason" | "cap";

export function remainingCap(cap: number, usedToday: number): number {
  return Math.max(0, Math.floor(cap) - Math.max(0, Math.floor(usedToday)));
}

/** A cap the owner may set: a whole number from 0 to 1000. */
export const isValidCap = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_DAILY_CAP;

/**
 * Whether a grant may go ahead. Billing staff and admins are held to their daily cap; the owner
 * is not (but every grant is still at most 500 and always logged). Nobody grants to themselves.
 */
export function checkGrant(a: { actor: StaffActor | null | undefined; targetUserId: string; amount: number; reason: string; usedToday: number; cap: number }): GrantCheck {
  if (!can(a.actor, "billing.grant")) return "forbidden";
  if (a.targetUserId === a.actor!.userId) return "self";
  if (!Number.isInteger(a.amount) || a.amount < 1 || a.amount > MAX_GRANT) return "amount";
  const reason = a.reason.trim();
  if (reason.length < REASON_MIN || reason.length > REASON_MAX) return "reason";
  if (!a.actor!.isOwner && a.amount > remainingCap(a.cap, a.usedToday)) return "cap";
  return "ok";
}

/** Only the owner sets daily caps, and never their own (nobody raises their own cap). */
export function canSetCap(actor: StaffActor | null | undefined, staffUserId: string): boolean {
  return can(actor, "billing.caps") && !!actor && staffUserId !== actor.userId;
}

/** Billing lookups show plan state only: these fields never leave the server. */
export const BILLING_SECRET_FIELDS = ["stripe_customer_id", "stripe_subscription_id", "card", "payment_method", "client_secret"] as const;
