// Full translations for the languages beyond the five core ones, keyed by English. Each language's
// file is loaded on demand (only when someone picks that language), so the app doesn't ship every
// language to every visitor. `all.ts` loads them all at once, for tests.
import type { Lang } from "../../langs";

type PhraseMap = Readonly<Record<string, string>>;

/** Languages whose every UI string is translated (beyond he/en/ar/ru/es). Egyptian Arabic uses Arabic. */
export const FULL_LANGS = [
  "fr", "de", "pt", "it", "tr",
  "zh", "hi", "ja", "ko", "nl", "pl", "uk", "fa", "bn", "id", "ur", "pcm", "mr", "vi", "te", "sw", "ha", "pa-PK", "tl", "ta", "yue",
] as const;
export type FullLang = (typeof FULL_LANGS)[number];

const LOADERS: Record<FullLang, () => Promise<Record<string, PhraseMap>>> = {
  fr: () => import("./fr"),
  de: () => import("./de"),
  pt: () => import("./pt"),
  it: () => import("./it"),
  tr: () => import("./tr"),
  zh: () => import("./zh"),
  hi: () => import("./hi"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  nl: () => import("./nl"),
  pl: () => import("./pl"),
  uk: () => import("./uk"),
  fa: () => import("./fa"),
  bn: () => import("./bn"),
  id: () => import("./id"),
  ur: () => import("./ur"),
  pcm: () => import("./pcm"),
  mr: () => import("./mr"),
  vi: () => import("./vi"),
  te: () => import("./te"),
  sw: () => import("./sw"),
  ha: () => import("./ha"),
  "pa-PK": () => import("./pa-PK"),
  tl: () => import("./tl"),
  ta: () => import("./ta"),
  yue: () => import("./yue"),
};

/** The loaded maps. Empty until a language is loaded. */
export const FULL_PHRASES: Partial<Record<Lang, PhraseMap>> = {};

let version = 0;
/** Goes up each time a language is loaded, so cached translations know to refresh. */
export const fullPhrasesVersion = () => version;

export function registerFullPhrases(lang: Lang, map: PhraseMap) {
  if (FULL_PHRASES[lang] === map) return;
  FULL_PHRASES[lang] = map;
  version++;
}

const isFull = (l: string): l is FullLang => (FULL_LANGS as readonly string[]).includes(l);
const pending = new Map<string, Promise<void>>();

/** Loads a language's translations; resolves at once for core languages or ones already loaded. */
export function loadFullPhrases(lang: Lang): Promise<void> {
  if (!isFull(lang) || FULL_PHRASES[lang]) return Promise.resolve();
  let p = pending.get(lang);
  if (!p) {
    p = LOADERS[lang]()
      .then((mod) => {
        const map = Object.values(mod).find((v) => v && typeof v === "object") as PhraseMap | undefined;
        if (map) registerFullPhrases(lang, map);
      })
      .catch(() => {
        // Offline or a failed chunk: the language shows English until the next try.
        pending.delete(lang);
      });
    pending.set(lang, p);
  }
  return p;
}
