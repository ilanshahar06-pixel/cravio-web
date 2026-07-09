import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { generateText, type ModelMessage } from "ai";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

function publicClient() {
  return createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

// ---------- List / Get / Create / Update / Delete ----------

export const listMyProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("projects")
      .select("id, name, updated_at, is_published, publish_slug, share_id, share_permission")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const getMyProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("projects").select("*").eq("id", data.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("לא נמצא");
    return row;
  });

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ name: z.string().min(1).max(120).optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, name: data.name ?? "יצירה חדשה" })
      .select("id").single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      name: z.string().min(1).max(120).optional(),
      share_permission: z.enum(["view", "edit", "none"]).optional(),
      is_published: z.boolean().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const patch: {
      name?: string;
      share_permission?: "view" | "edit" | "none";
      is_published?: boolean;
      publish_slug?: string;
    } = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.share_permission !== undefined) patch.share_permission = data.share_permission;
    if (data.is_published !== undefined) {
      patch.is_published = data.is_published;
      if (data.is_published) {
        patch.publish_slug = Math.random().toString(36).slice(2, 10);
      }
    }
    const { error } = await context.supabase.from("projects").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("projects").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- Public read (share / publish) ----------

export const getBySharedId = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ share_id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: row, error } = await supabase
      .from("projects")
      .select("id, name, code, share_permission")
      .eq("share_id", data.share_id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row || row.share_permission === "none") throw new Error("הפרויקט אינו זמין");
    return row;
  });

export const getByPublishSlug = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: row, error } = await supabase
      .from("projects")
      .select("id, name, code")
      .eq("publish_slug", data.slug).eq("is_published", true).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("הפרויקט לא פורסם");
    return row;
  });

// ---------- Remix a shared project into the current user's account ----------

export const remixProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ share_id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    const src = await getBySharedId({ data: { share_id: data.share_id } });
    if (src.share_permission !== "edit") throw new Error("ההרשאה לשיתוף לא מאפשרת עריכה");
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({
        owner_id: context.userId,
        name: `${src.name} (רמיקס)`,
        code: src.code,
      })
      .select("id").single();
    if (error) throw new Error(error.message);
    return row;
  });

// ---------- AI: generate code ----------

const AttachmentSchema = z.object({
  name: z.string(),
  mime: z.string(),
  dataUrl: z.string(), // data:...;base64,....
});

const SYSTEM_BUILDER = `You are Cravio, an AI that builds complete, standalone HTML pages.

Rules:
- Output ONLY a single, complete HTML document from <!DOCTYPE html> to </html>.
- Everything inline: <style> and <script> inside the HTML. No external files, no CDN links except if strictly needed (prefer none).
- Modern, colorful, playful design (rounded, gradients, subtle animations). RTL-friendly when user writes in Hebrew.
- If the user asked for a game, make it playable with keyboard/mouse/touch.
- If updating existing code, preserve the user's intent and only change what's requested.
- Never include markdown fences, never any explanation before/after the HTML.`;

function extractHtml(text: string): string {
  const fenced = text.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/<!DOCTYPE html>|<html[\s>]/i);
  const end = body.lastIndexOf("</html>");
  if (start >= 0 && end >= 0) return body.slice(start, end + 7).trim();
  return body.trim();
}

export const generateCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      prompt: z.string().min(1).max(6000),
      attachments: z.array(AttachmentSchema).max(6).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("שירות ה-AI לא מוגדר");

    const { data: project, error: pErr } = await context.supabase
      .from("projects").select("code, prompts_history").eq("id", data.projectId).maybeSingle();
    if (pErr || !project) throw new Error(pErr?.message ?? "פרויקט לא נמצא");

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");

    const userContent: Array<
      | { type: "text"; text: string }
      | { type: "image"; image: string }
    > = [];
    const contextText = project.code
      ? `הקוד הנוכחי (עדכן/שפר לפי הבקשה, שמור על מה שקיים):\n\n${project.code}\n\n---\n\nבקשה: ${data.prompt}`
      : `בקשה: ${data.prompt}`;
    userContent.push({ type: "text", text: contextText });

    for (const att of data.attachments ?? []) {
      if (att.mime.startsWith("image/")) {
        userContent.push({ type: "image", image: att.dataUrl });
      } else {
        // Attach non-image as inline text hint (base64 decoded if text)
        try {
          const b64 = att.dataUrl.split(",")[1] ?? "";
          const text = atob(b64).slice(0, 20000);
          userContent.push({ type: "text", text: `קובץ מצורף (${att.name}):\n${text}` });
        } catch {
          userContent.push({ type: "text", text: `קובץ מצורף: ${att.name} (${att.mime})` });
        }
      }
    }

    const messages: ModelMessage[] = [
      { role: "system", content: SYSTEM_BUILDER },
      { role: "user", content: userContent },
    ];

    let result;
    try {
      result = await generateText({ model, messages });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429")) throw new Error("יותר מדי בקשות. נסה שוב בעוד רגע.");
      if (msg.includes("402")) throw new Error("נגמרו הקרדיטים. יש לשדרג את החשבון.");
      throw new Error(msg);
    }

    const html = extractHtml(result.text);
    const history = Array.isArray(project.prompts_history) ? project.prompts_history : [];
    const nextHistory = [...history, { prompt: data.prompt, at: new Date().toISOString() }] as unknown as import("@/integrations/supabase/types").Json;
    const { error: uErr } = await context.supabase
      .from("projects").update({ code: html, prompts_history: nextHistory }).eq("id", data.projectId);

    if (uErr) throw new Error(uErr.message);

    return { code: html };
  });

// ---------- AI: advisory chat (does NOT modify code) ----------

const AdvisoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

export const advisoryChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      projectId: z.string().uuid(),
      messages: z.array(AdvisoryMessageSchema).min(1).max(40),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("שירות ה-AI לא מוגדר");

    const { data: project } = await context.supabase
      .from("projects").select("code, name").eq("id", data.projectId).maybeSingle();

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");

    const system = `אתה יועץ עיצוב וקוד ידידותי לפרויקט "${project?.name ?? "יצירה"}".
המשתמש בונה אפליקציה/משחק/עיצוב ורוצה להתייעץ.
אתה יכול לראות את הקוד הנוכחי, אבל אתה **לא משנה אותו** — רק נותן עצות, השוואות והצעות.
ענה בעברית, בקצרה, עם דוגמאות קונקרטיות.

הקוד הנוכחי:
\`\`\`html
${(project?.code ?? "").slice(0, 8000)}
\`\`\``;

    const messages: ModelMessage[] = [
      { role: "system", content: system },
      ...data.messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    try {
      const result = await generateText({ model, messages });
      const nextChat = [
        ...data.messages,
        { role: "assistant" as const, content: result.text },
      ] as unknown as import("@/integrations/supabase/types").Json;
      await context.supabase.from("projects").update({ advisory_chat: nextChat }).eq("id", data.projectId);

      return { reply: result.text };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429")) throw new Error("יותר מדי בקשות. נסה שוב בעוד רגע.");
      if (msg.includes("402")) throw new Error("נגמרו הקרדיטים. יש לשדרג את החשבון.");
      throw new Error(msg);
    }
  });
