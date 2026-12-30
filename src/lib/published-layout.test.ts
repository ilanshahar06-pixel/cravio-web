import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { appStartUrl } from "./native-export/android";
import { playsAsStandaloneGame, publishedChrome } from "./published-layout";

describe("published creation layout (/p/<slug>)", () => {
  it("without ?app=1 the top bar and Exit always show — whether or not Cravio runs as an installed app", () => {
    // display-mode: standalone is not an input at all: nothing about it can hide the bar.
    expect(publishedChrome({ immersive: false, collapsed: false })).toEqual({ fullScreenOnly: false, hud: true, floatingExit: false });
    expect(publishedChrome({ app: undefined, immersive: false, collapsed: false }).hud).toBe(true);
    expect(playsAsStandaloneGame({})).toBe(false);
    expect(playsAsStandaloneGame({ app: "0" })).toBe(false);
    expect(playsAsStandaloneGame({ app: true })).toBe(false);
  });

  it("folded away or immersive: the bar hides and the floating Exit shows", () => {
    expect(publishedChrome({ immersive: false, collapsed: true })).toEqual({ fullScreenOnly: false, hud: false, floatingExit: true });
    expect(publishedChrome({ immersive: true, collapsed: false })).toEqual({ fullScreenOnly: false, hud: false, floatingExit: true });
  });

  it("?app=1 (a game installed as its own app) plays alone, full screen", () => {
    expect(publishedChrome({ app: 1, immersive: false, collapsed: false })).toEqual({ fullScreenOnly: true, hud: false, floatingExit: false });
    expect(playsAsStandaloneGame({ app: "1" })).toBe(true);
    // The installed game's manifest starts exactly there.
    expect(new URL(appStartUrl("neon-run"), "https://x.test").searchParams.get("app")).toBe("1");
  });

  it("the page no longer hides the bar for display-mode: standalone", () => {
    const page = readFileSync(new URL("../routes/p.$publishSlug.tsx", import.meta.url), "utf8");
    expect(page).not.toMatch(/display-mode: standalone/);
    expect(page).not.toMatch(/useIsStandalone/);
    expect(page).toMatch(/publishedChrome\(\{ app, immersive: player\.immersive, collapsed: player\.collapsed \}\)/);
    expect(page).toMatch(/if \(chrome\.fullScreenOnly\) \{\n\s+return <div className="fixed inset-0/);
    expect(page).toMatch(/<ExitButton floating \/>/);
    expect(page).toMatch(/window\.history\.back\(\)/);
    expect(page).toMatch(/navigate\(\{ to: "\/arcade" \}\)/);
  });
});
