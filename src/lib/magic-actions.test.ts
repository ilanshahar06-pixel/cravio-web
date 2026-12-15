import { describe, expect, test } from "bun:test";
import {
  applyMagic,
  magicCopy,
  magicState,
  nextPalette,
  paletteCss,
  MAGIC_PALETTES,
} from "./magic-actions";

const PAGE = "<!DOCTYPE html><html><head></head><body><h1>Hi</h1></body></html>";

describe("magic actions", () => {
  test("palette cycles through all four and back to the original", () => {
    let code = PAGE;
    const seen: (string | null)[] = [];
    for (let i = 0; i < 5; i++) {
      const r = applyMagic(code, "palette");
      code = r.code;
      seen.push(r.state.palette);
    }
    expect(seen).toEqual(["neon", "retro", "minimal", "cyberpunk", null]);
    expect(code).toBe(PAGE);
  });

  test("sfx and confetti toggle on and off, before </body>", () => {
    const on = applyMagic(PAGE, "sfx");
    expect(on.state.sfx).toBe(true);
    expect(on.code.indexOf("cravioSfx")).toBeLessThan(on.code.indexOf("</body>"));
    const both = applyMagic(on.code, "confetti");
    expect(magicState(both.code)).toEqual({ palette: null, sfx: true, confetti: true });
    const off = applyMagic(applyMagic(both.code, "sfx").code, "confetti");
    expect(off.code).toBe(PAGE);
  });

  test("works on code with no body tag and scripts parse", () => {
    const r = applyMagic("<div>x</div>", "confetti");
    expect(r.state.confetti).toBe(true);
    for (const kind of ["sfx", "confetti"] as const) {
      const src = applyMagic(PAGE, kind).code.match(
        /<script data-cravio-magic="[a-z]+">([\s\S]*?)<\/script>/,
      )![1];
      expect(() => new Function(src)).not.toThrow();
    }
  });

  test("palette css and copy exist for every palette and language", () => {
    for (const p of MAGIC_PALETTES) expect(paletteCss(p)).toContain("--cravio-accent");
    expect(nextPalette("cyberpunk")).toBeNull();
    for (const l of ["he", "en", "ar", "ru", "es"] as const)
      expect(magicCopy(l).palettes.retro.length).toBeGreaterThan(0);
  });
});
