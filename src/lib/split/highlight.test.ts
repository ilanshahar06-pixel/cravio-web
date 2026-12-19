import { expect, test } from "bun:test";
import { highlight, highlightHtml } from "./highlight";
import { REEL_RUNTIME } from "../video/runtime";

const join = (t: { v: string }[]) => t.map((x) => x.v).join("");

test("tokens always join back to the exact code", () => {
  const html = `<!DOCTYPE html><html><!-- c --><style>.a{color:#fff;width:10px}</style><div class="x" data-a='1'>hi & bye</div><script>const a = "s"; f(1); // c\n</script><script type="application/json">{"a":1}</script></html>`;
  expect(join(highlightHtml(html))).toBe(html);
  expect(join(highlight(REEL_RUNTIME, "js"))).toBe(REEL_RUNTIME);
  expect(join(highlight(".a { color: red; }", "css"))).toBe(".a { color: red; }");
  expect(join(highlight('<div class="x"', "html"))).toBe('<div class="x"');
});

test("kinds", () => {
  const t = highlight('const n = 42; go("x")', "js");
  expect(t.find((x) => x.v === "const")?.k).toBe("kw");
  expect(t.find((x) => x.v === "42")?.k).toBe("num");
  expect(t.find((x) => x.v === "go")?.k).toBe("fn");
  expect(t.find((x) => x.v === '"x"')?.k).toBe("str");
  const h = highlightHtml('<div id="a">');
  expect(h[0]).toEqual({ k: "tag", v: "<div" });
  expect(h.some((x) => x.k === "attr" && x.v.includes("id"))).toBe(true);
});
