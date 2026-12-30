import { describe, expect, test } from "bun:test";
import { CREATE_CATEGORIES, CREATE_COPY, CREATE_ITEMS, DEFAULT_CREATE_CATEGORY, SLIDE_COUNTS, SLIDE_TYPES, canBuildFromPrompt, filterCreateItems, nameFromPrompt, slidesChoice } from "./create-catalog";
import { PRESETS } from "./studios";

describe("create window catalog", () => {
  test("every preset is offered, and each category has templates", () => {
    for (const p of PRESETS.filter((x) => x.studio !== "slides")) expect(CREATE_ITEMS.some((i) => i.id === p.id)).toBe(true);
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

  test("opens on Games", () => {
    expect(DEFAULT_CREATE_CATEGORY).toBe("games");
  });
  test("presentations are one template with a type and slide-count chooser", () => {
    const slides = CREATE_ITEMS.filter((i) => i.studio === "slides");
    expect(slides.map((i) => i.id)).toEqual(["slides"]);
    expect(slides[0]!.chooser).toBe("slides");
    for (const type of SLIDE_TYPES) for (const n of SLIDE_COUNTS) {
      const ch = slidesChoice(type, n);
      expect(ch.presetId).toBe(type);
      expect(ch.brief).toContain(`${n} slides`);
      expect(ch.name.he).toContain(`${n} שקופיות`);
    }
    expect(slidesChoice("slides-mobile", 5).canvas).toEqual({ w: 1080, h: 1920 });
  });
});
