import { describe, expect, test } from "bun:test";
import { applyBrandKit, BRAND_KIT_COPY, BRAND_KITS, brandKitCss, currentBrandKit } from "./brand-kit";

const PAGE = "<!DOCTYPE html><html><head><style>body{color:red}</style></head><body><button>Go</button></body></html>";

describe("Brand Kit", () => {
  test("five looks", () => {
    expect(BRAND_KITS).toEqual(["neon", "minimal", "retro", "pastel", "luxury"]);
    for (const k of BRAND_KITS) expect(brandKitCss(k)).toContain("--brand-accent");
  });
  test("applies last in <head>, switches in place, and restores the original exactly", () => {
    const neon = applyBrandKit(PAGE, "neon");
    expect(currentBrandKit(neon)).toBe("neon");
    expect(neon.indexOf("cravio-brand-kit")).toBeGreaterThan(neon.indexOf("body{color:red}"));
    expect(neon.indexOf("cravio-brand-kit")).toBeLessThan(neon.indexOf("</head>"));
    const retro = applyBrandKit(neon, "retro");
    expect(currentBrandKit(retro)).toBe("retro");
    expect(retro.match(/cravio-brand-kit/g)).toHaveLength(1);
    expect(applyBrandKit(retro, null)).toBe(PAGE);
    expect(currentBrandKit(PAGE)).toBeNull();
  });
  test("works on pages without a head", () => {
    expect(applyBrandKit("<body><p>x</p></body>", "pastel").startsWith('<style id="cravio-brand-kit" data-kit="pastel">')).toBe(true);
    expect(currentBrandKit(applyBrandKit("<p>x</p>", "luxury"))).toBe("luxury");
  });
  test("names in 5 languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) for (const k of BRAND_KITS) expect(BRAND_KIT_COPY[l].names[k].length).toBeGreaterThan(1);
  });
});
