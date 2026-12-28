import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaMissing } from "@/lib/community/admin";
import { checkWindow } from "@/lib/ai-limits";
import {
  MESSAGE_MAX,
  REPLY_MAX,
  TICKET_CATEGORIES,
  cleanReply,
  statusAfterReply,
  validateTicket,
  type TicketCategory,
  type TicketProblem,
  type TicketStatus,
} from "./tickets";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

// New tickets per network address: a few a minute, a dozen a day. Per email: 5 an hour (database).
const LIMIT = { perMinute: 3, perDay: 12 };
const hits = new Map<string, number[]>();
function allow(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 86_400_000);
  const ok = checkWindow(recent, now, LIMIT).ok;
  if (ok) recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > 5000) {
    const oldest = hits.keys().next().value;
    if (oldest !== undefined) hits.delete(oldest);
  }
  return ok;
}

/** The caller's network address and (if signed in) account, read from the request. */
async function caller(): Promise<{ ip: string; userId: string | null; email: string | null }> {
  let ip = "";
  let token = "";
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const h = getRequest().headers;
    ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const auth = h.get("authorization") ?? "";
    if (auth.startsWith("Bearer ")) token = auth.slice(7);
  } catch {
    // Not in a request.
  }
  if (token.split(".").length !== 3) return { ip, userId: null, email: null };
  try {
    const d = await db();
    const { data } = await d.auth.getUser(token);
    return { ip, userId: data.user?.id ?? null, email: data.user?.email_confirmed_at ? (data.user.email ?? null) : null };
  } catch {
    return { ip, userId: null, email: null };
  }
}

export type CreateTicketResult =
  | { status: "saved"; code: string; signedIn: boolean }
  | { status: "invalid"; problems: TicketProblem[] }
  | { status: "notReady" | "limited" | "failed" };

/** Opens a ticket (signed in or as a guest). Never returns database text. */
export const createSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        category: z.enum(TICKET_CATEGORIES),
        subject: z.string().max(400),
        message: z.string().max(MESSAGE_MAX * 2),
        creationRef: z.string().max(600).optional(),
        email: z.string().max(400),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<CreateTicketResult> => {
    const v = validateTicket(data);
    if (!v.ok) return { status: "invalid", problems: v.problems };
    const who = await caller();
    if (!allow(who.ip || "unknown")) return { status: "limited" };
    try {
      const d = await db();
      const since = new Date(Date.now() - 3600_000).toISOString();
      const recent = await d.from("support_tickets").select("id", { count: "exact", head: true }).ilike("contact_email", v.value.email).gte("created_at", since);
      if (recent.error) return { status: schemaMissing(recent.error) ? "notReady" : "failed" };
      if ((recent.count ?? 0) >= 5) return { status: "limited" };
      const ins = await d
        .from("support_tickets")
        .insert({ user_id: who.userId, contact_email: v.value.email, category: v.value.category, subject: v.value.subject, creation_ref: v.value.creationRef })
        .select("id, ticket_code")
        .single();
      if (ins.error || !ins.data) return { status: schemaMissing(ins.error) ? "notReady" : "failed" };
      const msg = await d.from("support_messages").insert({ ticket_id: ins.data.id, sender_id: who.userId, sender_type: "user", body: v.value.message });
      if (msg.error) {
        await d.from("support_tickets").delete().eq("id", ins.data.id);
        return { status: "failed" };
      }
      return { status: "saved", code: ins.data.ticket_code as string, signedIn: !!who.userId };
    } catch {
      return { status: "failed" };
    }
  });

export type MyTicket = { id: string; code: string; subject: string; category: TicketCategory; status: TicketStatus; createdAt: string; updatedAt: string };
export type ThreadMessage = { id: string; from: "user" | "staff" | "system"; body: string; at: string };

/** The signed-in person's tickets. `ready: false` before the tables exist. */
export const listMyTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ready: boolean; email: string | null; tickets: MyTicket[] }> => {
    const d = await db();
    const { data: u } = await d.auth.admin.getUserById(context.userId).catch(() => ({ data: { user: null } }));
    const email = u?.user?.email_confirmed_at ? (u.user.email ?? null) : null;
    const { data, error } = await d
      .from("support_tickets")
      .select("id, ticket_code, subject, category, status, created_at, updated_at")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) {
      if (schemaMissing(error)) return { ready: false, email, tickets: [] };
      throw new Error("failed");
    }
    return {
      ready: true,
      email,
      tickets: ((data ?? []) as { id: string; ticket_code: string; subject: string; category: TicketCategory; status: TicketStatus; created_at: string; updated_at: string }[]).map((t) => ({
        id: t.id,
        code: t.ticket_code,
        subject: t.subject,
        category: t.category,
        status: t.status,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      })),
    };
  });

async function ownTicket(d: Awaited<ReturnType<typeof db>>, ticketId: string, userId: string) {
  const { data, error } = await d.from("support_tickets").select("id, status, user_id").eq("id", ticketId).maybeSingle();
  if (error) throw new Error(schemaMissing(error) ? "notReady" : "failed");
  if (!data || data.user_id !== userId) throw new Error("notFound");
  return data as { id: string; status: TicketStatus; user_id: string };
}

/** One of the person's own tickets, with its whole thread. */
export const getMyTicketThread = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ticketId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: TicketStatus; messages: ThreadMessage[] }> => {
    const d = await db();
    const t = await ownTicket(d, data.ticketId, context.userId);
    const { data: rows, error } = await d.from("support_messages").select("id, sender_type, body, created_at").eq("ticket_id", t.id).order("created_at").limit(500);
    if (error) throw new Error("failed");
    return {
      status: t.status,
      messages: ((rows ?? []) as { id: string; sender_type: ThreadMessage["from"]; body: string; created_at: string }[]).map((m) => ({ id: m.id, from: m.sender_type, body: m.body, at: m.created_at })),
    };
  });

/** The person's reply in their own ticket; reopens it unless it is closed. */
export const replyToMyTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ticketId: z.string().uuid(), body: z.string().max(REPLY_MAX * 2) }).parse(d))
  .handler(async ({ data, context }) => {
    const body = cleanReply(data.body);
    if (!body) throw new Error("invalid");
    const d = await db();
    const t = await ownTicket(d, data.ticketId, context.userId);
    const next = statusAfterReply("user", t.status);
    if (next === "closed_for_user") throw new Error("closed");
    const ins = await d.from("support_messages").insert({ ticket_id: t.id, sender_id: context.userId, sender_type: "user", body });
    if (ins.error) throw new Error("failed");
    await d.from("support_tickets").update({ status: next, updated_at: new Date().toISOString() }).eq("id", t.id);
    return { ok: true, status: next };
  });
