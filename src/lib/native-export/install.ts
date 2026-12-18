export type InstallPlatform = "ios" | "android";

/** Which install guide a phone gets, or null on desktop or when already installed. */
export function installPlatform(
  ua: string,
  opts: { standalone?: boolean; maxTouchPoints?: number } = {},
): InstallPlatform | null {
  if (opts.standalone) return null;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipod|ipad/i.test(ua)) return "ios";
  // iPadOS reports itself as a Mac with touch.
  if (/macintosh/i.test(ua) && (opts.maxTouchPoints ?? 0) > 1) return "ios";
  return null;
}

export const installDismissKey = (slug: string) => `cravio:install-dismissed:${slug}`;
