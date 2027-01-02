// Turns Cravio's key pools into model calls with silent failover: a key that is rate-limited,
// out of quota, overloaded or slow to answer hands over to the next key, model or provider
// right away (no waiting), and the person never sees a technical error while any option is left.
import { generateText, streamText, type ModelMessage } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createLovableAiGatewayProvider } from "../ai-gateway.server";
import {
  coolDown,
  SLOW_COOL_MS,
  failureKind,
  planAttempts,
  readPools,
  rotate,
  SEES_IMAGES,
  type AttemptPlan,
  type Pools,
  type Purpose,
} from "./key-pools";
import { cleanSpec, hasImages, imagesOnly, withVisualSpec } from "./vision";
import { LINKED_PDF_FIRST_WORDS_MS, hasLinkedPdf, withInlinePdfs } from "./linked-pdf";

type Model = Parameters<typeof streamText>[0]["model"];
type ProviderOptions = Parameters<typeof streamText>[0]["providerOptions"];

export type AiAttempt = {
  model: Model;
  providerOptions?: ProviderOptions;
  /** Messages for this model (a text-only model gets the images as a written spec). */
  prepare?: () => Promise<ModelMessage[]>;
  /** How long to wait for the first words before moving on. */
  firstWordsMs?: number;
  maxOutputTokens?: number;
  /** Called when this try fails, so a rate-limited key can rest. */
  onFail?: (err: unknown) => void;
  label?: string;
};

export function cravioPools(): Pools {
  return readPools(process.env);
}

/** Whether Cravio has any way to reach a model at all. */
export function hasAnyAi(pools: Pools = cravioPools()): boolean {
  return !!(pools.gateway || pools.gemini.length || pools.groq.length || pools.openai.length);
}

const OUTPUT_CAP: Record<AttemptPlan["provider"], number> = {
  gemini: 32000,
  groq: 32000,
  openai: 16000,
  gateway: 32000,
};

async function modelFor(plan: AttemptPlan, pools: Pools): Promise<Model> {
  if (plan.provider === "gemini") {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    return createGoogleGenerativeAI({ apiKey: plan.key! })(plan.model) as unknown as Model;
  }
  if (plan.provider === "groq") {
    return createOpenAICompatible({
      name: "groq",
      baseURL: "https://api.groq.com/openai/v1",
      apiKey: plan.key!,
    })(plan.model) as unknown as Model;
  }
  if (plan.provider === "openai") {
    return createOpenAICompatible({
      name: "openai",
      baseURL: "https://api.openai.com/v1",
      apiKey: plan.key!,
    })(plan.model) as unknown as Model;
  }
  return createLovableAiGatewayProvider(pools.gateway!)(plan.model) as unknown as Model;
}

/** Short, and without links: a file's link opens it for anyone while it works. */
const shortError = (err: unknown) => String((err as Error)?.message ?? err).replace(/https?:\/\/\S+/g, "[link]").slice(0, 160);

/**
 * Every model to try for one request, in order. Requests with images go to models that see
 * first; a text-only model further down gets a written visual spec made by a model that sees.
 */
export async function aiAttempts(
  messages: ModelMessage[],
  opts: {
    purpose: Purpose;
    tier?: "fast" | "smart" | "pro";
    gatewayModel: string;
    /** Gemini 3 thinking depth. */
    thinking?: "minimal" | "low" | "medium";
    firstWordsMs?: number;
    /** Fastest models first (Live Voice, quick questions). */
    fastest?: boolean;
    pools?: Pools;
  },
): Promise<AiAttempt[]> {
  const pools = opts.pools ?? cravioPools();
  const vision = hasImages(messages);
  const linkedPdf = hasLinkedPdf(messages);
  const plans = planAttempts(pools, {
    purpose: opts.purpose,
    gatewayModel: opts.gatewayModel,
    vision,
    linkedPdf,
    ...(opts.fastest ? { fastest: true } : {}),
    ...(opts.tier ? { tier: opts.tier } : {}),
  });
  let spec: Promise<string | null> | null = null;
  const attempts: AiAttempt[] = [];
  // Gemini opens a link to a large PDF by itself. The others get its bytes when it isn't too
  // large, and so does one last Gemini try, in case the links themselves were the problem.
  const lastGemini = linkedPdf ? plans.find((p) => p.provider === "gemini") : undefined;
  let inlined: Promise<ModelMessage[]> | null = null;
  const inline = () => (inlined ??= withInlinePdfs(messages));
  const waitMs = linkedPdf && opts.firstWordsMs ? Math.max(opts.firstWordsMs, LINKED_PDF_FIRST_WORDS_MS) : opts.firstWordsMs;
  const tries = [...plans.map((plan) => ({ plan, last: false })), ...(lastGemini ? [{ plan: lastGemini, last: true }] : [])];
  for (const { plan, last } of tries) {
    attempts.push({
      model: await modelFor(plan, pools),
      label: `${plan.provider}:${plan.model}`,
      maxOutputTokens: OUTPUT_CAP[plan.provider],
      ...(waitMs ? { firstWordsMs: waitMs } : {}),
      ...(linkedPdf && (last || plan.provider !== "gemini") ? { prepare: inline } : {}),
      providerOptions:
        plan.provider === "gemini" && /^gemini-3\.[678]-flash$/.test(plan.model)
          ? { google: { thinkingConfig: { thinkingLevel: opts.thinking ?? "minimal" } } }
          : {},
      ...(vision && !SEES_IMAGES[plan.provider]
        ? {
            prepare: async () => {
              spec ??= visualSpec(messages, pools);
              return withVisualSpec(messages, await spec);
            },
          }
        : {}),
      onFail: (err) => {
        const kind = failureKind(err);
        if (plan.key && (kind === "limit" || kind === "key")) coolDown(plan.key);
        // Slow or timed out: a short rest, so the next request starts with a key that answers.
        else if (plan.key && kind === "busy") coolDown(plan.key, Date.now(), SLOW_COOL_MS);
        console.warn(`[ai] ${plan.provider}:${plan.model} → next (${kind})`, shortError(err));
      },
    });
  }
  return attempts;
}

/** A JSON description of the attached images, from the first model that can see and answers. */
export async function visualSpec(
  messages: ModelMessage[],
  pools: Pools = cravioPools(),
): Promise<string | null> {
  const ask = imagesOnly(messages);
  if (!ask.length) return null;
  const tries: AttemptPlan[] = [
    ...rotate("gemini", pools.gemini).flatMap((key) => [
      { provider: "gemini" as const, model: "gemini-3.6-flash", key },
      { provider: "gemini" as const, model: "gemini-flash-lite-latest", key },
    ]),
    ...rotate("openai", pools.openai).map((key) => ({
      provider: "openai" as const,
      model: "gpt-4o-mini",
      key,
    })),
    ...(pools.gateway
      ? [{ provider: "gateway" as const, model: "google/gemini-3-flash-preview", key: null }]
      : []),
  ].slice(0, 6);
  for (const plan of tries) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25_000);
    try {
      const { text } = await generateText({
        model: (await modelFor(plan, pools)) as Parameters<typeof generateText>[0]["model"],
        messages: ask,
        abortSignal: ctrl.signal,
        maxOutputTokens: 4000,
      });
      const spec = cleanSpec(text);
      if (spec) return spec;
    } catch (err) {
      if (plan.key && failureKind(err) === "limit") coolDown(plan.key);
      console.warn(`[ai] vision spec ${plan.provider} failed`, shortError(err));
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/**
 * One whole answer as text, from the first attempt that works. A try fails on an error or when
 * no words come within its time; the next one starts at once. With `needsHtml`, an answer cut
 * off before </html> counts as a failure, but the longest one is kept as a last resort.
 */
export async function textFromAttempts(
  attempts: AiAttempt[],
  system: string,
  messages: ModelMessage[],
  opts: { needsHtml?: boolean } = {},
): Promise<string> {
  let lastError: unknown = null;
  let partial = "";
  for (const attempt of attempts) {
    const ctrl = new AbortController();
    try {
      const msgs = attempt.prepare ? await attempt.prepare() : messages;
      const result = streamText({
        model: attempt.model,
        system,
        messages: msgs,
        abortSignal: ctrl.signal,
        ...(attempt.maxOutputTokens ? { maxOutputTokens: attempt.maxOutputTokens } : {}),
        ...(attempt.providerOptions ? { providerOptions: attempt.providerOptions } : {}),
      });
      const parts = result.fullStream[Symbol.asyncIterator]();
      let text = "";
      let started = false;
      for (;;) {
        const next =
          started || !attempt.firstWordsMs
            ? await parts.next()
            : await firstWithin(parts.next(), attempt.firstWordsMs, ctrl);
        if (next.done) break;
        const v = next.value;
        if (v.type === "error") throw v.error;
        if (v.type === "text-delta" && v.text) {
          started = true;
          text += v.text;
        }
      }
      if (!text.trim()) throw new Error("empty answer");
      if (opts.needsHtml && !text.includes("</html>")) {
        if (text.length > partial.length) partial = text;
        throw new Error("incomplete answer");
      }
      return text;
    } catch (err) {
      ctrl.abort();
      lastError = err;
      attempt.onFail?.(err);
    }
  }
  if (partial) return partial;
  throw lastError ?? new Error("no model available");
}

/** The first stream part, or a "no first words" failure after `ms` (the try is aborted). */
export function firstWithin<T>(next: Promise<T>, ms: number, ctrl: AbortController): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      ctrl.abort();
      reject(new Error("no first words in time"));
    }, ms);
  });
  return Promise.race([next, late]).finally(() => clearTimeout(timer));
}
