import { describe, expect, test } from "bun:test";
import { strToU8 } from "fflate";
import { importHtml, importName, importZipEntries, isHtmlName, isZipName, MAX_IMPORT_CHARS } from "./project-import";

describe("HTML file import", () => {
  test("names come from the file", () => {
    expect(importName("My_Cool-Game.html")).toBe("My Cool Game");
    expect(importName("C:\\sites\\shop.zip")).toBe("shop");
    expect(importName(".html")).toBe("Imported");
    expect(isHtmlName("a.HTM")).toBe(true);
    expect(isZipName("a.zip")).toBe(true);
  });
  test("a page is accepted and given a doctype", () => {
    const r = importHtml("game.html", "<html><body><canvas></canvas></body></html>");
    expect(r).toEqual({ ok: true, name: "game", code: "<!DOCTYPE html>\n<html><body><canvas></canvas></body></html>" });
  });
  test("empty, non-HTML and oversized files are refused", () => {
    expect(importHtml("a.html", "  ")).toEqual({ ok: false, error: "empty" });
    expect(importHtml("a.html", "just some notes")).toEqual({ ok: false, error: "notHtml" });
    expect(importHtml("a.html", `<div>${"x".repeat(MAX_IMPORT_CHARS)}</div>`)).toEqual({ ok: false, error: "tooBig" });
  });
});

describe("ZIP project import", () => {
  const site = {
    "site/index.html": strToU8('<!DOCTYPE html><html><head><link rel="stylesheet" href="css/app.css"><link rel="stylesheet" href="https://cdn.example.com/x.css"></head><body><img src="img/logo.png" alt="logo"><script src="./js/app.js"></script><script src="https://cdn.example.com/lib.js"></script></body></html>'),
    "site/css/app.css": strToU8("body{color:red}"),
    "site/js/app.js": strToU8("console.log('hi')"),
    "site/img/logo.png": new Uint8Array([137, 80, 78, 71]),
    "__MACOSX/site/._index.html": strToU8("junk"),
  };

  test("flattens index.html with its local CSS, JS and images; remote links stay", () => {
    const r = importZipEntries("site.zip", site);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.name).toBe("site");
    expect(r.code).toContain("<style>\nbody{color:red}\n</style>");
    expect(r.code).toContain("<script>\nconsole.log('hi')\n</script>");
    expect(r.code).toContain('src="data:image/png;base64,iVBORw=="');
    expect(r.code).toContain('href="https://cdn.example.com/x.css"');
    expect(r.code).toContain('src="https://cdn.example.com/lib.js"');
  });

  test("the shallowest index wins; a single HTML file works without the name", () => {
    const r = importZipEntries("x.zip", { "a/b/index.html": strToU8("<div>deep</div>"), "index.html": strToU8("<div>top</div>") });
    expect(r.ok && r.code).toContain("top");
    const one = importZipEntries("x.zip", { "page.html": strToU8("<main>only</main>") });
    expect(one.ok && one.code).toContain("only");
  });

  test("no HTML page is refused", () => {
    expect(importZipEntries("x.zip", { "a.css": strToU8("x"), "b.html": strToU8("<div>"), "c.html": strToU8("<div>") })).toEqual({ ok: false, error: "noIndex" });
  });
});
