import { describe, expect, it } from "vitest";
import "@/lib/i18n-phrases/full/all";
import { FULL_LANGS, FULL_PHRASES, fullPhrasesVersion, loadFullPhrases } from "@/lib/i18n-phrases/full";
import { LANG_CODES, CORE_LANGS, templateOf } from "@/lib/langs";
import { localized, phrase } from "@/lib/langs";
import { translate } from "@/lib/i18n";

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("full translations (every language beyond the five core ones)", () => {
  const maps = FULL_LANGS.map((l) => [l, FULL_PHRASES[l]!] as const);
  const keys = Object.keys(FULL_PHRASES.fr!).sort();

  it("covers all 26 extra languages except Egyptian Arabic (which uses Arabic)", () => {
    const extra = LANG_CODES.filter((l) => !(CORE_LANGS as readonly string[]).includes(l) && l !== "arz");
    expect([...FULL_LANGS].sort()).toEqual([...extra].sort());
    for (const l of FULL_LANGS) expect(FULL_PHRASES[l], l).toBeTruthy();
  });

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

  it("new languages are translated, not English", () => {
    expect(phrase("Your Mystery Box!", "ja")).toBe("あなたのミステリーボックス！");
    expect(phrase("Your Mystery Box!", "pcm")).toBe("Your Mystery Box!");
    expect(phrase("Zoom in", "uk")).toBe("Збільшити");
    const copy = localized({ he: "x", en: "Your account", ar: "x", ru: "x", es: "x" });
    expect(copy.ko).toBe("내 계정");
    expect(copy.fa).toBe("حساب شما");
    expect(copy.arz).toBe("x");
  });

  it("translates template functions through their English template", () => {
    const copy = localized({ he: (n: number) => `${n}`, en: (n: number) => `${n} lines of code`, ar: (n: number) => `${n}`, ru: (n: number) => `${n}`, es: (n: number) => `${n}` });
    expect(copy.de(7)).toBe("7 Zeilen Code");
    expect(copy.zh(7)).toBe("7 行代码");
    expect(templateOf((a: unknown, b: unknown) => `${a} of ${b}`, 2)).toBe("{0} of {1}");
    expect(templateOf(() => 5 as unknown as string, 0)).toBeNull();
    expect(templateOf(() => { throw new Error("x"); }, 1)).toBeNull();
  });

  it("loading an already loaded or core language resolves without changing the version", async () => {
    const v = fullPhrasesVersion();
    await loadFullPhrases("fr");
    await loadFullPhrases("he");
    expect(fullPhrasesVersion()).toBe(v);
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
