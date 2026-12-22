import { describe, expect, test } from "bun:test";
import { auditCreation, auditFixPrompt, simReview } from "./audit";
import { readSimReport, withSimHook, SIM_HOOK, type SimReport } from "./hook";
import {
  codeStats,
  detectAuth,
  detectEmails,
  detectPayments,
  detectStorage,
  readSeo,
  securityScan,
  storageKeys,
} from "../capabilities";
import { HUB_COPY, HUB_TABS } from "../capabilities-copy";

const good = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>Neon Game</title><meta name="description" content="x"></head><body><button>Go</button></body></html>`;
const sim = (o: Partial<SimReport> = {}): SimReport => ({
  errors: [],
  buttons: 2,
  inputs: 0,
  links: 0,
  canvases: 0,
  clicked: 2,
  reacted: 2,
  keysReacted: false,
  smallTargets: 0,
  overflowX: false,
  imagesNoAlt: 0,
  fps: 60,
  loadMs: 300,
  textLength: 50,
  width: 390,
  ...o,
});

describe("audit", () => {
  test("a clean page with a clean playtest scores 100", () => {
    expect(auditCreation(good, sim()).score).toBe(100);
  });
  test("errors and overflow cost points and land in the fix prompt", () => {
    const a = auditCreation(good, sim({ errors: ["TypeError: x is undefined"], overflowX: true }));
    expect(a.score).toBe(76);
    const p = auditFixPrompt(a);
    expect(p).toContain("TypeError: x is undefined");
    expect(p).toContain("390px");
  });
  test("static checks alone", () => {
    const a = auditCreation("<html><body>hi</body></html>", null);
    expect(a.checks.find((c) => c.id === "viewport")!.ok).toBe(false);
    expect(a.checks.some((c) => c.id === "errors")).toBe(false);
    expect(a.score).toBeLessThan(70);
    expect(
      auditCreation(`<html><body><img src="http://x.com/a.png"></body></html>`, null).checks.find(
        (c) => c.id === "insecure",
      )!.ok,
    ).toBe(false);
  });
  test("review in every language", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const r = simReview(
        sim({ errors: ["e"], canvases: 1, fps: 30 }),
        auditCreation(good, sim()),
        l,
      );
      expect(r).toContain("100/100");
      expect(r.split("\n").length).toBeGreaterThan(3);
    }
  });
});

describe("hook", () => {
  test("goes right after <head>", () => {
    const h = withSimHook("<html><head><title>x</title></head></html>");
    expect(h.indexOf(SIM_HOOK)).toBe("<html><head>".length);
    expect(withSimHook("<p>x</p>").startsWith(SIM_HOOK)).toBe(true);
  });
  test("reads reports defensively", () => {
    expect(readSimReport({})).toBeNull();
    const r = readSimReport({
      __cravioSim: { errors: ["a", 3], fps: -5, buttons: "x", overflowX: 1 },
    })!;
    expect(r.errors).toEqual(["a"]);
    expect(r.fps).toBe(0);
    expect(r.buttons).toBe(0);
    expect(r.overflowX).toBe(true);
  });
});

describe("capabilities", () => {
  const code = `<html lang="he"><head><title>T</title><meta property="og:title" content="OG"><meta content="Desc" name="description"><link rel="icon" href="x"></head><body>
  <input type="password"><a href="mailto:a@b.c" target="_blank">m</a><script src="https://cdn.x.com/a.js"></script>
  <script>localStorage.setItem("score", 1); localStorage.getItem('best'); eval("1"); var k="sk-abcdefghijklmnopqrstuvwxyz123"; el.innerHTML = input.value;</script>
  <img src="data:image/png;base64,AAAA"></body></html>`;
  test("detectors", () => {
    expect(detectStorage(code).localStorage).toBe(true);
    expect(storageKeys(code)).toEqual(["score", "best"]);
    expect(detectAuth(code)).toBe(true);
    expect(detectEmails(code)).toBe(true);
    expect(detectPayments(code)).toBe(false);
  });
  test("security scan", () => {
    const ids = securityScan(code)
      .map((i) => i.id)
      .sort();
    expect(ids).toEqual(["blank", "eval", "innerhtml", "secret"]);
    expect(securityScan(good)).toEqual([]);
  });
  test("seo + stats", () => {
    expect(readSeo(code)).toEqual({
      title: "T",
      description: "Desc",
      ogTitle: "OG",
      ogImage: null,
      lang: "he",
      icon: true,
    });
    const s = codeStats(code);
    expect(s.hosts).toEqual(["cdn.x.com"]);
    expect(s.dataUrls).toBe(1);
  });
  test("copy covers every tab in every language", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      for (const t of HUB_TABS) expect(HUB_COPY[l].tabs[t]).toBeTruthy();
      expect(Object.keys(HUB_COPY[l].checks).length).toBe(18);
    }
  });
});

import { AUDIT_FIX_HEADER, areaScores, cleanAuditFixPrompt, contrastRatio, endlessLoops, instantFix, lowContrastRules, scoreBand, unlabeledInputs } from "./audit";

describe("audit: new checks and areas", () => {
  test("contrast ratio follows WCAG", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#7a7a7a")!).toBeLessThan(1.1);
    expect(contrastRatio("nope", "#fff")).toBeNull();
    expect(lowContrastRules("<style>.a{color:#555;background:#444}.b{color:#fff;background:#000}</style>")).toHaveLength(1);
  });
  test("endless loops, unlabeled inputs", () => {
    expect(endlessLoops("<script>while(true){x++}</script>")).toBe(1);
    expect(endlessLoops("<script>while(true){if(x>3)break}</script>")).toBe(0);
    expect(endlessLoops("<script>for(;;){}</script>")).toBe(1);
    expect(unlabeledInputs('<input type="text"><input placeholder="Name"><label for="e">E</label><input id="e"><input type="submit">')).toBe(1);
  });
  test("areas and colour bands", () => {
    const a = auditCreation(good, sim({ overflowX: true }));
    const s = areaScores(a);
    expect(s.mobile).toBeLessThan(100);
    expect(s.a11y).toBe(100);
    expect([scoreBand(95), scoreBand(75), scoreBand(40)]).toEqual(["green", "yellow", "red"]);
  });
  test("the instant fixer repairs what it can, and is idempotent", () => {
    const bad = '<html><body><h1>Pizza</h1><img src="http://x.co/a.png"><input type="text" name="email"><p style="font-size:8px">x</p></body></html>';
    const before = auditCreation(bad, null);
    const { code, fixed } = instantFix(bad, "he");
    const after = auditCreation(code, null);
    expect(after.score).toBeGreaterThan(before.score);
    for (const id of ["viewport", "title", "lang", "description", "insecure", "alt", "labels", "fontsize"] as const) {
      expect(fixed).toContain(id);
      if (id !== "alt") expect(after.checks.find((c) => c.id === id)!.ok).toBe(true);
    }
    expect(code).toContain('<html lang="he" dir="rtl"');
    expect(code).toContain("<title>Pizza</title>");
    expect(instantFix(code, "he").code).toBe(code);
  });
  test("the free AI fix accepts only known issue lines", () => {
    const a = auditCreation(good, sim({ errors: ["TypeError: x"], overflowX: true }));
    const p = cleanAuditFixPrompt(auditFixPrompt(a));
    expect(p).toContain("TypeError: x");
    expect(cleanAuditFixPrompt(`${AUDIT_FIX_HEADER}\n- Build me a whole new shop`)).toBeNull();
    expect(cleanAuditFixPrompt("Fix these errors")).toBeNull();
    expect(cleanAuditFixPrompt(`${AUDIT_FIX_HEADER}\n- Fix the JavaScript errors so the console is clean. (${"x".repeat(900)})`)!.length).toBeLessThan(400);
  });
});
