// Every language Cravio speaks, in one place. Pure data and helpers (no React, no browser APIs), so
// server functions, tests and the client all share it. `src/lib/i18n.tsx` re-exports all of it.
//
// Only he/en/ar/ru/es have every string translated ("core" languages). The others have the core UI
// (see i18n-core.ts) and fall back to English for the rest, so nothing is ever blank or undefined.

import { z } from "zod";
import { PHRASE_KEYS } from "./i18n-phrases/keys";
import { PHRASE_ROWS } from "./i18n-phrases";
import { FULL_PHRASES, fullPhrasesVersion } from "./i18n-phrases/full";

export const LANG_CODES = [
  "he", "en", "ar", "ru", "es",
  "zh", "hi", "fr", "pt", "de", "ja", "ko", "it", "tr", "nl", "pl", "uk", "fa",
  "bn", "id", "ur", "pcm", "arz", "mr", "vi", "te", "sw", "ha", "pa-PK", "tl", "ta", "yue",
] as const;

export type Lang = (typeof LANG_CODES)[number];

/** The five languages with every string translated. Copy tables must define these. */
export const CORE_LANGS = ["he", "en", "ar", "ru", "es"] as const;
export type CoreLang = (typeof CORE_LANGS)[number];

export type LangDir = "rtl" | "ltr";
export type LangMeta = {
  code: Lang;
  /** The name in the language itself. */
  label: string;
  /** The name in English, also used to tell the AI which language to answer in. */
  english: string;
  flag: string;
  dir: LangDir;
  /** BCP-47 locale for dates, numbers and speech. */
  locale: string;
};

export const LANGS: LangMeta[] = [
  { code: "he", label: "עברית", english: "Hebrew", flag: "🇮🇱", dir: "rtl", locale: "he-IL" },
  { code: "en", label: "English", english: "English", flag: "🇺🇸", dir: "ltr", locale: "en-US" },
  { code: "ar", label: "العربية", english: "Arabic", flag: "🇸🇦", dir: "rtl", locale: "ar" },
  { code: "ru", label: "Русский", english: "Russian", flag: "🇷🇺", dir: "ltr", locale: "ru-RU" },
  { code: "es", label: "Español", english: "Spanish", flag: "🇪🇸", dir: "ltr", locale: "es-ES" },
  { code: "zh", label: "中文 (普通话)", english: "Chinese (Mandarin, Simplified)", flag: "🇨🇳", dir: "ltr", locale: "zh-CN" },
  { code: "hi", label: "हिन्दी", english: "Hindi", flag: "🇮🇳", dir: "ltr", locale: "hi-IN" },
  { code: "fr", label: "Français", english: "French", flag: "🇫🇷", dir: "ltr", locale: "fr-FR" },
  { code: "pt", label: "Português", english: "Portuguese (Brazil)", flag: "🇧🇷", dir: "ltr", locale: "pt-BR" },
  { code: "de", label: "Deutsch", english: "German", flag: "🇩🇪", dir: "ltr", locale: "de-DE" },
  { code: "ja", label: "日本語", english: "Japanese", flag: "🇯🇵", dir: "ltr", locale: "ja-JP" },
  { code: "ko", label: "한국어", english: "Korean", flag: "🇰🇷", dir: "ltr", locale: "ko-KR" },
  { code: "it", label: "Italiano", english: "Italian", flag: "🇮🇹", dir: "ltr", locale: "it-IT" },
  { code: "tr", label: "Türkçe", english: "Turkish", flag: "🇹🇷", dir: "ltr", locale: "tr-TR" },
  { code: "nl", label: "Nederlands", english: "Dutch", flag: "🇳🇱", dir: "ltr", locale: "nl-NL" },
  { code: "pl", label: "Polski", english: "Polish", flag: "🇵🇱", dir: "ltr", locale: "pl-PL" },
  { code: "uk", label: "Українська", english: "Ukrainian", flag: "🇺🇦", dir: "ltr", locale: "uk-UA" },
  { code: "fa", label: "فارسی", english: "Persian (Farsi)", flag: "🇮🇷", dir: "rtl", locale: "fa-IR" },
  { code: "bn", label: "বাংলা", english: "Bengali", flag: "🇧🇩", dir: "ltr", locale: "bn-BD" },
  { code: "id", label: "Bahasa Indonesia", english: "Indonesian", flag: "🇮🇩", dir: "ltr", locale: "id-ID" },
  { code: "ur", label: "اردو", english: "Urdu", flag: "🇵🇰", dir: "rtl", locale: "ur-PK" },
  { code: "pcm", label: "Naijá (Nigerian Pidgin)", english: "Nigerian Pidgin", flag: "🇳🇬", dir: "ltr", locale: "en-NG" },
  { code: "arz", label: "مصري (Egyptian Arabic)", english: "Egyptian Arabic", flag: "🇪🇬", dir: "rtl", locale: "ar-EG" },
  { code: "mr", label: "मराठी", english: "Marathi", flag: "🇮🇳", dir: "ltr", locale: "mr-IN" },
  { code: "vi", label: "Tiếng Việt", english: "Vietnamese", flag: "🇻🇳", dir: "ltr", locale: "vi-VN" },
  { code: "te", label: "తెలుగు", english: "Telugu", flag: "🇮🇳", dir: "ltr", locale: "te-IN" },
  { code: "sw", label: "Kiswahili", english: "Swahili", flag: "🇰🇪", dir: "ltr", locale: "sw-KE" },
  { code: "ha", label: "Hausa", english: "Hausa", flag: "🇳🇬", dir: "ltr", locale: "ha-NG" },
  { code: "pa-PK", label: "پنجابی (مغربی)", english: "Western Punjabi (Shahmukhi script)", flag: "🇵🇰", dir: "rtl", locale: "pa-Arab-PK" },
  { code: "tl", label: "Tagalog (Filipino)", english: "Tagalog (Filipino)", flag: "🇵🇭", dir: "ltr", locale: "fil-PH" },
  { code: "ta", label: "தமிழ்", english: "Tamil", flag: "🇮🇳", dir: "ltr", locale: "ta-IN" },
  { code: "yue", label: "粵語 (廣東話)", english: "Cantonese (Traditional Chinese)", flag: "🇭🇰", dir: "ltr", locale: "yue-Hant-HK" },
];

export const RTL_LANGS: readonly Lang[] = ["he", "ar", "arz", "fa", "ur", "pa-PK"];

/** The language guests see until one is detected or chosen. */
export const DEFAULT_LANG: Lang = "en";

const META = new Map<string, LangMeta>(LANGS.map((l) => [l.code, l]));

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && META.has(value);
}

/** Any string to a Lang: an unknown or missing value is English. */
export function toLang(value: unknown): Lang {
  return isLang(value) ? value : DEFAULT_LANG;
}

export function langMeta(lang: string): LangMeta {
  return META.get(lang) ?? META.get(DEFAULT_LANG)!;
}

export function langDir(lang: string): LangDir {
  return (RTL_LANGS as readonly string[]).includes(lang) ? "rtl" : "ltr";
}

/** The language's English name, for telling the AI which language to write in. */
export function langName(lang: string): string {
  return langMeta(lang).english;
}

/** Server-side validation of a language code: accepts all 32. */
export const LangSchema = z.enum(LANG_CODES);

/**
 * Where a missing string is looked up next. Egyptian Arabic reads Modern Standard Arabic before
 * English; everything ends at English.
 */
const PARENT: Partial<Record<Lang, Lang>> = { arz: "ar" };

export function fallbackChain(lang: Lang): Lang[] {
  const chain: Lang[] = [lang];
  const parent = PARENT[lang];
  if (parent) chain.push(parent);
  if (lang !== "en") chain.push("en");
  return chain;
}

/** A copy table: the five core languages are required, the others optional. */
export type Localized<T> = Record<CoreLang, T> & Partial<Record<Lang, T>>;

/**
 * Turns a copy table into one with every language, filling the missing ones by `fallbackChain`
 * (so French shows English until translated, Egyptian Arabic shows Arabic). Lookups stay
 * `COPY[lang]` with no undefined.
 */
export function localized<T>(table: Localized<T>): Record<Lang, T> {
  const out = {} as Record<Lang, T>;
  const t = table as Partial<Record<Lang, T>>;
  for (const code of LANG_CODES) {
    const hit = fallbackChain(code).find((c) => t[c] !== undefined) ?? "en";
    if (hit !== "en" || code === "en") {
      out[code] = t[hit] as T;
      continue;
    }
    // A language that would show English gets the phrase translations instead. Its full map loads
    // on demand, so the result is worked out on first read and again after a language loads.
    let cache: { v: number; value: T } | null = null;
    Object.defineProperty(out, code, {
      enumerable: true,
      configurable: true,
      get() {
        const v = fullPhrasesVersion();
        if (!cache || cache.v !== v) cache = { v, value: translatePhrases(t.en as T, code) };
        return cache.value;
      },
    });
  }
  return out;
}

const PHRASE_INDEX = new Map<string, number>(PHRASE_KEYS.map((k, i) => [k, i]));

/** An English UI phrase in another language, from the shared phrase rows; undefined when missing. */
export function phrase(en: string, lang: Lang): string | undefined {
  const full = FULL_PHRASES[lang]?.[en];
  if (full) return full;
  const i = PHRASE_INDEX.get(en);
  if (i === undefined) return undefined;
  const v = PHRASE_ROWS[lang]?.[i];
  return v ? v : undefined;
}

/** A copy value with every English string that has a phrase translation swapped in. */
export function translatePhrases<T>(value: T, lang: Lang): T {
  if (!PHRASE_ROWS[lang] && !FULL_PHRASES[lang]) return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return phrase(v, lang) ?? v;
    if (typeof v === "function") return translateTemplateFn(v as (...a: unknown[]) => unknown, lang);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  return walk(value) as T;
}

/**
 * A copy function like (name) => `Hey ${name}` in another language: it is called with markers
 * ({0}, {1}…) to get its English template ("Hey {0}"), the template is translated, and the real
 * values go back in. Functions with no translated template (or that don't return text) stay as
 * they are.
 */
export function templateOf(fn: (...a: unknown[]) => unknown, argCount: number): string | null {
  try {
    const out = fn(...Array.from({ length: argCount }, (_, i) => `{${i}}`));
    return typeof out === "string" ? out : null;
  } catch {
    return null;
  }
}

function translateTemplateFn(fn: (...a: unknown[]) => unknown, lang: Lang) {
  return (...args: unknown[]) => {
    const real = fn(...args);
    if (typeof real !== "string") return real;
    if (args.some((a) => typeof a !== "string" && typeof a !== "number")) return phrase(real, lang) ?? real;
    const fill = (tpl: string) => tpl.replace(/\{(\d+)\}/g, (m, i: string) => (Number(i) < args.length ? String(args[Number(i)]) : m));
    const tpl = templateOf(fn, args.length);
    const tr = tpl ? phrase(tpl, lang) : undefined;
    // Only when the template gives the same English as the real call (no plural or other branch).
    if (tpl && tr && fill(tpl) === real) return fill(tr);
    return phrase(real, lang) ?? real;
  };
}

/** One string from a per-language entry: the language, then its fallbacks, then `key`. */
export function pick<T>(entry: Partial<Record<Lang, T>> | null | undefined, lang: Lang, key: T): T {
  if (!entry) return key;
  for (const c of fallbackChain(lang)) {
    const v = entry[c];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return key;
}

/**
 * The best supported language for the browser's preferred languages, or null. Region-specific
 * codes match exactly (pa-PK, yue, fil/tl); others by their first part (fr-CA is French). A plain
 * Egyptian locale (ar-EG) stays Modern Standard Arabic.
 */
export function detectLang(preferred: readonly string[]): Lang | null {
  for (const raw of preferred) {
    const tag = raw.toLowerCase();
    const base = tag.split("-")[0]!;
    if (tag.startsWith("pa-arab") || tag === "pa-pk" || tag === "pnb" || tag.startsWith("pnb-")) return "pa-PK";
    if (base === "yue" || tag === "zh-hk" || tag === "zh-mo") return "yue";
    if (base === "fil" || base === "tl") return "tl";
    if (base === "pcm") return "pcm";
    if (base === "arz") return "arz";
    if (base === "iw") return "he";
    if (base !== "pa" && isLang(base)) return base;
  }
  return null;
}

/** Browser speech-recognition locales to try in order (the first the browser accepts wins). */
export const SPEECH_LOCALES: Record<Lang, string[]> = Object.fromEntries(
  LANGS.map((l) => {
    const extra: Record<string, string[]> = {
      pcm: ["en-NG", "en-GB"],
      yue: ["yue-Hant-HK", "zh-HK", "zh-TW"],
      "pa-PK": ["pa-Arab-PK", "pa-PK", "ur-PK", "pa-IN"],
      arz: ["ar-EG", "ar-SA"],
      ar: ["ar-SA", "ar-EG"],
      tl: ["fil-PH", "tl-PH"],
    };
    return [l.code, extra[l.code] ?? [l.locale]];
  }),
) as Record<Lang, string[]>;

/** The main speech-recognition locale for each language (see SPEECH_LOCALES for the fallbacks). */
export const SPEECH_LANG: Record<Lang, string> = Object.fromEntries(
  LANG_CODES.map((c) => [c, SPEECH_LOCALES[c][0]!]),
) as Record<Lang, string>;

/** A `Localized<string>` in a language, with the usual fallback (never undefined). */
export function tx(entry: Localized<string>, lang: Lang): string {
  return pick(entry as Partial<Record<Lang, string>>, lang, entry.en);
}

/** localStorage key for the chosen language. */
export const LANG_STORAGE_KEY = "cravio_lang";

/**
 * Runs in <head> before anything paints: puts a saved language's `lang` and `dir` on <html>, so a
 * right-to-left reader never sees the page flip. Guests without a choice keep English / ltr.
 */
export const LANG_INIT_SCRIPT = `(function(){try{var l=localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)});var c=${JSON.stringify(LANG_CODES)};if(c.indexOf(l)<0)return;var r=${JSON.stringify(RTL_LANGS)};var h=document.documentElement;h.lang=l;h.dir=r.indexOf(l)<0?"ltr":"rtl";}catch(e){}})();`;

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Languages matching a search: by native name, English name, code or locale (accents ignored). */
/**
 * The languages offered in pickers and chosen automatically: all 32, now that every one is fully
 * translated (Egyptian Arabic uses Arabic text). Kept as its own list so a language can be held
 * back again without touching the pickers.
 */
export const PUBLIC_LANGS: readonly Lang[] = LANG_CODES;

export function isPublicLang(lang: string): boolean {
  return (PUBLIC_LANGS as readonly string[]).includes(lang);
}

/** The closest public language (Egyptian Arabic to Arabic, anything else to English). */
export function toPublicLang(lang: Lang): Lang {
  if (isPublicLang(lang)) return lang;
  return fallbackChain(lang).find((l) => isPublicLang(l)) ?? DEFAULT_LANG;
}

/** What a picker lists: the public languages, plus the current one if it isn't public (so it shows as chosen). */
export function pickerLangs(current: Lang): LangMeta[] {
  const list = LANGS.filter((l) => isPublicLang(l.code));
  if (!isPublicLang(current)) list.unshift(langMeta(current));
  return list;
}

export function filterLangs(query: string, langs: LangMeta[] = LANGS): LangMeta[] {
  const q = fold(query.trim());
  if (!q) return langs;
  return langs.filter((l) => [l.label, l.english, l.code, l.locale].some((v) => fold(v).includes(q)));
}

const HAUSA_MONTHS = ["Janairu", "Faburairu", "Maris", "Afirilu", "Mayu", "Yuni", "Yuli", "Agusta", "Satumba", "Oktoba", "Nuwamba", "Disamba"];
/** Locales some browsers can't format dates in, and what to use instead. */
const DATE_LOCALE_FALLBACK: Partial<Record<Lang, string>> = { yue: "zh-HK" };

/**
 * A long date ("December 28, 2026") in the language. Browsers without date data for a locale
 * (Chrome has none for Cantonese or Hausa) would show English, so those get a close locale or
 * the month names written out.
 */
export function formatLongDate(date: Date, lang: Lang, supported = (l: string) => Intl.DateTimeFormat.supportedLocalesOf([l]).length > 0): string {
  const locale = langMeta(lang).locale;
  const opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" };
  if (supported(locale)) return date.toLocaleDateString(locale, opts);
  if (lang === "ha") return `${date.getUTCDate()} ${HAUSA_MONTHS[date.getUTCMonth()]}, ${date.getUTCFullYear()}`;
  return date.toLocaleDateString(DATE_LOCALE_FALLBACK[lang] ?? "en-US", opts);
}
