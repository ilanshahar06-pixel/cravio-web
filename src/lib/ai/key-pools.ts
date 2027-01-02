// Cravio's AI key pools: which providers and keys exist, the order to try them in, and how to
// spread traffic. Pure logic (no network) so it can be tested; providers.server.ts makes the calls.

export type ProviderId = "gemini" | "groq" | "openai" | "gateway";

/** Models per provider, best first. */
export const PROVIDER_MODELS: Record<Exclude<ProviderId, "gateway">, string[]> = {
  gemini: [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
  ],
  groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
  openai: ["gpt-4o", "gpt-4o-mini"],
};

/**
 * Fastest first words, for Live Voice and quick questions: the small "instant" / "lite" models
 * answer in a fraction of a second, the bigger ones follow as fallbacks.
 */
export const FASTEST_MODELS: Record<Exclude<ProviderId, "gateway">, string[]> = {
  gemini: ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"],
  groq: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"],
  openai: ["gpt-4o-mini", "gpt-4o"],
};

/** Which providers can look at images. Groq's Llama models read text only. */
export const SEES_IMAGES: Record<ProviderId, boolean> = {
  gemini: true,
  groq: false,
  openai: true,
  gateway: true,
};

export type Pools = Record<Exclude<ProviderId, "gateway">, string[]> & { gateway: string | null };

/** One key plus a comma/space/newline separated pool, trimmed, without repeats or blanks. */
export function parsePool(single: string | undefined, pool: string | undefined): string[] {
  const all = [single ?? "", ...(pool ?? "").split(/[\s,;]+/)].map((k) => k.trim()).filter(Boolean);
  return [...new Set(all)];
}

type Env = Record<string, string | undefined>;

/** The keys Cravio has, read from the server's secrets (never from the browser). */
export function readPools(env: Env): Pools {
  return {
    gemini: parsePool(env.GEMINI_API_KEY || env.gemini_api_kea, env.GEMINI_API_KEY_POOL),
    groq: parsePool(env.GROQ_API_KEY, env.GROQ_API_KEY_POOL),
    openai: parsePool(env.OPENAI_API_KEY, env.OPENAI_API_KEY_POOL),
    gateway: env.LOVABLE_API_KEY?.trim() || null,
  };
}

// ---- Round robin and cool-down (per server instance) ----

const turns = new Map<string, number>();
const cooling = new Map<string, number>();
/** A key that hit its rate limit or quota rests this long before it is tried first again. */
export const COOL_MS = 60_000;

/**
 * The pool's keys in the order to try them: each call starts one key further along, so traffic
 * spreads evenly. Keys resting after a rate limit go last (still tried if nothing else is left).
 * JavaScript runs this synchronously, so two requests never get the same turn.
 */
export function rotate(provider: string, keys: string[], now = Date.now()): string[] {
  if (keys.length <= 1) return [...keys];
  const turn = turns.get(provider) ?? 0;
  turns.set(provider, (turn + 1) % keys.length);
  const order = keys.map((_, i) => keys[(turn + i) % keys.length]!);
  const fresh = order.filter((k) => (cooling.get(k) ?? 0) <= now);
  const resting = order.filter((k) => (cooling.get(k) ?? 0) > now);
  return [...fresh, ...resting];
}

/** A key that was slow to start answering (or timed out) rests briefly, so the next call starts elsewhere. */
export const SLOW_COOL_MS = 15_000;

/** Lets a key rest after a rate limit or quota error. */
export function coolDown(key: string, now = Date.now(), ms = COOL_MS) {
  cooling.set(key, now + ms);
}

/** For tests: forget every turn and rest. */
export function resetPools() {
  turns.clear();
  cooling.clear();
}

// ---- Errors ----

export type FailureKind = "limit" | "busy" | "key" | "model" | "other";

/** What went wrong, to decide whether the key should rest. Every failure moves to the next try. */
export function failureKind(err: unknown): FailureKind {
  const status =
    (err as { statusCode?: number } | null)?.statusCode ??
    (err as { status?: number } | null)?.status;
  const s = String((err as Error)?.message ?? err).toLowerCase();
  if (status === 429 || /429|quota|exhausted|rate.?limit|too many requests/.test(s)) return "limit";
  if (status === 401 || status === 403 || /401|403|api key|unauthori[sz]ed|permission/.test(s))
    return "key";
  if (status === 404 || /404|not found|does not exist|unsupported model/.test(s)) return "model";
  if (
    (status !== undefined && status >= 500) ||
    /50[0234]|overload|unavailable|high demand|timeout|timed out|abort|econnreset|fetch failed|socket|first words/.test(
      s,
    )
  )
    return "busy";
  return "other";
}

// ---- The plan ----

export type Purpose = "build" | "chat";

export type AttemptPlan = {
  provider: ProviderId;
  model: string;
  /** null for the gateway, which uses Cravio's platform key. */
  key: string | null;
};

/** Order of providers: chat and voice want the fastest first words; builds want the strongest coder. */
export function providerOrder(
  purpose: Purpose,
  tier: "fast" | "smart" | "pro" = "fast",
): ProviderId[] {
  if (purpose === "chat") return ["groq", "gemini", "openai", "gateway"];
  if (tier === "pro") return ["gateway", "openai", "gemini", "groq"];
  return ["gemini", "openai", "groq", "gateway"];
}

/**
 * Every model and key to try, in order, at most `max`. Within a provider each model is tried
 * with every key (rotated), so a rate-limited key hands over to the next key on the same model.
 */
export function planAttempts(
  pools: Pools,
  opts: {
    purpose: Purpose;
    tier?: "fast" | "smart" | "pro";
    gatewayModel: string;
    /** The request has images: models that see go first, text-only ones last (fed a written spec). */
    vision?: boolean;
    /** The request links to a large PDF: models that open links first, text-only ones not at all. */
    linkedPdf?: boolean;
    /** Chat that must start talking at once (Live Voice, quick questions): fastest models first. */
    fastest?: boolean;
    max?: number;
    now?: number;
  },
): AttemptPlan[] {
  const plan: AttemptPlan[] = [];
  let order = providerOrder(opts.purpose, opts.tier);
  if (opts.vision)
    order = [...order.filter((p) => SEES_IMAGES[p]), ...order.filter((p) => !SEES_IMAGES[p])];
  if (opts.linkedPdf) order = (["gemini", "openai", "gateway"] as const).filter((p) => order.includes(p));
  for (const provider of order) {
    if (provider === "gateway") {
      if (pools.gateway) plan.push({ provider, model: opts.gatewayModel, key: null });
      continue;
    }
    const keys = rotate(provider, pools[provider], opts.now);
    if (!keys.length) continue;
    const models = opts.fastest && opts.purpose === "chat" ? FASTEST_MODELS[provider] : PROVIDER_MODELS[provider];
    for (const model of models)
      for (const key of keys) plan.push({ provider, model, key });
  }
  const max = opts.max ?? 14;
  if (plan.length <= max) return plan;
  // When the list is cut, every provider keeps at least its first try (the gateway included).
  const firsts = new Set(
    [...new Set(plan.map((p) => p.provider))].map((id) => plan.findIndex((p) => p.provider === id)),
  );
  const kept = new Set(firsts);
  for (let i = 0; i < plan.length && kept.size < max; i++) kept.add(i);
  return plan.filter((_, i) => kept.has(i));
}
