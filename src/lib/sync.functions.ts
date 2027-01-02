// Account sync: the person's AI instructions and memories, and their advisory chats,
// kept with the account so every device sees the same thing.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PersonalContextSchema, sanitizePersonal, type PersonalContext } from "./prefs-core";
import { MAX_ADVISORY_MESSAGE_CHARS, MAX_SAVED_CONVERSATIONS } from "./advisory-chat";

/** True when the table is not there yet (the sync SQL wasn't run). */
function missingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist|could not find the table/i.test(error.message ?? "")
  );
}

type Ctx = { supabase: unknown; userId: string };
// The generated database types don't know the sync tables, so they are reached untyped.
type Untyped = {
  from: (table: string) => {
    select: (cols: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
    upsert: (rows: unknown, opts?: unknown) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
    delete: () => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
};
const db = (context: Ctx) => context.supabase as Untyped;

// ---------- AI instructions and memories ----------

export const getPersonalSync = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<{ available: boolean; personal: PersonalContext | null }> => {
      const { data, error } = await db(context)
        .from("user_settings")
        .select("personal")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (error) {
        if (missingTable(error)) return { available: false, personal: null };
        throw new Error(error.message);
      }
      return { available: true, personal: data ? sanitizePersonal(data.personal) : null };
    },
  );

export const savePersonalSync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ personal: PersonalContextSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await db(context)
      .from("user_settings")
      .upsert(
        {
          user_id: context.userId,
          personal: sanitizePersonal(data.personal),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    if (error) {
      if (missingTable(error)) return { stored: false };
      throw new Error(error.message);
    }
    return { stored: true };
  });

// ---------- Advisory chats ----------

const FileMetaSchema = z.object({
  name: z.string().max(200),
  kind: z.string().max(20).optional(),
  /** A video's id on the device it was sent from. */
  video: z.string().max(60).optional(),
  mediaType: z.string().max(100).optional(),
});
const ConversationSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().max(200),
  updatedAt: z.number().int().nonnegative(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(MAX_ADVISORY_MESSAGE_CHARS * 2),
        files: z.array(FileMetaSchema).max(10).optional(),
        // Work time and credits of an answer, for the message's Details popover.
        meta: z
          .object({
            ms: z.number().nonnegative().max(6 * 3600_000).optional(),
            credits: z.number().nonnegative().max(1000).optional(),
          })
          .optional(),
      }),
    )
    .min(1)
    .max(200),
});
export type SyncedConversation = z.infer<typeof ConversationSchema>;

export const listConversationsSync = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<{ available: boolean; conversations: SyncedConversation[] }> => {
      const { data, error } = await db(context)
        .from("advisory_conversations")
        .select("id, title, messages, updated_at")
        .eq("owner_id", context.userId)
        .order("updated_at", { ascending: false })
        .limit(MAX_SAVED_CONVERSATIONS);
      if (error) {
        if (missingTable(error)) return { available: false, conversations: [] };
        throw new Error(error.message);
      }
      const conversations: SyncedConversation[] = [];
      for (const row of (data ?? []) as {
        id: string;
        title: string;
        messages: unknown;
        updated_at: number;
      }[]) {
        const parsed = ConversationSchema.safeParse({
          id: row.id,
          title: row.title ?? "",
          updatedAt: Number(row.updated_at),
          messages: row.messages,
        });
        if (parsed.success) conversations.push(parsed.data);
      }
      return { available: true, conversations };
    },
  );

export const saveConversationsSync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        upsert: z.array(ConversationSchema).max(MAX_SAVED_CONVERSATIONS),
        remove: z.array(z.string().min(1).max(64)).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    if (data.upsert.length > 0) {
      const rows = data.upsert.map((c) => ({
        owner_id: context.userId,
        id: c.id,
        title: c.title,
        messages: c.messages,
        updated_at: c.updatedAt,
      }));
      const { error } = await db(context)
        .from("advisory_conversations")
        .upsert(rows, { onConflict: "owner_id,id" });
      if (error) {
        if (missingTable(error)) return { stored: false };
        throw new Error(error.message);
      }
    }
    if (data.remove.length > 0) {
      const { error } = await db(context)
        .from("advisory_conversations")
        .delete()
        .eq("owner_id", context.userId)
        .in("id", data.remove);
      if (error) {
        if (missingTable(error)) return { stored: false };
        throw new Error(error.message);
      }
    }
    return { stored: true };
  });
