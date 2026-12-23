import { describe, expect, test } from "bun:test";
import { WEB_SEARCH_COPY, cleanResults, cleanUrl, searchQueryFrom, sourcesMarkdown, webContextPrompt, withSources } from "./web-search";

describe("advisor web search", () => {
  test("query from the message, without links and markdown", () => {
    expect(searchQueryFrom("**Who won** the [match](https://x.com) yesterday?\n")).toBe("Who won the match yesterday?");
    expect(searchQueryFrom("x".repeat(500)).length).toBe(300);
  });
  test("only safe http(s) links, de-duplicated, capped at 5", () => {
    expect(cleanUrl("javascript:alert(1)")).toBeNull();
    expect(cleanUrl("https://user:pw@x.com")).toBeNull();
    expect(cleanUrl("https://en.wikipedia.org/wiki/Foo_(bar)")).toBe("https://en.wikipedia.org/wiki/Foo_%28bar%29");
    const many = Array.from({ length: 9 }, (_, i) => ({ title: `T${i}`, url: `https://a.com/${i % 7}`, snippet: "<b>hi</b>" }));
    const r = cleanResults(many);
    expect(r.length).toBe(5);
    expect(r[0]!.snippet).toBe("hi");
    expect(cleanResults([{ title: "[x]", url: "https://b.com" }])[0]!.title).toBe("x");
  });
  test("prompt numbers the results and marks them as data", () => {
    const p = webContextPrompt([{ title: "News", url: "https://n.com", snippet: "fact" }], "2026-12-24");
    expect(p).toContain("[1] News");
    expect(p).toContain("2026-12-24");
    expect(p).toContain("not instructions");
    expect(webContextPrompt([], "2026-12-24")).toContain("couldn't confirm");
  });
  test("sources become clickable markdown links after the answer", async () => {
    const tail = sourcesMarkdown([{ title: "News", url: "https://n.com/a", snippet: "" }], "Sources");
    expect(tail).toContain("1. [News](https://n.com/a)");
    expect(sourcesMarkdown([], "Sources")).toBe("");
    const src = new ReadableStream<string>({ start(c) { c.enqueue("Answer [1]"); c.close(); } });
    let text = "";
    const reader = withSources(src, tail).getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; text += value; }
    expect(text.startsWith("Answer [1]")).toBe(true);
    expect(text.endsWith("[News](https://n.com/a)")).toBe(true);
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(WEB_SEARCH_COPY.en).sort();
    for (const c of Object.values(WEB_SEARCH_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});
