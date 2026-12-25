import { isPrintRequest } from "./print3d/spec";
import type { Lang, Localized } from "@/lib/langs";

/** The creation engines a person can pick above the prompt. Shared by the browser and the server. */
export const ENGINE_IDS = ["auto", "apps", "music", "video", "slides", "3d", "podcast"] as const;
export type EngineId = (typeof ENGINE_IDS)[number];
/** What a build actually runs as, once "auto" is resolved. */
export type ResolvedEngine = Exclude<EngineId, "auto">;


export const ENGINE_LABELS: Record<EngineId, { emoji: string } & Localized<string>> = {
  auto: { emoji: "✨", he: "אוטומטי", en: "Auto", ar: "تلقائي", ru: "Авто", es: "Automático" },
  apps: {
    emoji: "📱",
    he: "אפליקציות ומשחקים",
    en: "Apps & games",
    ar: "تطبيقات وألعاب",
    ru: "Приложения и игры",
    es: "Apps y juegos",
  },
  music: { emoji: "🎵", he: "מוזיקה", en: "Music", ar: "موسيقى", ru: "Музыка", es: "Música" },
  video: { emoji: "🎬", he: "סרטונים", en: "Video", ar: "فيديو", ru: "Видео", es: "Vídeo" },
  slides: {
    emoji: "📊",
    he: "מצגות",
    en: "Slides",
    ar: "عروض تقديمية",
    ru: "Презентации",
    es: "Presentaciones",
  },
  "3d": { emoji: "🖨️", he: "תלת-ממד", en: "3D", ar: "ثلاثي الأبعاد", ru: "3D", es: "3D" },
  podcast: {
    emoji: "🎙️",
    he: "פודקאסט",
    en: "Podcast",
    ar: "بودكاست",
    ru: "Подкаст",
    es: "Pódcast",
  },
};

export function isEngineId(value: unknown): value is EngineId {
  return typeof value === "string" && (ENGINE_IDS as readonly string[]).includes(value);
}

const MUSIC_WORDS = [
  // Hebrew (also matched with a one-letter prefix such as ה/ל/ו/ב/ש)
  "שיר",
  "שירים",
  "מוזיקה",
  "ביט",
  "ביטים",
  "סאונד",
  "מנגינה",
  "פסקול",
  "לחן",
  // English
  "song",
  "songs",
  "music",
  "beat",
  "beats",
  "track",
  "tracks",
  "soundtrack",
  "melody",
  "tune",
  // Arabic, Russian, Spanish
  "أغنية",
  "اغنية",
  "موسيقى",
  "إيقاع",
  "песня",
  "песню",
  "музыка",
  "музыку",
  "бит",
  "трек",
  "canción",
  "cancion",
  "música",
  "musica",
  "ritmo",
  "pista",
  "melodía",
];
/** Words that only ever mean music, even next to "game" ("a soundtrack for my game"). */
const STRONG_MUSIC = ["פסקול", "soundtrack", "שיר", "song", "песня", "песню", "canción", "أغنية"];
const APP_WORDS = [
  "משחק",
  "אפליקציה",
  "אפליקציית",
  "אתר",
  "מערכת",
  "לוח",
  "game",
  "app",
  "website",
  "site",
  "dashboard",
  "لعبة",
  "تطبيق",
  "игра",
  "игру",
  "приложение",
  "juego",
  "aplicación",
];
/** Words that always mean a presentation. */
const SLIDES_WORDS = [
  "מצגת",
  "מצגות",
  "שקפים",
  "שקופיות",
  "שקופית",
  "تقديمي",
  "شرائح",
  "слайды",
  "слайдов",
  "presentation",
  "slideshow",
  "презентация",
  "презентацию",
  "presentación",
  "diapositivas",
];
/** Words that mean a presentation only when nothing points to an app ("a card game with a deck"). */
const WEAK_SLIDES_WORDS = ["slides", "slide", "deck", "pitch", "keynote"];
/** Words that always mean a podcast. */
const PODCAST_WORDS = [
  "פודקאסט",
  "פודקסט",
  "אודיוגרם",
  "podcast",
  "podcasts",
  "audiogram",
  "بودكاست",
  "подкаст",
  "аудиограмма",
  "pódcast",
  "audiograma",
];
/** Words that mean a podcast only when nothing points to an app or a song ("a chat app", "an interview song"). */
const WEAK_PODCAST_WORDS = [
  "פרק",
  "שיחה",
  "ראיון",
  "episode",
  "interview",
  "حلقة",
  "مقابلة",
  "выпуск",
  "эпизод",
  "интервью",
  "episodio",
  "entrevista",
];

/** Words for 3D in general (a scene, a model to look at): 3D unless the request is an app or a song. */
const THREE_D_WORDS = ["3d", "lowpoly", "poly", "תלת", "ממד", "מימד", "ثلاثي", "трёхмерный", "трехмерная", "трёхмерная", "3д"];

const HEBREW_PREFIX = /^[והלבשמכ]{1,2}(?=[֐-׿]{2})/;

/** The words of a prompt, lowercased, each also without a Hebrew one-letter prefix. */
function words(prompt: string): Set<string> {
  const out = new Set<string>();
  for (const raw of prompt.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (!raw) continue;
    out.add(raw);
    const bare = raw.replace(HEBREW_PREFIX, "");
    if (bare !== raw) out.add(bare);
    // A single prefix letter too ("וביט" → "ביט", "השיר" → "שיר").
    if (/^[והלבשמכ][֐-׿]{2,}$/.test(raw)) out.add(raw.slice(1));
  }
  return out;
}

const hits = (set: Set<string>, list: string[]) => list.filter((w) => set.has(w)).length;

/** Guesses the engine from what the person wrote. Anything unclear is an app or game. */
export function detectEngine(prompt: string): ResolvedEngine {
  const set = words(prompt);
  const app = hits(set, APP_WORDS);
  const music = hits(set, MUSIC_WORDS);
  if (hits(set, PODCAST_WORDS) > 0) return "podcast";
  if (hits(set, SLIDES_WORDS) > 0 || (hits(set, WEAK_SLIDES_WORDS) > 0 && app === 0))
    return "slides";
  if (hits(set, WEAK_PODCAST_WORDS) > 0 && app === 0 && music === 0) return "podcast";
  // Something to 3D print (a keychain, a phone stand, an STL), or 3D in general.
  if (app === 0 && music === 0 && (isPrintRequest(prompt) || hits(set, THREE_D_WORDS) > 0)) return "3d";
  if (music > 0 && (app === 0 || hits(set, STRONG_MUSIC) > 0)) return "music";
  return "apps";
}

/** The engine a build runs with: an explicit choice, or the detected one for "auto". */
export function resolveEngine(selected: EngineId | undefined, prompt: string): ResolvedEngine {
  if (!selected || selected === "auto") return detectEngine(prompt);
  return selected;
}
