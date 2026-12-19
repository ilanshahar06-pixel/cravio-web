import { describe, expect, test } from "bun:test";
import {
  clampRatio,
  loadRatio,
  ratioAt,
  ratioForKey,
  saveRatio,
  splitCode,
  SPLIT_KEY,
} from "./split";
import { autoFix, checkCode, cssBalance, jsBrackets } from "./guard";

const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    m,
  };
};

describe("split ratio", () => {
  test("stays between 25% and 75%, defaults to 50%", () => {
    expect(clampRatio(0.1)).toBe(0.25);
    expect(clampRatio(0.9)).toBe(0.75);
    expect(clampRatio(NaN)).toBe(0.5);
    const s = store();
    expect(loadRatio(s)).toBe(0.5);
    saveRatio(0.62, s);
    expect(s.m.get(SPLIT_KEY)).toBe("0.620");
    expect(loadRatio(s)).toBeCloseTo(0.62);
  });
  test("pointer position, left-to-right and right-to-left", () => {
    expect(ratioAt(400, 0, 1000, false)).toBeCloseTo(0.4);
    expect(ratioAt(400, 0, 1000, true)).toBeCloseTo(0.6);
    expect(ratioAt(50, 0, 1000, false)).toBe(0.25);
  });
  test("keyboard", () => {
    expect(ratioForKey(0.5, "ArrowRight", false)).toBeCloseTo(0.52);
    expect(ratioForKey(0.5, "ArrowRight", true)).toBeCloseTo(0.48);
    expect(ratioForKey(0.5, "End", false)).toBe(0.75);
    expect(ratioForKey(0.5, "a", false)).toBeNull();
  });
  test("code is cut into tabs", () => {
    const c = splitCode(
      '<html><style>a{}</style><div>x</div><script>go()</script><script type="application/json">{}</script></html>',
    );
    expect(c.css).toBe("a{}");
    expect(c.js).toBe("go()");
    expect(c.html).toContain("<!-- CSS -->");
    expect(c.full).toContain("<div>x</div>");
  });
});

describe("smart code guard", () => {
  const ok = `<!DOCTYPE html><html><head><style>.a{color:red}</style></head><body><div class="a"><span>hi</span></div><script>const r=/[(]/g; if (a) { f("}"); }</script></body></html>`;
  test("clean code has no issues", () => {
    expect(checkCode(ok)).toEqual([]);
  });
  test("finds a missing </script> and fixes it before </body>", () => {
    const bad = "<html><body><div>x</div><script>go()\n</body></html>";
    expect(checkCode(bad).map((i) => i.code)).toContain("unclosedScript");
    const fixed = autoFix(bad);
    expect(fixed).toMatch(/go\(\)\s*<\/script>\s*<\/body>/);
    expect(checkCode(fixed)).toEqual([]);
  });
  test("finds an unclosed <div> and a tag cut off before >", () => {
    const bad = '<body><div class="box"><div class="x"\n<p>hi</p></body>';
    const codes = checkCode(bad).map((i) => i.code);
    expect(codes).toContain("brokenTag");
    expect(codes).toContain("unclosedTag");
    const fixed = autoFix(bad);
    expect(checkCode(fixed)).toEqual([]);
    expect(fixed).toContain('<div class="x"\n>');
    expect(fixed).toContain("</div></div>\n</body>");
  });
  test("CSS and JS brackets", () => {
    expect(cssBalance(".a{color:red;.b{x:1}")).toBe(1);
    expect(cssBalance('.a{content:"}"}')).toBe(0);
    expect(jsBrackets("function f(){ if (x) { y(); }").open).toEqual(["{"]);
    expect(jsBrackets("a = `}` + '{' // {\n/* ( */").open).toEqual([]);
    expect(jsBrackets("x = 1 / 2; y = /\\)/.test(s)").open).toEqual([]);
    expect(jsBrackets("f())").stray).toBe(")");
    const bad = "<style>.a{color:red</style><script>function f(){ g(1</script>";
    const fixed = autoFix(bad);
    expect(checkCode(fixed)).toEqual([]);
  });
  test("JSON with a trailing comma", () => {
    const bad = '<script type="application/json">{"a":1,}</script>';
    const issue = checkCode(bad)[0];
    expect(issue?.code).toBe("badJson");
    expect(issue?.fixable).toBe(true);
    expect(checkCode(autoFix(bad))).toEqual([]);
  });
  test("a stray closer is reported but not guessed at", () => {
    const bad = "<script>f())</script>";
    expect(checkCode(bad)[0]).toMatchObject({ code: "jsBrackets", fixable: false });
    expect(autoFix(bad)).toBe(bad);
  });
});

import { mainView, viewsFor } from "./split";
import { readStream } from "@/components/builder/BuildStream";

describe("builder views", () => {
  test("phones switch three full-height views; desktop switches preview and code", () => {
    expect(viewsFor(true)).toEqual(["preview", "code", "stream"]);
    expect(viewsFor(false)).toEqual(["preview", "code"]);
    expect(mainView("stream")).toBe("preview");
    expect(mainView("code")).toBe("code");
  });
  test("the stream reads the saved conversation, else the prompts", () => {
    const chat = [
      { role: "user", content: "make a game" },
      { role: "assistant", content: "🎮 Built it", meta: { ms: 900, credits: 1 } },
      { role: "system", content: "x" },
      { role: "user", content: "  " },
      null,
    ];
    expect(readStream(chat, [])).toEqual([
      { role: "user", content: "make a game" },
      { role: "assistant", content: "🎮 Built it", meta: { ms: 900, credits: 1 } },
    ]);
    expect(readStream([], [{ prompt: "a" }, { prompt: "" }, {}])).toEqual([
      { role: "user", content: "a" },
    ]);
    expect(readStream(null, null)).toEqual([]);
  });
});
