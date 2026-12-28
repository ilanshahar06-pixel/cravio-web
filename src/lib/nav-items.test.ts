import { describe, expect, it } from "vitest";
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

describe("where the bar is hidden", () => {
  it("hides on support, legal, staff and password reset pages, and full-screen routes", () => {
    for (const p of ["/support", "/privacy", "/terms", "/staff", "/reset-password", "/auth", "/build/abc", "/p/game", "/s/x"]) expect(navHidden(p)).toBe(true);
  });
  it("shows on the main screens and the owner's admin page", () => {
    for (const p of ["/", "/projects", "/advisory", "/arcade", "/arcade/flagship", "/admin", "/marketplace", "/supporters"]) expect(navHidden(p)).toBe(false);
  });
});
