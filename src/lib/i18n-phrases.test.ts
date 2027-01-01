import { describe, expect, it } from "vitest";
import { CORE_LANGS, LANG_CODES, RTL_LANGS, localized, phrase, translatePhrases } from "@/lib/langs";
import { PHRASE_KEYS } from "@/lib/i18n-phrases/keys";
import { PHRASE_ROWS } from "@/lib/i18n-phrases";
import { HEADER_COPY } from "@/components/AppHeader";
import { HOME_COPY_TABLE } from "@/components/CravioHome";
import { AUTH_COPY } from "@/lib/auth/copy";
import { ARCADE_COPY } from "@/lib/arcade-catalog";
import { SMART_SEARCH_COPY } from "@/lib/arcade/smart-search";
import { VOICE_COPY } from "@/lib/voice/copy";
import { MIC_COPY } from "@/lib/voice/mic";
import { LIVE_EXTRA_COPY } from "@/lib/voice/camera";
import { TOOLS_COPY } from "@/lib/tools/copy";
import { ALIVE_COPY } from "@/lib/tools/make-alive";
import { IMPORT_COPY } from "@/lib/project-import";
import { WEB_SEARCH_COPY } from "@/lib/web-search";
import { SETTINGS_COPY } from "@/components/settings/settings-copy";
import { COOKIE_COPY } from "@/components/CookieBanner";

const TABLES: Record<string, Record<string, unknown>> = {
  HEADER_COPY, HOME_COPY_TABLE, AUTH_COPY, ARCADE_COPY, SMART_SEARCH_COPY, VOICE_COPY, MIC_COPY,
  LIVE_EXTRA_COPY, TOOLS_COPY, ALIVE_COPY, IMPORT_COPY, WEB_SEARCH_COPY, SETTINGS_COPY, COOKIE_COPY,
};
/** The tables whose every English phrase is translated into all 32 languages. */
const FULL = ["HEADER_COPY", "HOME_COPY_TABLE", "AUTH_COPY", "ARCADE_COPY", "SMART_SEARCH_COPY", "VOICE_COPY", "MIC_COPY", "LIVE_EXTRA_COPY", "IMPORT_COPY", "WEB_SEARCH_COPY", "COOKIE_COPY"];

/** Every string leaf, by dotted path. */
function leaves(v: unknown, path = "", out: Record<string, string> = {}): Record<string, string> {
  if (typeof v === "string") out[path] = v;
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out);
  return out;
}
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
/** Text that needs no translation: brand names, emoji, punctuation, codes. */
const neutral = (s: string) => s === "OK" || !/[A-Za-z]{2}/.test(s.replace(/Cravio( Pro| Live| Arcade)?|1v1|👑/g, ""));

describe("phrase rows", () => {
  it("cover all 26 extra languages except Egyptian Arabic (which falls back to Arabic)", () => {
    const extra = LANG_CODES.filter((l) => !(CORE_LANGS as readonly string[]).includes(l) && l !== "arz");
    expect(Object.keys(PHRASE_ROWS).sort()).toEqual([...extra].sort());
  });

  it("are aligned with the keys, non-empty, and keep placeholders and the brand", () => {
    for (const [lang, row] of Object.entries(PHRASE_ROWS)) {
      expect(row, lang).toHaveLength(PHRASE_KEYS.length);
      row!.forEach((v, i) => {
        const k = PHRASE_KEYS[i]!;
        expect(v.trim(), `${lang} #${i}`).not.toBe("");
        expect(placeholders(v), `${lang} #${i}`).toEqual(placeholders(k));
        if (k.includes("Cravio")) expect(v, `${lang} #${i}`).toContain("Cravio");
      });
    }
  });

  it("phrase() and translatePhrases() look up by English text and leave the rest alone", () => {
    expect(phrase("Settings", "fr")).toBe("Paramètres");
    expect(phrase("Settings", "en")).toBeUndefined();
    expect(phrase("not a known phrase", "de")).toBeUndefined();
    const fn = () => "x";
    const out = translatePhrases({ a: "Close", b: ["Back", "zzz"], c: fn, d: 3 }, "ja");
    expect({ ...out, c: undefined }).toEqual({ a: "閉じる", b: ["戻る", "zzz"], c: undefined, d: 3 });
    // Functions are wrapped so their English template can be translated; unknown text stays.
    expect(out.c()).toBe("x");
  });

  it("localized() keeps explicit translations and uses phrases only where English would show", () => {
    const t = localized({ he: { x: "סגור" }, en: { x: "Close" }, ar: { x: "إغلاق" }, ru: { x: "Закрыть" }, es: { x: "Cerrar" }, de: { x: "Zu" } });
    expect(t.de.x).toBe("Zu");
    expect(t.fr.x).toBe("Fermer");
    expect(t.arz.x).toBe("إغلاق");
    expect(t.en.x).toBe("Close");
  });
});

describe("core copy tables", () => {
  for (const [name, table] of Object.entries(TABLES)) {
    it(`${name}: same keys in he/en/ar/ru/es, translated, and no empty strings in any language`, () => {
      const en = leaves(table.en);
      for (const lang of CORE_LANGS) {
        const l = leaves(table[lang]);
        expect(Object.keys(l).sort(), `${name}.${lang}`).toEqual(Object.keys(en).sort());
        if (lang === "en") continue;
        for (const [k, v] of Object.entries(l)) {
          if (!neutral(en[k]!) && !isLoanword(en[k]!, lang)) expect(v, `${name}.${lang}.${k}`).not.toBe(en[k]);
        }
      }
      for (const lang of LANG_CODES) {
        expect(table[lang], `${name}.${lang}`).toBeTruthy();
        for (const [k, v] of Object.entries(leaves(table[lang]))) expect(v.trim(), `${name}.${lang}.${k}`).not.toBe("");
      }
    });
  }

  for (const name of FULL) {
    it(`${name}: no untranslated English left in any of the 32 languages`, () => {
      const en = leaves(TABLES[name]!.en);
      for (const lang of LANG_CODES) {
        if (lang === "en") continue;
        const leftover = Object.entries(leaves(TABLES[name]![lang]))
          .filter(([k, v]) => v === en[k] && !neutral(v) && !isLoanword(v, lang))
          .map(([k]) => k);
        expect(leftover, `${name}.${lang}`).toEqual([]);
      }
    });
  }

  it("RTL languages are unchanged", () => {
    expect([...RTL_LANGS].sort()).toEqual(["ar", "arz", "fa", "he", "pa-PK", "ur"]);
  });
});

/** Words a core language really uses as in English. */
const CORE_LOANWORDS: Record<string, string[]> = { es: ["Arcade", "Combo"] };

/** A word the phrase row deliberately keeps as in English (e.g. "Arcade"), so it may equal the English. */
function isLoanword(en: string, lang: string): boolean {
  if (CORE_LOANWORDS[lang]?.includes(en)) return true;
  const i = PHRASE_KEYS.indexOf(en);
  return i >= 0 && PHRASE_ROWS[lang as keyof typeof PHRASE_ROWS]?.[i] === en;
}
