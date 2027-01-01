// One place that decides who sees Pro marks, which features are free or Pro, and when a public
// page carries Cravio branding. Pure, so the rules are tested and every screen agrees.

/** Pro marks (badges, crowns, "PRO", "Upgrade") only make sense to people who aren't Pro. */
export const showProMark = (isPro: boolean | null | undefined): boolean => isPro !== true;

export type FeatureId =
  | "devicePreview"
  | "tour"
  | "arcadeTags"
  | "htmlImport"
  | "brandKit"
  | "teaserVideo"
  | "zipImport";

export const FEATURE_TIER: Record<FeatureId, "free" | "pro"> = {
  devicePreview: "free",
  tour: "free",
  arcadeTags: "free",
  htmlImport: "free",
  brandKit: "pro",
  teaserVideo: "pro",
  zipImport: "pro",
};

/** Whether someone can use a feature now. */
export const canUseFeature = (f: FeatureId, isPro: boolean | null | undefined): boolean =>
  FEATURE_TIER[f] === "free" || isPro === true;

/** Whether the feature's entry shows a Pro mark: only for Pro features, only to non-Pro people. */
export const featureProMark = (f: FeatureId, isPro: boolean | null | undefined): boolean =>
  FEATURE_TIER[f] === "pro" && showProMark(isPro);

/** White-label is a public creation preference; it never reveals the owner's billing row. */
export const showCravioBranding = (whiteLabel: boolean | null | undefined): boolean => whiteLabel !== true;
