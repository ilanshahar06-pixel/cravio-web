import { describe, expect, test } from "bun:test";
import type { SimReport } from "./simulator/hook";
import { AUDIT_FIX_HEADER, cleanAuditFixPrompt } from "./simulator/audit";
import { QUALITY_COPY, QUALITY_IDS, qualityChecklist, qualityFixPrompt, qualityScore, qualityVerdict } from "./quality-check";

const good: SimReport = { errors: [], buttons: 3, inputs: 0, links: 0, canvases: 0, clicked: 3, reacted: 3, keysReacted: false, smallTargets: 0, overflowX: false, imagesNoAlt: 0, fps: 60, loadMs: 200, textLength: 300, width: 390 };
const CODE = "<!DOCTYPE html><html><body><h1>Hi</h1><button>Go</button></body></html>";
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
    expect(qualityScore(items)).toBe(Math.round(((4 + 1) / 6) * 100));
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
});
