import { describe, expect, it } from "vitest";
import {
  QUICK_TWEAK_COPY,
  applyQuickTweaks,
  detectAccent,
  isNoTweak,
  pushTweak,
  readScale,
  readTitle,
  setAccent,
  setScale,
  setTitle,
  startTweaks,
  undoTweak,
} from "./quick-tweak";

const PAGE = `<!DOCTYPE html><html><head><title>Old</title><style>:root{--x:#fff}.btn{background:#A855F7;color:#fff}h1{color:#a855f7}.t{color:#333}</style></head><body><h1 class="hero">Old name</h1><button class="btn">Go</button><script>const c="#a855f7";ctx.fillStyle=c;</script></body></html>`;

describe("quick tweak: title", () => {
  it("changes <title> and a plain-text h1, escaping HTML", () => {
    const out = setTitle(PAGE, '  My <b>"Game"</b>  ');
    expect(readTitle(out)).toBe('My <b>"Game"</b>');
    expect(out).toContain("<title>My &lt;b&gt;&quot;Game&quot;&lt;/b&gt;</title>");
    expect(out).toContain('<h1 class="hero">My &lt;b&gt;');
    expect(out).not.toContain("<b>");
  });
  it("adds a title when missing, leaves an h1 with markup alone, ignores blank titles", () => {
    expect(setTitle("<html><head></head><body></body></html>", "Hi")).toContain("<head><title>Hi</title>");
    const rich = "<title>a</title><h1><span>Logo</span> Hi</h1>";
    expect(setTitle(rich, "New")).toContain("<h1><span>Logo</span> Hi</h1>");
    expect(setTitle(PAGE, "   ")).toBe(PAGE);
    expect(readTitle(setTitle(PAGE, "x".repeat(300)))).toHaveLength(120);
  });
});

describe("quick tweak: accent color", () => {
  it("finds the leading colorful hex (any case, ignoring greys and white)", () => {
    expect(detectAccent(PAGE)).toBe("#a855f7");
    expect(detectAccent("<style>:root{--primary:#0F0}</style>.x{color:#a855f7}")).toBe("#00ff00");
    expect(detectAccent("<style>body{color:#333;background:#fff}</style>")).toBeNull();
  });
  it("swaps every token of it, in CSS and JS strings, and keeps scripts valid", () => {
    const out = setAccent(PAGE, "#22D3EE");
    expect(out).not.toMatch(/#a855f7/i);
    expect(out.match(/#22d3ee/g)).toHaveLength(3);
    expect(out).toContain('const c="#22d3ee";ctx.fillStyle=c;');
    expect(out).toContain("color:#333");
    expect(setAccent(PAGE, "red")).toBe(PAGE);
    expect(setAccent("<p style='color:#333'>x</p>", "#22d3ee")).toBe("<p style='color:#333'>x</p>");
  });
});

describe("quick tweak: size", () => {
  it("adds one style block, replaces it, and removes it for normal", () => {
    const c = setScale(PAGE, "compact");
    expect(c).toContain('<style id="cravio-quick-scale">body{zoom:0.9}</style></head>');
    expect(readScale(c)).toBe("compact");
    const big = setScale(c, "comfortable");
    expect(big.match(/cravio-quick-scale/g)).toHaveLength(1);
    expect(readScale(big)).toBe("comfortable");
    expect(big).toContain("min-height:44px");
    expect(setScale(big, "normal")).toBe(PAGE);
    expect(readScale(PAGE)).toBe("normal");
  });
  it("canvas games keep their playfield and scale only controls", () => {
    const game = "<html><head></head><body><canvas></canvas><button>Jump</button></body></html>";
    const out = setScale(game, "comfortable");
    expect(out).not.toContain("body{zoom");
    expect(out).toContain("button,[role=button],input,select,textarea{zoom:1.12}");
  });
});

describe("quick tweak: together, and undo", () => {
  it("applies everything in one pass, the same way every time", () => {
    const t = { title: "Space", accent: "#ec4899", scale: "comfortable" as const };
    const a = applyQuickTweaks(PAGE, t);
    expect(applyQuickTweaks(PAGE, t)).toBe(a);
    expect(readTitle(a)).toBe("Space");
    expect(a).toContain("#ec4899");
    expect(readScale(a)).toBe("comfortable");
    expect(isNoTweak(PAGE, {})).toBe(true);
    expect(isNoTweak("<title>Same</title><h1>Same</h1>", { title: "Same" })).toBe(true);
    expect(isNoTweak(PAGE, { accent: "#a855f7" })).toBe(true);
  });
  it("undo steps back one change at a time and stops at the start", () => {
    let h = startTweaks();
    h = pushTweak(h, { title: "A" });
    h = pushTweak(h, { accent: "#22d3ee" });
    h = pushTweak(h, { accent: "#22d3ee" }); // no change, no new step
    expect(h.past).toHaveLength(2);
    h = undoTweak(h);
    expect(h.now).toEqual({ title: "A" });
    h = undoTweak(undoTweak(h));
    expect(h.now).toEqual({});
  });
  it("copy in the five core languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = QUICK_TWEAK_COPY[l];
      for (const v of [c.button, c.title, c.name, c.accent, c.size, c.undo, c.save, c.free, ...Object.values(c.scales)]) expect(v.trim(), l).not.toBe("");
    }
    expect(QUICK_TWEAK_COPY.he.button).toBe("כוונון מהיר");
  });
});

describe("quick tweak in the builder", () => {
  it("previews the draft and saves settings through the free server function (never raw code)", async () => {
    const { readFileSync } = await import("node:fs");
    const page = readFileSync(new URL("../routes/_authenticated/build.$projectId.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/builderPreviewDoc\(previewTheme, tweakCode \?\? project\.code/);
    expect(page).toMatch(/quickTweakFn\(\{ data: \{ id: projectId, tweaks \} \}\)/);
    const fn = readFileSync(new URL("./quick-tweak.functions.ts", import.meta.url), "utf8");
    expect(fn).not.toMatch(/credits\.server|creditState|spendCredits/);
    expect(fn).not.toMatch(/code: z\./);
    expect(fn).toMatch(/applyQuickTweaks\(project\.code, data\.tweaks\)/);
    expect(fn).toMatch(/\.eq\("owner_id", context\.userId\)/);
  });
});
