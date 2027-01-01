export type GenerationTier = "fast" | "smart" | "pro";

/** Only a server-verified active paid subscription unlocks premium generation. */
export function resolveGenerationTier(
  requested: GenerationTier | undefined,
  isUserPro: boolean,
): GenerationTier {
  return isUserPro ? (requested ?? "fast") : "fast";
}