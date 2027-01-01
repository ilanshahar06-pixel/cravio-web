import { describe, expect, test } from "bun:test";
import { DEFAULT_OG_IMAGE, MUTE_SCRIPT, SHARE_PAGE_COPY, compactCount, ogImageFor, shareMessage, withMuteHook } from "./share-page";

describe("share page", () => {
  test("WhatsApp text in Hebrew matches the brief", () => {
    expect(shareMessage("he", "Neon Run")).toBe("שחק עכשיו ב-Neon Run שנוצר ב-Cravio AI!");
  });
  test("every language has every string and a {name}", () => {
    const keys = Object.keys(SHARE_PAGE_COPY.en).sort();
    for (const c of Object.values(SHARE_PAGE_COPY)) {
      expect(Object.keys(c).sort()).toEqual(keys);
      expect(c.shareMessage).toContain("{name}");
      expect(c.banner).toContain("30");
    }
  });
  test("link preview uses the uploaded cover, else Cravio's card", () => {
    expect(ogImageFor("https://x.supabase.co/storage/v1/object/public/covers/a.png")).toBe("https://x.supabase.co/storage/v1/object/public/covers/a.png");
    expect(ogImageFor("gradient:aurora")).toBe(DEFAULT_OG_IMAGE);
    expect(ogImageFor(null)).toBe(DEFAULT_OG_IMAGE);
    expect(ogImageFor("javascript:alert(1)")).toBe(DEFAULT_OG_IMAGE);
  });
  test("mute hook goes after the doctype and parses", () => {
    const html = withMuteHook("<!DOCTYPE html><html><body>x</body></html>");
    expect(html.startsWith("<!DOCTYPE html><script>")).toBe(true);
    expect(() => new Function(MUTE_SCRIPT)).not.toThrow();
    expect(MUTE_SCRIPT).toContain("e.origin===PO");
  });
  test("compact counts", () => {
    expect(compactCount(1234, "en")).toBe("1.2K");
    expect(compactCount(7, "he")).toBe("7");
  });
});
