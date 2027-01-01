import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// Public pages use the creation's public white-label preference, never the owner's billing row.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("white-label wiring", () => {
  test("/p/… hides the logo and the Made-with banner only through showCravioBranding", () => {
    const src = read("routes/p.$publishSlug.tsx");
    expect(src).toContain("showCravioBranding(data?.whiteLabel)");
    expect(src).toContain("{branded && !player.immersive && <MadeWithBanner />}");
    expect((src.match(/\{branded && \(/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
  test("/s/… does the same", () => {
    expect(read("routes/s.$.tsx")).toContain("showCravioBranding(data.whiteLabel)");
  });
  test("public reads use white-label and never read the owner's billing row", () => {
    const src = read("lib/projects.functions.ts");
    const pub = src.slice(src.indexOf("export const getByPublishSlug"), src.indexOf("export const remixPublished"));
    expect(pub).toContain("whiteLabel: white_label === true");
    expect(pub).not.toContain("user_credits");
    expect(src).toContain("const { owner_id: _owner, share_id: _sid, white_label, ...pub } = row;");
  });
});
