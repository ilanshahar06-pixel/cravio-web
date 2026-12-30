import { describe, expect, it } from "vitest";
import { FULL_LANGS, FULL_PHRASES } from "@/lib/i18n-phrases/full";
import { localized, phrase } from "@/lib/langs";
import { translate } from "@/lib/i18n";

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("full translations (fr/de/pt/it/tr)", () => {
  const maps = FULL_LANGS.map((l) => [l, FULL_PHRASES[l]!] as const);
  const keys = Object.keys(FULL_PHRASES.fr!).sort();

  it("every language covers the same English strings", () => {
    expect(keys.length).toBeGreaterThan(2000);
    for (const [, m] of maps) expect(Object.keys(m).sort()).toEqual(keys);
  });

  it.each(FULL_LANGS)("%s has no empty strings", (l) => {
    const empty = Object.entries(FULL_PHRASES[l]!).filter(([, v]) => !v.trim()).map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it.each(FULL_LANGS)("%s keeps every placeholder", (l) => {
    const broken = Object.entries(FULL_PHRASES[l]!)
      .filter(([en, v]) => placeholders(en).join() !== placeholders(v).join())
      .map(([en]) => en);
    expect(broken).toEqual([]);
  });

  it.each(FULL_LANGS)("%s keeps the brand Cravio", (l) => {
    const lost = Object.entries(FULL_PHRASES[l]!).filter(([en, v]) => en.includes("Cravio") && !v.includes("Cravio")).map(([en]) => en);
    expect(lost).toEqual([]);
  });

  it("phrase() and localized() use the full map", () => {
    expect(phrase("Your Mystery Box!", "fr")).toBe("Ta Boîte mystère !");
    expect(phrase("Your Mystery Box!", "de")).toBe("Deine Mystery Box!");
    const copy = localized({ he: "x", en: "Something broke", ar: "x", ru: "x", es: "x" });
    expect(copy.it).toBe("Qualcosa si è rotto");
    expect(copy.tr).toBe("Bir şey bozuldu");
    expect(copy.he).toBe("x");
    expect(copy.es).toBe("x");
  });

  it("core languages are untouched", () => {
    const copy = localized({ he: "ה", en: "Something broke", ar: "ع", ru: "р", es: "e" });
    expect([copy.he, copy.en, copy.ar, copy.ru, copy.es]).toEqual(["ה", "Something broke", "ع", "р", "e"]);
  });

  it("translate() maps an English fallback through the full map", () => {
    const fr = FULL_PHRASES.fr!;
    // Pick a Hebrew key whose English is in the map and that has no French of its own.
    const en = translate("סגור", "en");
    if (fr[en]) expect(translate("סגור", "fr")).toBe(fr[en]);
    expect(translate("סגור", "he")).toBe("סגור");
  });
});
