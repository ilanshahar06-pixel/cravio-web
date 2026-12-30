import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { NAV_ITEMS, activeNavIndex, navHidden, navItemsFor } from "./nav-items";

describe("bottom bar tabs", () => {
  it("everyone but the owner gets the same four tabs", () => {
    expect(navItemsFor(false).map((i) => i.id)).toEqual(["home", "projects", "advisory", "arcade"]);
    expect(navItemsFor(false)).toBe(NAV_ITEMS);
  });

  it("the owner gets Admin as a fifth tab", () => {
    expect(navItemsFor(true).map((i) => i.id)).toEqual(["home", "projects", "advisory", "arcade", "admin"]);
    expect(navItemsFor(true)[4]!.to).toBe("/admin");
  });

  it("matches the active tab with 4 or 5 items", () => {
    const four = navItemsFor(false);
    const five = navItemsFor(true);
    expect(activeNavIndex("/", five)).toBe(0);
    expect(activeNavIndex("/arcade/flagship", five)).toBe(3);
    expect(activeNavIndex("/admin", five)).toBe(4);
    expect(activeNavIndex("/admin", four)).toBe(-1);
    expect(activeNavIndex("/administrator", five)).toBe(-1);
    expect(activeNavIndex("/projects", four)).toBe(1);
  });
});

describe("where the bar shows", () => {
  const four = navItemsFor(false);
  const five = navItemsFor(true);
  const tabs = ["/", "/projects", "/advisory", "/arcade"];
  const hidden = [
    "/marketplace", "/creator/123", "/c/abc", "/collab/tok", "/join", "/checkout/success", "/checkout/cancel",
    "/support", "/privacy", "/terms", "/staff", "/reset-password", "/auth", "/build/abc", "/p/game", "/s/x",
    "/arcade/flagship", "/supporters", "/administrator", "/nope",
  ];

  it("shows only on the tab screens, with that tab marked", () => {
    for (const p of tabs) {
      expect(navHidden(p), p).toBe(false);
      expect(navHidden(p, five), p).toBe(false);
    }
    expect(navHidden("/projects/")).toBe(false);
    // The creation stats belong to Creations: the bar shows with that tab marked.
    expect(navHidden("/stats")).toBe(false);
    expect(activeNavIndex("/stats")).toBe(1);
    expect(activeNavIndex("/stats", five)).toBe(1);
    expect(navHidden("/arcade")).toBe(false);
  });

  it("/admin only for the owner (never an empty bar for anyone else)", () => {
    expect(navHidden("/admin", five)).toBe(false);
    expect(navHidden("/admin", four)).toBe(true);
    expect(navHidden("/admin")).toBe(true);
  });

  it("hidden everywhere else, the flagship game's full screen included", () => {
    for (const p of hidden) {
      expect(navHidden(p), p).toBe(true);
      expect(navHidden(p, five), p).toBe(true);
    }
  });

  it("never visible without an active tab", () => {
    for (const items of [four, five]) {
      for (const p of [...tabs, "/admin", ...hidden, "/projects/x", "/advisory/y", "/admin/z", "/arcade/flagship/x"]) {
        if (!navHidden(p, items)) expect(activeNavIndex(p, items), p).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("BottomNav decides after every hook, with the owner's tabs", () => {
    const src = readFileSync(new URL("../components/BottomNav.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/navHidden\(pathname, items\)/);
    const lastHook = Math.max(...["useLayoutEffect(", "useEffect(", "useState", "useRef", "useMemo", "useCallback"].map((h) => src.lastIndexOf(h)));
    expect(src.indexOf("if (isHidden) return null;")).toBeGreaterThan(lastHook);
  });
});
