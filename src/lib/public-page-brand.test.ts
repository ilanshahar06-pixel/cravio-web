import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// The public pages must read the owner's plan through the white-label rule, never hide branding
// on their own: these checks keep that wiring in place.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("white-label wiring", () => {
  test("/p/… hides the logo and the Made-with banner only through showCravioBranding", () => {
    const src = read("routes/p.$publishSlug.tsx");
    expect(src).toContain("showCravioBranding(data?.ownerIsPro)");
    expect(src).toContain("{branded && !player.immersive && <MadeWithBanner />}");
    expect((src.match(/\{branded && \(/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
  test("/s/… does the same", () => {
    expect(read("routes/s.$.tsx")).toContain("showCravioBranding(data.ownerIsPro)");
  });
  test("the server sends only a Pro flag, never the owner's id or plan", () => {
    const src = read("lib/projects.functions.ts");
    expect(src).toContain("ownerIsPro: await ownerProStatus(supabase, owner_id)");
    expect(src).toContain("const { owner_id, share_id: _sid, ...pub } = row;");
    expect(src).toContain("const { owner_id, share_id, ...pub } = row;");
  });
});
