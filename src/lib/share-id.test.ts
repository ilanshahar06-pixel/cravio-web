import { describe, expect, it } from "vitest";
import { SHARE_ID_LENGTH, newShareId, sharePath, shareIdCandidates, siteUrl } from "./share-id";
import { SITE_ORIGIN } from "./share-page";

describe("share ids", () => {
  it("new ids are 16 random letters and digits", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = newShareId();
      expect(id).toMatch(/^[A-Za-z0-9]{16}$/);
      seen.add(id);
    }
    expect(seen.size).toBe(200);
    expect(SHARE_ID_LENGTH).toBe(16);
  });
  it("skips biased bytes", () => {
    let n = 0;
    const id = newShareId((b) => b.map(() => (n++ % 2 ? 255 : 0)));
    expect(id).toBe("A".repeat(16));
  });
  it("old links keep working: + and / and a cut-off ending", () => {
    expect(shareIdCandidates("abc%2Bdef%2Fgh12")).toEqual(["abc+def/gh12"]);
    expect(shareIdCandidates("abcdefghij+")).toContain("abcdefghij+");
    expect(shareIdCandidates("abc def/gh12")).toEqual(["abc+def/gh12"]);
    // 11 characters left after a chat app dropped the last "+".
    expect(shareIdCandidates("abcdefghijk")).toEqual(["abcdefghijk", "abcdefghijk+", "abcdefghijk/"]);
    expect(shareIdCandidates("Ab3dEf6hIj9lMn0p")).toEqual(["Ab3dEf6hIj9lMn0p"]);
  });
  it("anything else is not an id", () => {
    expect(shareIdCandidates("")).toEqual([]);
    expect(shareIdCandidates("ab")).toEqual([]);
    expect(shareIdCandidates("<script>")).toEqual([]);
    expect(shareIdCandidates("%E0%A4%A")).toEqual([]);
  });
  it("links use the real site", () => {
    expect(siteUrl("/p/x")).toBe(`${SITE_ORIGIN}/p/x`);
    expect(siteUrl(sharePath("a+b/c"))).toBe(`${SITE_ORIGIN}/s/a%2Bb%2Fc`);
  });
});
