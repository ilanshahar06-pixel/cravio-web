import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("prompt bar: + holds attach, scan and improve", () => {
  const bar = read("../components/PromptBar.tsx");
  const extra = bar.slice(bar.indexOf("extra={"), bar.indexOf("/>\n      {/* Portaled"));

  it("the row keeps the model and plan chips only; scan and wand moved into +", () => {
    expect(extra).not.toMatch(/<ScanChip|<PromptWand/);
    expect(extra).toMatch(/tierBtnRef/);
    expect(extra).toMatch(/planCopy\(lang\)\.chip/);
    expect(bar).toMatch(/plusActions=\{\[/);
    expect(bar).toMatch(/id: "scan"[\s\S]*setScanOpen\(true\)/);
    expect(bar).toMatch(/id: "wand"[\s\S]*wand\.run\(\)/);
  });

  it("Composer opens a menu from + only where actions are given (the home screen is unchanged)", () => {
    const comp = read("../components/Composer.tsx");
    expect(comp).toMatch(/plusActions\?\.length \? \(/);
    expect(comp).toMatch(/copy\.attach\}\s*<\/DropdownMenuItem>/);
    const home = read("../components/CravioHome.tsx");
    expect(home).not.toMatch(/plusActions/);
  });
});
