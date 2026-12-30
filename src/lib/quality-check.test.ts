import { describe, expect, test } from "bun:test";
import type { SimReport } from "./simulator/hook";
import { AUDIT_FIX_HEADER, cleanAuditFixPrompt } from "./simulator/audit";
import { QUALITY_COPY, QUALITY_IDS, hasMobileViewport, qualityChecklist, qualityFixPrompt, qualityScore, qualityVerdict, smallTextCount, touchReadiness, widestFixedWidth } from "./quality-check";

const good: SimReport = { errors: [], buttons: 3, inputs: 0, links: 0, canvases: 0, clicked: 3, reacted: 3, keysReacted: false, smallTargets: 0, overflowX: false, imagesNoAlt: 0, fps: 60, loadMs: 200, textLength: 300, width: 390 };
const CODE = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><h1>Hi</h1><button>Go</button></body></html>';
const status = (items: ReturnType<typeof qualityChecklist>, id: string) => items.find((i) => i.id === id)?.status;

describe("pre-publish quality check", () => {
  test("a healthy creation with a cover passes everything and scores 100", () => {
    const items = qualityChecklist({ code: CODE, sim: good, hasCover: true });
    expect(items.map((i) => i.id)).toEqual(QUALITY_IDS);
    expect(items.every((i) => i.status === "pass")).toBe(true);
    expect(qualityScore(items)).toBe(100);
    expect(qualityVerdict(items)).toBe("ready");
    expect(qualityFixPrompt(items)).toBeNull();
  });

  test("blank screen, runtime errors, dead buttons and 390px overflow fail", () => {
    const items = qualityChecklist({ code: CODE, sim: { ...good, textLength: 0, buttons: 0, errors: ["ReferenceError: x"], overflowX: true }, hasCover: true });
    expect(status(items, "blank")).toBe("fail");
    expect(status(items, "errors")).toBe("fail");
    expect(status(items, "overflow")).toBe("fail");
    const dead = qualityChecklist({ code: CODE, sim: { ...good, reacted: 0 }, hasCover: true });
    expect(status(dead, "buttons")).toBe("fail");
    const some = qualityChecklist({ code: CODE, sim: { ...good, clicked: 6, reacted: 2 }, hasCover: true });
    expect(status(some, "buttons")).toBe("warn");
    expect(qualityVerdict(items)).toBe("review");
  });

  test("missing cover and unlabeled inputs are warnings, scored as half", () => {
    const items = qualityChecklist({ code: `${CODE}<input type="text">`, sim: good, hasCover: false });
    expect(status(items, "cover")).toBe("warn");
    expect(status(items, "labels")).toBe("warn");
    expect(qualityScore(items)).toBe(Math.round(((7 + 1) / 9) * 100));
    expect(qualityVerdict(items)).toBe("ready");
  });

  test("no playtest: checks that need it are warnings, not failures", () => {
    const items = qualityChecklist({ code: CODE, sim: null, hasCover: true });
    expect(status(items, "errors")).toBe("warn");
    expect(status(items, "overflow")).toBe("warn");
    expect(qualityVerdict(items)).toBe("ready");
    expect(qualityFixPrompt(items)).toBeNull();
  });

  test("the fix prompt uses the free audit-fix format the server accepts", () => {
    const items = qualityChecklist({ code: `${CODE}<input>`, sim: { ...good, errors: ["TypeError: y"], overflowX: true, reacted: 0 }, hasCover: false });
    const prompt = qualityFixPrompt(items)!;
    expect(prompt.startsWith(AUDIT_FIX_HEADER)).toBe(true);
    expect(prompt).toMatch(/JavaScript errors/);
    expect(prompt).toMatch(/390px/);
    expect(prompt).toMatch(/label/);
    expect(prompt).not.toMatch(/cover/i);
    expect(cleanAuditFixPrompt(prompt)).not.toBeNull();
  });

  test("copy in the 5 core languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(QUALITY_COPY[l].run.length).toBeGreaterThan(3);
      for (const id of QUALITY_IDS) expect(QUALITY_COPY[l].items[id].label.length).toBeGreaterThan(2);
    }
    expect(QUALITY_COPY.he.run).toBe("בדוק איכות לפני פרסום");
    expect(QUALITY_COPY.en.run).toBe("Run Quality Check");
  });

  test("mobile: a missing viewport tag fails; a fixed width wider than 390px warns", () => {
    const noMeta = qualityChecklist({ code: "<html><body><h1>Hi</h1></body></html>", sim: good, hasCover: true });
    expect(status(noMeta, "viewport")).toBe("fail");
    expect(qualityVerdict(noMeta)).toBe("review");
    expect(qualityFixPrompt(noMeta)).toMatch(/viewport/);
    const wide = qualityChecklist({ code: `${CODE}<style>.board{width:800px}</style>`, sim: good, hasCover: true });
    expect(wide.find((i) => i.id === "viewport")).toEqual({ id: "viewport", status: "warn", detail: "800px" });
    expect(qualityFixPrompt(wide)).toMatch(/390px/);
    expect(hasMobileViewport('<meta name="viewport" content="width=1024">')).toBe(false);
    expect(hasMobileViewport("<meta content='width=device-width' name='viewport'>")).toBe(true);
  });

  test("mobile: wide widths held by max-width, max-width itself and media queries are fine", () => {
    expect(widestFixedWidth("<style>.a{width:800px;max-width:100%}</style>")).toBeNull();
    expect(widestFixedWidth("<style>.a{max-width:1200px}</style>")).toBeNull();
    expect(widestFixedWidth("<style>@media (min-width: 768px){.a{padding:4px}}</style>")).toBeNull();
    expect(widestFixedWidth('<div style="width: 320px"></div>')).toBeNull();
    expect(widestFixedWidth('<div style="min-width:500px"></div><style>.b{width:1200px}</style>')).toBe(1200);
  });

  test("mobile: text smaller than 12px warns (CSS px/rem and Tailwind text-[..])", () => {
    expect(smallTextCount("<style>p{font-size:10px} h1{font-size:2rem} .x{font-size:0}</style>")).toBe(1);
    expect(smallTextCount('<p class="text-[10px]">a</p><p class="text-[0.6rem] text-xs">b</p><style>.s{font-size:.7rem}</style>')).toBe(3);
    expect(smallTextCount("<style>p{font-size:12px}</style>")).toBe(0);
    const items = qualityChecklist({ code: `${CODE}<style>small{font-size:9px}</style>`, sim: good, hasCover: true });
    expect(items.find((i) => i.id === "textSize")).toEqual({ id: "textSize", status: "warn", detail: "1" });
    expect(qualityFixPrompt(items)).toMatch(/12px/);
  });

  test("mobile: keyboard games without touch fail; touch, pointer, click or on-screen buttons pass", () => {
    const keys = '<canvas></canvas><script>addEventListener("keydown",e=>{})</script>';
    expect(touchReadiness(keys)).toBe("keyboardOnly");
    expect(touchReadiness(`${keys}<script>c.addEventListener("touchstart",f)</script>`)).toBe("ok");
    expect(touchReadiness(`${keys}<script>c.addEventListener('pointerdown',f)</script>`)).toBe("ok");
    expect(touchReadiness(`${keys}<button id=left>◀</button>`)).toBe("ok");
    expect(touchReadiness("<canvas></canvas><script>draw()</script>")).toBe("canvasNoInput");
    expect(touchReadiness("<h1>Budget app</h1>")).toBe("na");
    const items = qualityChecklist({ code: CODE.replace("<button>Go</button>", keys), sim: good, hasCover: true });
    expect(items.find((i) => i.id === "touch")?.status).toBe("fail");
    const prompt = qualityFixPrompt(items)!;
    expect(prompt).toMatch(/touchstart\/pointerdown/);
    expect(cleanAuditFixPrompt(prompt)).not.toBeNull();
  });
});
