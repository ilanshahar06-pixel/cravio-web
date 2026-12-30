// Full translations for the languages that are complete beyond the five core ones, keyed by English.
import type { Lang } from "../../langs";
import { fr } from "./fr";
import { de } from "./de";
import { pt } from "./pt";
import { it } from "./it";
import { tr } from "./tr";

/** Languages whose every UI string is translated (beyond he/en/ar/ru/es). */
export const FULL_LANGS = ["fr", "de", "pt", "it", "tr"] as const;

export const FULL_PHRASES: Partial<Record<Lang, Readonly<Record<string, string>>>> = { fr, de, pt, it, tr };
