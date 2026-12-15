import { describe, expect, test } from "bun:test";
import {
  PRESETS,
  canvasPrompt,
  cleanCanvas,
  detectStudio,
  loadLocalStudio,
  presetSize,
  readSlidesState,
  readVideoState,
  recentPresets,
  rememberPreset,
  saveLocalStudio,
  saveSeed,
  searchPresets,
  takeSeed,
  timecode,
} from "./studios";
import { ENGINE_IDS } from "./engines";

function memoryStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("studios", () => {
  test("every preset has a unique id, a studio the builder can run and names in 5 languages", () => {
    const ids = new Set(PRESETS.map((p) => p.id));
    expect(ids.size).toBe(PRESETS.length);
    for (const p of PRESETS) {
      expect((ENGINE_IDS as readonly string[]).includes(p.studio)).toBe(true);
      for (const lang of ["he", "en", "ar", "ru", "es"] as const)
        expect(p.name[lang].length).toBeGreaterThan(0);
      expect(p.canvas || p.tag).toBeTruthy();
      if (p.canvas) expect(cleanCanvas(p.canvas)).toEqual(p.canvas);
    }
  });

  test("canvas sizes are validated", () => {
    expect(cleanCanvas({ w: 1920.4, h: 1080 })).toEqual({ w: 1920, h: 1080 });
    expect(cleanCanvas({ w: 10, h: 1080 })).toBeNull();
    expect(cleanCanvas({ w: 99999, h: 1080 })).toBeNull();
    expect(cleanCanvas({ w: "1920", h: 1080 })).toBeNull();
    expect(cleanCanvas(null)).toBeNull();
  });

  test("sizes read in the right order, even in right-to-left text", () => {
    const reel = PRESETS.find((p) => p.id === "video-reels")!;
    expect(presetSize(reel, "he")).toBe("1080 × 1920 פיקסלים");
    expect(presetSize(PRESETS.find((p) => p.id === "app-web")!, "en")).toBe("Responsive");
  });

  test("search matches any language and the studio", () => {
    expect(searchPresets("pitch").map((p) => p.id)).toContain("slides-pitch");
    expect(searchPresets("מצגת").length).toBeGreaterThan(0);
    expect(searchPresets("reels").map((p) => p.id)).toContain("video-reels");
    expect(searchPresets("")).toEqual([]);
    expect(searchPresets("zzzz-nothing")).toEqual([]);
  });

  test("the canvas line gives the reduced aspect ratio", () => {
    expect(canvasPrompt({ w: 1920, h: 1080 })).toContain("aspect ratio 16:9");
    expect(canvasPrompt({ w: 1024, h: 768 })).toContain("4:3");
    expect(canvasPrompt(null)).toBe("");
  });

  test("studio guess from code", () => {
    expect(detectStudio("")).toBe("apps");
    expect(detectStudio('<script id="cravio-beat-data">')).toBe("music");
    expect(detectStudio("parent.postMessage({__cravioVideo:{}})")).toBe("video");
    expect(detectStudio("parent.postMessage({__cravioSlides:{}})")).toBe("slides");
    expect(detectStudio('<script id="cravio-slides-data">')).toBe("slides");
    expect(detectStudio('<script id="cravio-pod-data">')).toBe("podcast");
  });

  test("local studio, seed and recent presets", () => {
    const store = memoryStore();
    saveLocalStudio("p1", { studio: "video", canvas: { w: 1080, h: 1920 } }, store);
    expect(loadLocalStudio("p1", store)).toEqual({ studio: "video", canvas: { w: 1080, h: 1920 } });
    store.setItem("cravio_studio:p2", JSON.stringify({ studio: "evil", canvas: 1 }));
    expect(loadLocalStudio("p2", store)).toBeNull();
    saveSeed("p1", "Reels: ", store);
    expect(takeSeed("p1", store)).toBe("Reels: ");
    expect(takeSeed("p1", store)).toBeNull();
    rememberPreset("music-lofi", store);
    rememberPreset("app-web", store);
    rememberPreset("music-lofi", store);
    rememberPreset("not-a-preset", store);
    expect(recentPresets(store)).toEqual(["music-lofi", "app-web"]);
  });

  test("messages from the preview are clamped", () => {
    const v = readVideoState({
      t: 99,
      duration: 10,
      playing: true,
      scenes: [{ name: "x".repeat(200), start: 0, end: 4 }, { start: 5, end: 2 }, "bad"],
    });
    expect(v).toEqual({
      t: 10,
      duration: 10,
      playing: true,
      hasAudio: false,
      scenes: [{ name: "x".repeat(80), start: 0, end: 4 }],
    });
    expect(readVideoState({ duration: 0 })).toBeNull();
    expect(readVideoState("nope")).toBeNull();
    const s = readSlidesState({ index: 7, count: 3, titles: ["a", 5], notes: ["n"] });
    expect(s).toEqual({ index: 2, count: 3, titles: ["a", "", ""], notes: ["n", "", ""] });
    expect(readSlidesState({ count: 0 })).toBeNull();
  });

  test("timecode", () => {
    expect(timecode(0)).toBe("00:00.0");
    expect(timecode(65.34)).toBe("01:05.3");
  });
});
