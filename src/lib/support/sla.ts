// Ticket priority and wait-time (SLA) state for the staff queues. Pure and browser-safe.
import type { TicketCategory, TicketStatus } from "./tickets";

export const HOUR = 3_600_000;
export const WARN_AFTER = 24 * HOUR;
export const OVERDUE_AFTER = 48 * HOUR;

export type Priority = "high" | "normal";
/** none: not waiting on staff (waiting_user, resolved, closed). */
export type WaitState = "none" | "ok" | "warning" | "overdue";
export type SlaTicket = { category: TicketCategory | string; status: TicketStatus | string; createdAt: string; updatedAt: string };
export type SlaInfo = { priority: Priority; state: WaitState; waitingMs: number; ageLabel: string };

/** Content reports jump the queue. */
export function ticketPriority(t: Pick<SlaTicket, "category">): Priority {
  return t.category === "content_report" ? "high" : "normal";
}

/** "45m", "3h", "1d", "2d": the compact age label shown on badges. */
export function ageLabel(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

const time = (iso: string): number => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : NaN;
};

/**
 * How long an open ticket has waited for staff: since the last activity (a new ticket or the
 * person's latest reply). Tickets that wait on the person, or are resolved or closed, never alert.
 */
export function slaOf(t: SlaTicket, now = Date.now()): SlaInfo {
  const priority = ticketPriority(t);
  const since = Number.isFinite(time(t.updatedAt)) ? time(t.updatedAt) : time(t.createdAt);
  const waitingMs = Number.isFinite(since) ? Math.max(0, now - since) : 0;
  if (t.status !== "open") return { priority, state: "none", waitingMs, ageLabel: ageLabel(waitingMs) };
  const state: WaitState = waitingMs >= OVERDUE_AFTER ? "overdue" : waitingMs >= WARN_AFTER ? "warning" : "ok";
  return { priority, state, waitingMs, ageLabel: ageLabel(waitingMs) };
}

/** Waiting on staff for 24h or more. */
export const isOverdue = (t: SlaTicket, now = Date.now()) => {
  const s = slaOf(t, now).state;
  return s === "warning" || s === "overdue";
};

/** Priority first, then tickets waiting on staff (oldest first), then the rest (newest activity first). */
export function sortQueue<T extends SlaTicket>(list: readonly T[], now = Date.now()): T[] {
  const info = new Map(list.map((t) => [t, slaOf(t, now)]));
  return [...list].sort((a, b) => {
    const A = info.get(a)!;
    const B = info.get(b)!;
    if (A.priority !== B.priority) return A.priority === "high" ? -1 : 1;
    const aw = A.state !== "none";
    const bw = B.state !== "none";
    if (aw !== bw) return aw ? -1 : 1;
    if (aw) return B.waitingMs - A.waitingMs;
    return time(b.updatedAt) - time(a.updatedAt);
  });
}

export const QUEUE_FILTERS = ["all", "overdue", "high"] as const;
export type QueueFilter = (typeof QUEUE_FILTERS)[number];

export function filterQueue<T extends SlaTicket>(list: readonly T[], filter: QueueFilter, now = Date.now()): T[] {
  if (filter === "overdue") return list.filter((t) => isOverdue(t, now));
  if (filter === "high") return list.filter((t) => ticketPriority(t) === "high");
  return [...list];
}

/** Content reports: anything still open or under review is high priority, oldest first. */
export type SlaReport = { status: string; createdAt: string };
export const reportIsActive = (r: SlaReport) => r.status === "open" || r.status === "reviewing";
export function sortReports<T extends SlaReport>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const aa = reportIsActive(a);
    const ba = reportIsActive(b);
    if (aa !== ba) return aa ? -1 : 1;
    return aa ? time(a.createdAt) - time(b.createdAt) : time(b.createdAt) - time(a.createdAt);
  });
}
