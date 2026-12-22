import { describe, expect, test } from "bun:test";
import { ARCADE_GAMES } from "@/lib/arcade-catalog";
import { ENGINES, GAME_SETUP, arcadeGameHtml } from "./index";
import { RUNTIME_JS } from "./runtime";

describe("playable arcade games", () => {
  test("every catalog game has an engine, and every engine parses", () => {
    for (const g of ARCADE_GAMES) expect(ENGINES[GAME_SETUP[g.id]?.engine ?? ""]).toBeTruthy();
    expect(() => new Function(RUNTIME_JS)).not.toThrow();
    for (const [k, src] of Object.entries(ENGINES)) expect(() => new Function(`return ${src}`), k).not.toThrow();
  });
  test("each game is one self-contained HTML file", () => {
    for (const g of ARCADE_GAMES) {
      const html = arcadeGameHtml(g, "he");
      expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
      expect(html).toContain(`"id":"${g.id}"`);
      expect(html).not.toMatch(/<script[^>]+src=/);
      expect(html.length).toBeLessThan(200000);
    }
  });
  test("names are escaped", () => {
    const html = arcadeGameHtml({ id: "cyber-snake", name: "<b>x</b></script>", hue: 1 });
    expect(html).not.toContain("</script></script>");
    expect(html).toContain("&lt;b&gt;");
  });
});
