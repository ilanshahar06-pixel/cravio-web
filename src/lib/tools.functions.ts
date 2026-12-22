import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { slugify } from "./publish-rules";
import { injectScript } from "./tools/inject";
import { SFX_IDS, sfxRuntime } from "./tools/sfx";
import { AI_SFX_COST, AI_SFX_DURATIONS, MAX_AI_SFX_IN_GAME, MAX_AI_SFX_PROMPT, isOwnSfx } from "./tools/ai-sfx";
import { extractUiStrings, guessLang, sanitizeDict, worldRuntime } from "./tools/world";
import { roomHelperScript } from "./tools/room";
import { appendVersion, readVersions } from "./versions";
import {
  drawPrize,
  secureRandom,
  MYSTERY_NEW_ACCOUNT_DAYS,
  drawGuaranteedPrize,
  type MysteryPrize,
} from "./tools/mystery";

const ToolSchema = z.discriminatedUnion("tool", [
  z.object({
    tool: z.literal("sfx"),
    sfx: z.array(z.enum(SFX_IDS)).max(SFX_IDS.length),
    ai: z
      .array(z.object({ id: z.string().max(20), prompt: z.string().max(MAX_AI_SFX_PROMPT), url: z.string().url().max(2000) }))
      .max(MAX_AI_SFX_IN_GAME)
      .optional(),
  }),
  z.object({ tool: z.literal("world") }),
  z.object({ tool: z.literal("room") }),
]);

const WORLD_COST = 2;

/** Adds a Cravio tool (sound effects, World Mode, 2-player room) to a creation; the old code is kept as a version. */
export const applyTool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), spec: ToolSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects")
      .select("code, versions")
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!project?.code) throw new Error("אין עדיין קוד ליצירה");
    let code = project.code;
    let label = "";
    if (data.spec.tool === "sfx") {
      // AI sounds: only the person's own stored files, never an outside address.
      const base = process.env.SUPABASE_URL ?? "";
      const ai = (data.spec.ai ?? []).filter((x) => !!base && isOwnSfx(x, base, context.userId));
      if (!data.spec.sfx.length && !ai.length) throw new Error("בחרו לפחות אפקט אחד");
      code = injectScript(code, "cravio-sfx", sfxRuntime(data.spec.sfx, ai));
      label = "🔊 SFX";
    } else if (data.spec.tool === "room") {
      code = injectScript(code, "cravio-room", roomHelperScript());
      label = "👥 2P";
    } else {
      const strings = extractUiStrings(code);
      if (!strings.length) throw new Error("לא נמצא טקסט לתרגום ביצירה");
      const { chargeCredits, refundCredits } = await import("./credits.server");
      const receipt = await chargeCredits(context.userId, WORLD_COST);
      try {
        const { quickText, parseJsonObject } = await import("./ai-text.server");
        const answer = await quickText(
          "You translate short app UI strings. Answer with JSON only.",
          `Translate each UI string of a web app into Hebrew (he), English (en), Arabic (ar), Russian (ru) and Spanish (es). Keep emoji, numbers, symbols and placeholders like {n} as they are; keep it short like UI text.\nReturn exactly: {"<original string>": {"he": "...", "en": "...", "ar": "...", "ru": "...", "es": "..."}, ...}\nStrings:\n${JSON.stringify(strings)}`,
        );
        const dict = sanitizeDict(parseJsonObject(answer), strings);
        if (Object.keys(dict).length < Math.min(3, strings.length))
          throw new Error("התרגום לא הצליח, נסו שוב");
        code = injectScript(code, "cravio-world", worldRuntime(dict, guessLang(strings)));
        label = "🌐 World";
      } catch (e) {
        await refundCredits(context.userId, receipt);
        throw e;
      }
    }
    const versions = appendVersion(readVersions(project.versions), project.code, `✨ ${label}`);
    const { error } = await context.supabase
      .from("projects")
      .update({
        code,
        versions: versions as unknown as NonNullable<import("@/integrations/supabase/types").Json>,
      })
      .eq("id", data.id)
      .eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Makes a sound effect from a description (1 credit), or gives the one already made for free. */
export const generateAiSfx = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        prompt: z.string().min(2).max(MAX_AI_SFX_PROMPT),
        seconds: z.number().refine((n) => (AI_SFX_DURATIONS as readonly number[]).includes(n)),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { makeAiSfx } = await import("./tools/ai-sfx.server");
    const { chargeCredits, refundCredits } = await import("./credits.server");
    return makeAiSfx({
      userId: context.userId,
      prompt: data.prompt,
      seconds: data.seconds,
      pay: async () => {
        const receipt = await chargeCredits(context.userId, AI_SFX_COST);
        return () => refundCredits(context.userId, receipt);
      },
    });
  });

/** The sounds this person made with AI, newest first. */
export const listMyAiSfx = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { listAiSfx } = await import("./tools/ai-sfx.server");
    return listAiSfx(context.userId);
  });

/** Whether this account can still open the Welcome Mystery Box. */
export const mysteryStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const user = data.user;
    if (!user) return { eligible: false };
    const claimed = !!(user.app_metadata as Record<string, unknown> | undefined)?.cravio_mystery;
    const age = Date.now() - new Date(user.created_at).getTime();
    return { eligible: !claimed && age < MYSTERY_NEW_ACCOUNT_DAYS * 86_400_000 };
  });

/** Opens the box once per account: draws a prize on the server and gives it. */
export const openMysteryBox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ prize: MysteryPrize; applied: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const user = data.user;
    if (!user) throw new Error("לא נמצא חשבון");
    const meta = (user.app_metadata ?? {}) as Record<string, unknown>;
    if (meta.cravio_mystery) throw new Error("התיבה כבר נפתחה בחשבון הזה");
    if (Date.now() - new Date(user.created_at).getTime() > MYSTERY_NEW_ACCOUNT_DAYS * 86_400_000)
      throw new Error("התיבה זמינה רק לחשבונות חדשים");
    const prize = meta.cravio_referral_box ? drawGuaranteedPrize(secureRandom()) : drawPrize(secureRandom());
    // Marked first (app_metadata can't be changed by the person), so the box can't be reopened.
    const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, {
      app_metadata: { ...meta, cravio_mystery: { prize: prize.id, at: new Date().toISOString() } },
    });
    if (error) throw new Error(error.message);
    let applied = "saved";
    if (prize.credits) {
      const { grantCredits } = await import("./credits.server");
      applied = await grantCredits(context.userId, prize.credits);
    } else if (prize.proDays) {
      const { creditState } = await import("./credits.server");
      const state = await creditState(context.userId);
      if (!state.isPro) {
        const until = new Date(Date.now() + prize.proDays * 86_400_000).toISOString();
        const { error: e2 } = await supabaseAdmin
          .from("user_credits")
          .update({ plan: "creator", pro_until: until })
          .eq("user_id", context.userId);
        if (e2) throw new Error(e2.message);
        applied = "pro";
      } else applied = "already-pro";
    } else if (prize.discount) {
      // Payments aren't connected yet: the coupon waits on the account for the first checkout.
      await supabaseAdmin.auth.admin.updateUserById(context.userId, {
        app_metadata: {
          ...meta,
          cravio_mystery: { prize: prize.id, at: new Date().toISOString() },
          cravio_coupon: { percent: prize.discount },
        },
      });
    }
    return { prize, applied };
  });

/** Live check of a vanity address for a creation. */
export const checkSlug = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().max(80), projectId: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data }) => {
    const slug = slugify(data.slug);
    if (slug.length < 3) return { slug, available: false, reason: "short" as const };
    if (RESERVED.has(slug)) return { slug, available: false, reason: "reserved" as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: taken } = await supabaseAdmin
      .from("projects")
      .select("id")
      .eq("publish_slug", slug)
      .neq("id", data.projectId)
      .maybeSingle();
    return { slug, available: !taken, reason: taken ? ("taken" as const) : null };
  });

const RESERVED = new Set([
  "admin",
  "api",
  "app",
  "arcade",
  "auth",
  "build",
  "cravio",
  "help",
  "login",
  "new",
  "pro",
  "settings",
  "support",
  "www",
]);
