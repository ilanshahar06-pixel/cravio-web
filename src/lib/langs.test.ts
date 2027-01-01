import { describe, expect, test } from "bun:test";
import "@/lib/i18n-phrases/full/all";
import {
  CORE_LANGS,
  DEFAULT_LANG,
  LANG_CODES,
  LANG_INIT_SCRIPT,
  LANGS,
  LangSchema,
  RTL_LANGS,
  SPEECH_LANG,
  SPEECH_LOCALES,
  detectLang,
  fallbackChain,
  filterLangs,
  isLang,
  langDir,
  langMeta,
  langName,
  localized,
  pick,
  toLang,
  tx,
  type Lang,
} from "./langs";
import { CORE_DICT, CORE_KEYS, CORE_ROWS, coreText, withCore } from "./i18n-core";
import { translate } from "./i18n";
import { SPEECH_LANG as LIVE_SPEECH_LANG, pickVoice } from "./voice/live";
import { AZURE_VOICES } from "./podcast/tts";
import { THEME_COPY } from "./theme";
import { SETTINGS_COPY } from "@/components/settings/settings-copy";
import { AUTH_COPY } from "./auth/copy";

describe("the 32 languages", () => {
  test("one list, 32 unique codes, in the same order as LANGS", () => {
    expect(LANG_CODES.length).toBe(32);
    expect(new Set(LANG_CODES).size).toBe(32);
    expect(LANGS.map((l) => l.code)).toEqual([...LANG_CODES]);
  });

  test("every language has a native label, English name, flag and BCP-47 locale", () => {
    for (const l of LANGS) {
      expect(l.label.trim().length).toBeGreaterThan(1);
      expect(l.english.trim().length).toBeGreaterThan(1);
      expect(l.flag.length).toBeGreaterThan(1);
      expect(l.locale).toMatch(/^[a-z]{2,3}(-[A-Za-z0-9]{2,4})*$/);
      expect(() => new Intl.Locale(l.locale)).not.toThrow();
    }
    expect(langMeta("pa-PK").locale).toBe("pa-Arab-PK");
    expect(langMeta("yue").locale).toBe("yue-Hant-HK");
    expect(langMeta("tl").locale).toBe("fil-PH");
    expect(langMeta("pcm").locale).toBe("en-NG");
  });

  test("the five existing languages keep their labels and locales", () => {
    expect(LANGS.slice(0, 5).map((l) => [l.code, l.label, l.locale, l.dir])).toEqual([
      ["he", "עברית", "he-IL", "rtl"],
      ["en", "English", "en-US", "ltr"],
      ["ar", "العربية", "ar", "rtl"],
      ["ru", "Русский", "ru-RU", "ltr"],
      ["es", "Español", "es-ES", "ltr"],
    ]);
    expect([...CORE_LANGS]).toEqual(["he", "en", "ar", "ru", "es"]);
  });

  test("right-to-left: exactly he, ar, arz, fa, ur, pa-PK", () => {
    expect([...RTL_LANGS].sort()).toEqual(["ar", "arz", "fa", "he", "pa-PK", "ur"]);
    for (const l of LANGS) {
      const rtl = RTL_LANGS.includes(l.code);
      expect(l.dir).toBe(rtl ? "rtl" : "ltr");
      expect(langDir(l.code)).toBe(l.dir);
    }
    expect(langDir("nonsense")).toBe("ltr");
  });

  test("isLang / toLang / LangSchema accept all 32 and nothing else", () => {
    for (const c of LANG_CODES) {
      expect(isLang(c)).toBe(true);
      expect(LangSchema.safeParse(c).success).toBe(true);
    }
    for (const bad of ["", "xx", "EN", "pa", "zh-TW", "he ", null, undefined, 4, {}]) {
      expect(isLang(bad)).toBe(false);
      expect(LangSchema.safeParse(bad).success).toBe(false);
    }
    expect(toLang("fr")).toBe("fr");
    expect(toLang("klingon")).toBe("en");
    expect(DEFAULT_LANG).toBe("en");
  });

  test("the AI is told the language by name", () => {
    expect(langName("fr")).toBe("French");
    expect(langName("pa-PK")).toContain("Shahmukhi");
    expect(langName("???")).toBe("English");
  });
});

describe("browser language detection", () => {
  test("picks the first supported preference, region codes exactly", () => {
    expect(detectLang(["fr-CA", "en-US"])).toBe("fr");
    expect(detectLang(["de-AT"])).toBe("de");
    expect(detectLang(["pt-PT"])).toBe("pt");
    expect(detectLang(["pa-Arab-PK"])).toBe("pa-PK");
    expect(detectLang(["pa-PK"])).toBe("pa-PK");
    expect(detectLang(["pa-IN", "hi-IN"])).toBe("hi"); // Gurmukhi Punjabi isn't offered
    expect(detectLang(["zh-HK"])).toBe("yue");
    expect(detectLang(["yue"])).toBe("yue");
    expect(detectLang(["zh-CN"])).toBe("zh");
    expect(detectLang(["fil-PH"])).toBe("tl");
    expect(detectLang(["iw-IL"])).toBe("he");
    expect(detectLang(["ar-EG"])).toBe("ar"); // a plain Egyptian locale stays standard Arabic
    expect(detectLang(["xx", "yy"])).toBeNull();
    expect(detectLang([])).toBeNull();
  });
});

describe("speech recognition", () => {
  test("SPEECH_LANG covers every language with a BCP-47 locale", () => {
    for (const c of LANG_CODES) {
      expect(typeof SPEECH_LANG[c]).toBe("string");
      expect(SPEECH_LANG[c]).toMatch(/^[a-z]{2,3}-/);
      expect(SPEECH_LOCALES[c].length).toBeGreaterThan(0);
      expect(SPEECH_LOCALES[c][0]).toBe(SPEECH_LANG[c]);
    }
    expect(Object.keys(SPEECH_LANG).sort()).toEqual([...LANG_CODES].sort());
    // The live voice module and the mic hook share the same map.
    expect(LIVE_SPEECH_LANG).toBe(SPEECH_LANG);
  });

  test("the five existing locales are unchanged", () => {
    expect([SPEECH_LANG.he, SPEECH_LANG.en, SPEECH_LANG.ar, SPEECH_LANG.ru, SPEECH_LANG.es]).toEqual([
      "he-IL", "en-US", "ar-SA", "ru-RU", "es-ES",
    ]);
  });

  test("locales a browser may reject have fallbacks", () => {
    expect(SPEECH_LOCALES.yue).toEqual(["yue-Hant-HK", "zh-HK", "zh-TW"]);
    expect(SPEECH_LOCALES["pa-PK"][0]).toBe("pa-Arab-PK");
    expect(SPEECH_LOCALES["pa-PK"]).toContain("ur-PK");
    expect(SPEECH_LOCALES.pcm[0]).toBe("en-NG");
    expect(SPEECH_LANG.tl).toBe("fil-PH");
  });

  test("a voice is found for Cantonese and Filipino, not a Finnish one", () => {
    const voices = [
      { name: "Microsoft Tiina Online (Natural)", lang: "fi-FI" },
      { name: "Microsoft Blessica Online (Natural)", lang: "fil-PH" },
      { name: "Google 粵語（香港）", lang: "zh-HK" },
    ];
    expect(pickVoice(voices, "tl")?.lang).toBe("fil-PH");
    expect(pickVoice(voices, "yue")?.lang).toBe("zh-HK");
    expect(pickVoice(voices, "sw")).toBeNull();
  });

  test("studio podcast voices exist for every language", () => {
    for (const c of LANG_CODES) expect(AZURE_VOICES[c]).toHaveLength(2);
    expect(AZURE_VOICES.fr[0]!.startsWith("fr-FR-")).toBe(true);
    expect(AZURE_VOICES.he).toEqual(["he-IL-AvriNeural", "he-IL-HilaNeural"]);
  });
});

describe("fallback to English", () => {
  test("fallbackChain: the language, its parent, then English", () => {
    expect(fallbackChain("fr")).toEqual(["fr", "en"]);
    expect(fallbackChain("arz")).toEqual(["arz", "ar", "en"]);
    expect(fallbackChain("en")).toEqual(["en"]);
  });

  test("localized() fills every language and never leaves undefined", () => {
    const t = localized({ he: "שלום", en: "Hello", ar: "مرحبا", ru: "Привет", es: "Hola", fr: "Bonjour" });
    expect(Object.keys(t).sort()).toEqual([...LANG_CODES].sort());
    expect(t.fr).toBe("Bonjour");
    expect(t.de).toBe("Hello");
    expect(t.arz).toBe("مرحبا");
    for (const c of LANG_CODES) expect(t[c]).toBeTruthy();
  });

  test("pick / tx fall back through the chain to the key", () => {
    expect(pick({ en: "Hi" }, "ja", "key")).toBe("Hi");
    expect(pick({ ja: "やあ", en: "Hi" }, "ja", "key")).toBe("やあ");
    expect(pick({ ar: "أهلا" }, "arz", "key")).toBe("أهلا");
    expect(pick({}, "ja", "key")).toBe("key");
    expect(pick(null, "ja", "key")).toBe("key");
    expect(pick({ ja: "", en: "Hi" }, "ja", "key")).toBe("Hi");
    expect(tx({ he: "א", en: "A", ar: "أ", ru: "А", es: "A" }, "ko")).toBe("A");
  });

  test("t(): the language, else English, else the key, never undefined", () => {
    expect(translate("שפה", "he")).toBe("שפה");
    expect(translate("שפה", "en")).toBe("Language");
    expect(translate("שפה", "fr")).toBe("Langue");
    expect(translate("שפה", "ja")).toBe("言語");
    // Languages beyond the core five get it through their full map; Egyptian Arabic uses Arabic.
    expect(translate("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?", "sw")).toContain("marekebisho 3 ya bure");
    expect(translate("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?", "arz")).toBe(
      translate("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?", "ar"),
    );
    expect(translate("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?", "fr")).toContain("corrections gratuites");
    // Unknown key: the key itself.
    expect(translate("מפתח שלא קיים", "de")).toBe("מפתח שלא קיים");
    for (const c of LANG_CODES) {
      for (const k of CORE_KEYS) {
        const v = translate(k, c);
        expect(typeof v).toBe("string");
        expect(v.length).toBeGreaterThan(0);
      }
    }
  });

  test("the five core languages keep their existing translations", () => {
    // From the original tables, not the new core rows.
    expect(translate("התחברות", "ru")).toBe("Вход");
    expect(translate("התחברות", "es")).toBe("Iniciar sesión");
    expect(translate("סגירה", "ar")).toBe("إغلاق");
  });

  test("copy tables have every language, core text intact, new languages filled", () => {
    for (const table of [SETTINGS_COPY, AUTH_COPY, THEME_COPY] as Record<Lang, unknown>[]) {
      expect(Object.keys(table).sort()).toEqual([...LANG_CODES].sort());
      for (const c of LANG_CODES) expect(table[c]).toBeTruthy();
    }
    expect(THEME_COPY.he.dark).toBe("🌙 כהה");
    expect(THEME_COPY.de.dark).toBe("🌙 Dunkel");
    expect(THEME_COPY.de.hint).toBe("Automatisch folgt der Einstellung deines Geräts.");
  });
});

describe("core translations", () => {
  test("every language row has one non-empty entry per key", () => {
    const codes = Object.keys(CORE_ROWS).sort();
    expect(codes).toEqual(LANG_CODES.filter((c) => c !== "he").sort());
    for (const [code, row] of Object.entries(CORE_ROWS)) {
      expect({ code, n: row.length }).toEqual({ code, n: CORE_KEYS.length });
      for (const v of row) expect(v.trim().length).toBeGreaterThan(0);
    }
  });

  test("new languages are really translated (not English copies)", () => {
    const en = CORE_ROWS.en;
    for (const c of ["zh", "hi", "fr", "de", "ja", "ko", "ru", "fa", "ta", "yue"] as const) {
      const same = CORE_ROWS[c].filter((v, i) => v === en[i]).length;
      expect(same).toBeLessThan(CORE_KEYS.length / 4);
    }
  });

  test("arrows point the reading direction", () => {
    const i = CORE_KEYS.indexOf("המשך ←");
    for (const [code, row] of Object.entries(CORE_ROWS)) {
      expect(row[i]).toContain(langDir(code) === "rtl" ? "←" : "→");
    }
  });

  test("coreText and withCore", () => {
    expect(coreText("בית", "he")).toBe("בית");
    expect(coreText("בית", "fr")).toBe("Accueil");
    expect(CORE_DICT["בית"]?.fr).toBe("Accueil");
    const t = withCore(localized({ he: { a: "א", b: "ב" }, en: { a: "A", b: "B" }, ar: { a: "ا", b: "ب" }, ru: { a: "А", b: "Б" }, es: { a: "A", b: "B" } }), { a: "בית" });
    expect(t.fr).toEqual({ a: "Accueil", b: "B" });
    expect(t.ru).toEqual({ a: "А", b: "Б" });
  });
});

describe("language picker search", () => {
  test("finds by native name, English name, code or accent-free text", () => {
    expect(filterLangs("").length).toBe(32);
    expect(filterLangs("fran").map((l) => l.code)).toEqual(["fr"]);
    expect(filterLangs("Francais").map((l) => l.code)).toEqual(["fr"]);
    expect(filterLangs("日本").map((l) => l.code)).toEqual(["ja"]);
    expect(filterLangs("german").map((l) => l.code)).toEqual(["de"]);
    expect(filterLangs("pa-PK").map((l) => l.code)).toEqual(["pa-PK"]);
    expect(filterLangs("arabic").map((l) => l.code).sort()).toEqual(["ar", "arz"]);
    expect(filterLangs("tieng viet").map((l) => l.code)).toEqual(["vi"]);
    expect(filterLangs("zzzz")).toEqual([]);
  });
});

describe("before first paint", () => {
  const run = (saved: string | null) => {
    const h = { lang: "en", dir: "ltr" };
    new Function("localStorage", "document", LANG_INIT_SCRIPT)(
      { getItem: () => saved },
      { documentElement: h },
    );
    return h;
  };
  test("a saved language sets lang and dir; guests stay English / ltr", () => {
    expect(run("he")).toEqual({ lang: "he", dir: "rtl" });
    expect(run("pa-PK")).toEqual({ lang: "pa-PK", dir: "rtl" });
    expect(run("ja")).toEqual({ lang: "ja", dir: "ltr" });
    expect(run(null)).toEqual({ lang: "en", dir: "ltr" });
    expect(run("<script>")).toEqual({ lang: "en", dir: "ltr" });
  });
});

describe("public languages", () => {
  test("pickers offer all 32 languages", async () => {
    const { PUBLIC_LANGS, pickerLangs, LANG_CODES } = await import("./langs");
    expect([...PUBLIC_LANGS]).toEqual([...LANG_CODES]);
    expect(pickerLangs("en")).toHaveLength(32);
    expect(pickerLangs("ja")).toHaveLength(32);
    expect(pickerLangs("ja").some((l) => l.code === "pa-PK")).toBe(true);
  });
  test("automatic choice keeps any supported language", async () => {
    const { toPublicLang } = await import("./langs");
    expect(toPublicLang("arz")).toBe("arz");
    expect(toPublicLang("fr")).toBe("fr");
    expect(toPublicLang("ja")).toBe("ja");
    expect(toPublicLang("he")).toBe("he");
  });
});

describe("formatLongDate", () => {
  const d = new Date("2026-12-28T00:00:00Z");
  test("uses the language's locale when the browser supports it", async () => {
    const { formatLongDate } = await import("./langs");
    expect(formatLongDate(d, "en", () => true)).toBe("December 28, 2026");
  });
  test("writes Hausa months out and gives Cantonese a close locale when unsupported", async () => {
    const { formatLongDate } = await import("./langs");
    expect(formatLongDate(d, "ha", () => false)).toBe("28 Disamba, 2026");
    expect(formatLongDate(d, "yue", () => false)).toContain("2026");
    expect(formatLongDate(d, "yue", () => false)).not.toContain("December");
  });
});
