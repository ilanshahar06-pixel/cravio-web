import { describe, expect, test } from "bun:test";
import { BROWSER_COPY, popoutHtml, readScreenReport, screenPath, screenReportHook } from "./preview-browser";

describe("preview browser bar", () => {
  test("paths", () => {
    expect(screenPath(null)).toBe("/");
    expect(screenPath("home", "home")).toBe("/");
    expect(screenPath("settings", "home")).toBe("/settings");
  });
  test("reads only known screens", () => {
    expect(readScreenReport({ __cravioScreen: "a" }, ["a"])).toBe("a");
    expect(readScreenReport({ __cravioScreen: "evil" }, ["a"])).toBeUndefined();
    expect(readScreenReport({ __cravioScreen: null }, ["a"])).toBeNull();
    expect(readScreenReport({ other: 1 }, ["a"])).toBeUndefined();
    expect(readScreenReport("x", ["a"])).toBeUndefined();
  });
  test("hook cannot break out of its script", () => {
    expect(screenReportHook(["</script><b>"], true)).not.toContain("</script><b>");
  });
  test("pop-out keeps the creation sandboxed without same-origin", () => {
    const html = popoutHtml('<p class="x">a & b</p>', "My <app>");
    expect(html).toContain('sandbox="allow-scripts');
    expect(html).not.toContain("allow-same-origin");
    expect(html).toContain('srcdoc="<p class=&quot;x&quot;>a &amp; b</p>"');
    expect(html).toContain("<title>My app</title>");
  });
  test("copy exists in all languages", () => {
    const keys = Object.keys(BROWSER_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const) expect(Object.keys(BROWSER_COPY[l]).sort()).toEqual(keys);
  });
});
