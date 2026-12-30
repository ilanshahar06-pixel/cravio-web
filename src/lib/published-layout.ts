// How a published creation (/p/<slug>) is laid out. Kept free of React so it can be tested.

/**
 * The creation alone, full screen, with no top bar or Exit button: only a game installed as its
 * own app, whose manifest starts at `?app=1` (see appStartUrl in native-export/android.ts).
 * Cravio itself running as an installed app (display-mode: standalone) is NOT a reason: a game
 * opened from the Arcade there must keep its bar and Exit, or there would be no way back.
 */
export function playsAsStandaloneGame(search: { app?: unknown }): boolean {
  return search.app === 1 || search.app === "1";
}

/** The top bar shows unless folded away or in immersive full screen; then a floating Exit shows. */
export function publishedChrome(o: { app?: unknown; immersive: boolean; collapsed: boolean }): {
  fullScreenOnly: boolean;
  hud: boolean;
  floatingExit: boolean;
} {
  if (playsAsStandaloneGame(o)) return { fullScreenOnly: true, hud: false, floatingExit: false };
  const hud = !o.immersive && !o.collapsed;
  return { fullScreenOnly: false, hud, floatingExit: !hud };
}
