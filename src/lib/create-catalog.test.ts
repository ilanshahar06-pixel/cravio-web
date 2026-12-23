import { describe, expect, test } from "bun:test";
import { CREATE_CATEGORIES, CREATE_COPY, CREATE_ITEMS, canBuildFromPrompt, filterCreateItems, nameFromPrompt } from "./create-catalog";
import { PRESETS } from "./studios";

describe("create window catalog", () => {
  test("every preset is offered, and each category has templates", () => {
    for (const p of PRESETS) expect(CREATE_ITEMS.some((i) => i.id === p.id)).toBe(true);
    for (const c of ["games", "apps", "dashboards", "studio"] as const) expect(filterCreateItems(CREATE_ITEMS, c, "").length).toBeGreaterThan(0);
    expect(new Set(CREATE_ITEMS.map((i) => i.id)).size).toBe(CREATE_ITEMS.length);
  });
  test("games are games, studio holds music/video/slides/podcast/3D", () => {
    expect(filterCreateItems(CREATE_ITEMS, "games", "").map((i) => i.id).sort()).toEqual(["game-arcade", "game-mobile"]);
    expect(filterCreateItems(CREATE_ITEMS, "studio", "").every((i) => i.studio !== "apps")).toBe(true);
  });
  test("live search in any language, within the category", () => {
    expect(filterCreateItems(CREATE_ITEMS, "all", "דשבורד").length).toBeGreaterThan(0);
    expect(filterCreateItems(CREATE_ITEMS, "all", "kanban").map((i) => i.id)).toEqual(["dash-tasks"]);
    expect(filterCreateItems(CREATE_ITEMS, "games", "kanban")).toEqual([]);
    expect(filterCreateItems(CREATE_ITEMS, "all", "zzqx")).toEqual([]);
  });
  test("fast prompt helpers", () => {
    expect(canBuildFromPrompt("  ab ")).toBe(false);
    expect(canBuildFromPrompt("משחק")).toBe(true);
    expect(nameFromPrompt("Snake game\nwith neon")).toBe("Snake game");
    expect(nameFromPrompt("x".repeat(80)).length).toBe(58);
  });
  test("copy in 5 languages, every category named", () => {
    const keys = Object.keys(CREATE_COPY.en).sort();
    for (const c of Object.values(CREATE_COPY)) {
      expect(Object.keys(c).sort()).toEqual(keys);
      for (const cat of CREATE_CATEGORIES) expect(c.categories[cat]).toBeTruthy();
    }
  });
});
