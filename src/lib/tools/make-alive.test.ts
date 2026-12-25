import { describe, expect, test } from "bun:test";
import { ALIVE_COPY, ALIVE_MODES, ALIVE_SAFETY, aliveBuildPrompt } from "./make-alive";

describe("Make Alive with AI presets", () => {
  test("three modes: smart character, dynamic story, smart quiz", () => {
    expect(ALIVE_MODES).toEqual(["npc", "story", "quiz"]);
    expect(aliveBuildPrompt("npc")).toMatch(/character/i);
    expect(aliveBuildPrompt("story")).toMatch(/branching choices/i);
    expect(aliveBuildPrompt("quiz")).toMatch(/hint/i);
  });

  test("every preset keeps the logic inside the creation: no network, no keys", () => {
    for (const m of ALIVE_MODES) {
      const p = aliveBuildPrompt(m);
      expect(p).toContain(ALIVE_SAFETY);
      expect(p).toMatch(/no fetch/);
      expect(p).toMatch(/no API keys/);
      expect(p).toMatch(/Keep everything that already works/);
      expect(p.length).toBeLessThan(3900);
    }
  });

  test("names in the 5 core languages", () => {
    expect(ALIVE_COPY.he.title).toBe("הפוך לחי עם AI");
    expect(ALIVE_COPY.en.title).toBe("Make Alive with AI");
    for (const l of ["ar", "ru", "es"] as const) for (const m of ALIVE_MODES) expect(ALIVE_COPY[l].modes[m].name).not.toBe(ALIVE_COPY.en.modes[m].name);
  });
});
