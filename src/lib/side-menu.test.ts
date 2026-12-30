import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SIDE_MENU_COPY, SIDE_TABS, sideMenuLayout } from "./side-menu";

describe("side menu", () => {
  it("never lists Home next to New creation (both open /)", () => {
    expect(SIDE_TABS).not.toContain("home" as never);
    const src = readFileSync(new URL("../components/SideMenu.tsx", import.meta.url), "utf8");
    expect(src).not.toMatch(/label: "home"/);
    expect((src.match(/to="\/"/g) ?? []).length).toBe(2); // the logo and the New creation button
  });

  it("where the bottom bar shows, its tabs appear only from md up; elsewhere always", () => {
    for (const p of ["/", "/projects", "/arcade", "/advisory"]) expect(sideMenuLayout(p, true).tabsShow).toBe("desktop");
    for (const p of ["/build/x", "/marketplace", "/stats", "/support", "/arcade/flagship"]) expect(sideMenuLayout(p, true).tabsShow).toBe("always");
  });

  it("keeps what the bar doesn't have; guests get no stats or settings", () => {
    expect(sideMenuLayout("/", true).extras).toEqual(["marketplace", "stats", "settings", "support"]);
    expect(sideMenuLayout("/", false).extras).toEqual(["marketplace", "support"]);
  });

  it("copy in the five core languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const)
      for (const v of Object.values(SIDE_MENU_COPY[l])) expect(v.trim().length, l).toBeGreaterThan(1);
    expect(SIDE_MENU_COPY.he.marketplace).toBe("מרקטפלייס");
  });
});
