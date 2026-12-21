import { describe, expect, test } from "bun:test";
import { SFX_CATEGORIES, SFX_LIBRARY } from "./sfx-library";
import { SFX_IDS, SFX_UI, findSfx, sfxName, sfxRuntime } from "./sfx";

describe("sfx library", () => {
  test("120 sounds, unique ids, 12 in every group", () => {
    expect(SFX_LIBRARY).toHaveLength(120);
    expect(new Set(SFX_IDS).size).toBe(120);
    for (const c of SFX_CATEGORIES) expect(SFX_LIBRARY.filter((x) => x.cat === c)).toHaveLength(12);
  });
  test("the original 8 keep their names, so older games still play them", () => {
    for (const id of ["jump", "laser", "coin", "fanfare", "explosion", "powerup", "hit", "click"]) expect(SFX_IDS).toContain(id);
  });
  test("every step can be played by Web Audio", () => {
    for (const x of SFX_LIBRARY) {
      expect(x.steps.length).toBeGreaterThan(0);
      for (const [w, f0, f1, dur, vol, delay] of x.steps) {
        expect(["sine", "square", "sawtooth", "triangle", "noise"]).toContain(w);
        for (const v of [f0, f1, dur, vol]) expect(v).toBeGreaterThan(0);
        expect(delay).toBeGreaterThanOrEqual(0);
        expect(vol).toBeLessThanOrEqual(0.6);
        expect(dur + delay).toBeLessThanOrEqual(3);
      }
    }
  });
  test("names in all five languages", () => {
    for (const x of SFX_LIBRARY) for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(x.names[l].trim()).not.toBe("");
    expect(sfxName("coin", "he")).toBe("מטבע");
    const keys = Object.keys(SFX_UI.en.cats).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) expect(Object.keys(SFX_UI[l].cats).sort()).toEqual(keys);
  });
  test("search in any language and by group", () => {
    expect(findSfx("מטבע")).toContain("coin");
    expect(findSfx("Explosion")).toContain("explosion");
    expect(findSfx("", "music")).toHaveLength(12);
    expect(findSfx("zzzz")).toHaveLength(0);
  });
  test("the runtime with all 120 plays each of them", () => {
    let started = 0;
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ connect() {}, start() { started++; }, stop() {}, gain: param(), frequency: param(), type: "", buffer: null });
    class AC {
      state = "running"; currentTime = 0; sampleRate = 8000; destination = {};
      createGain = node; createOscillator = node; createBufferSource = node; createBiquadFilter = node;
      createBuffer() { return { getChannelData: () => new Float32Array(8000) }; }
      resume() {}
    }
    const win: Record<string, unknown> = { AudioContext: AC, addEventListener() {}, removeEventListener() {} };
    new Function("window", sfxRuntime(SFX_IDS))(win);
    const sfx = win.CravioSFX as { play: (n: string) => void; names: string[] };
    expect(sfx.names).toHaveLength(120);
    for (const id of SFX_IDS) sfx.play(id);
    expect(started).toBe(SFX_LIBRARY.reduce((n, x) => n + x.steps.length, 0));
  });
});
