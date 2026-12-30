import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("game screens keep their bars off the game", () => {
  it("Arcade player: the bar sits above the iframe (flex column), never over it", () => {
    const src = read("../../components/arcade/ArcadePlayer.tsx");
    expect(src).toMatch(/fixed inset-0 z-\[90\] flex flex-col/);
    expect(src).toMatch(/env\(safe-area-inset-top\)/);
    const iframe = src.slice(src.indexOf("<iframe"), src.indexOf("/>", src.indexOf("<iframe")));
    expect(iframe).not.toMatch(/absolute inset-0/);
    expect(iframe).toMatch(/sandbox="allow-scripts"/);
    expect(src).not.toMatch(/allow-same-origin/);
    // The bar comes before the game area in the column.
    expect(src.indexOf("env(safe-area-inset-top)")).toBeLessThan(src.indexOf("<iframe"));
  });

  it("/p Exit button: one light background and dark text, readable in every mode", () => {
    const src = read("../../routes/p.$publishSlug.tsx");
    const fn = src.slice(src.indexOf("function ExitButton"));
    const cls = fn.slice(fn.indexOf("className={`"), fn.indexOf("`}", fn.indexOf("className={`")));
    expect(cls.match(/(?<![:\w-])bg-(?:white|\[#[0-9a-f]+\])/gi)).toEqual(["bg-white"]);
    expect(cls).not.toMatch(/\btext-white\b/);
    expect(cls).toMatch(/text-\[#140d24\]/);
  });
});
