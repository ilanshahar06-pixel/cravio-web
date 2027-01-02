import { describe, expect, test } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name)] : []));

describe("menus open above the window they are in", () => {
  const menuZ = (name: string) => Number(/z-\[(\d+)\]/.exec(readFileSync(join(root, "components/ui", name), "utf8"))?.[1]);
  const highest = Math.max(...files(root).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/fixed inset-0 z-\[(\d+)\]/g)].map((m) => Number(m[1]))));
  test.each(["menu-select.tsx", "dropdown-menu.tsx", "select.tsx", "popover.tsx", "context-menu.tsx"])("%s", (name) => {
    expect(menuZ(name)).toBeGreaterThan(highest);
  });
});
