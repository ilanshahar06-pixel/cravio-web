// Studios: the kind of creation a project is (app, song, video, slides, 3D, podcast),
// plus the Canva-style presets the "new creation" window offers.
import { PRINT_DATA_ID } from "./print3d/spec";
import type { ResolvedEngine } from "./engines";
import { BEAT_DATA_ID } from "./beat/spec";
import { SLIDES_DATA_ID } from "./slides/spec";
import { POD_DATA_ID } from "./podcast/spec";
import type { Lang } from "@/lib/langs";

export type { Lang } from "@/lib/langs";
/** A string in every core language (the others fall back to English when read with `pick`). */
import type { Localized } from "@/lib/langs";
import { tx } from "@/lib/langs";
type Text = Localized<string>;

export const STUDIO_IDS = ["apps", "music", "video", "slides", "3d", "podcast"] as const;
export type StudioId = (typeof STUDIO_IDS)[number];

export type Canvas = { w: number; h: number };

export const CANVAS_MIN = 64;
export const CANVAS_MAX = 8192;

export function isStudioId(v: unknown): v is StudioId {
  return typeof v === "string" && (STUDIO_IDS as readonly string[]).includes(v);
}

/** A width × height, or null when either side is missing or out of range. */
export function cleanCanvas(v: unknown): Canvas | null {
  if (!v || typeof v !== "object") return null;
  const { w, h } = v as { w?: unknown; h?: unknown };
  if (typeof w !== "number" || typeof h !== "number") return null;
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
  const W = Math.round(w);
  const H = Math.round(h);
  if (W < CANVAS_MIN || H < CANVAS_MIN || W > CANVAS_MAX || H > CANVAS_MAX) return null;
  return { w: W, h: H };
}

export const STUDIO_LABELS: Record<StudioId, { emoji: string } & Text> = {
  apps: {
    emoji: "📱",
    he: "אפליקציה / משחק",
    en: "App / Game",
    ar: "تطبيق / لعبة",
    ru: "Приложение / игра",
    es: "App / Juego",
  },
  music: { emoji: "🎵", he: "מוזיקה", en: "Music", ar: "موسيقى", ru: "Музыка", es: "Música" },
  video: { emoji: "🎬", he: "סרטון", en: "Video", ar: "فيديو", ru: "Видео", es: "Vídeo" },
  slides: {
    emoji: "📊",
    he: "מצגת",
    en: "Presentation",
    ar: "عرض تقديمي",
    ru: "Презентация",
    es: "Presentación",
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

/** The build engine that makes each studio's creations. */
export function studioEngine(studio: StudioId): ResolvedEngine {
  return studio;
}

/** A studio guess from the engine that built a creation, or from its code. */
export function detectStudio(code: string | null | undefined): StudioId {
  const c = code ?? "";
  if (!c) return "apps";
  if (c.includes(BEAT_DATA_ID)) return "music";
  if (c.includes(SLIDES_DATA_ID)) return "slides";
  if (c.includes(POD_DATA_ID)) return "podcast";
  if (c.includes(PRINT_DATA_ID)) return "3d";
  if (c.includes("__cravioVideo")) return "video";
  if (c.includes("__cravioSlides")) return "slides";
  return "apps";
}

export type CategoryId =
  | "foryou"
  | "video"
  | "apps"
  | "music"
  | "slides"
  | "podcast"
  | "3d"
  | "custom";

export const CATEGORIES: { id: CategoryId; emoji: string; label: Text }[] = [
  {
    id: "foryou",
    emoji: "🌟",
    label: { he: "בשבילך", en: "For you", ar: "لك", ru: "Для вас", es: "Para ti" },
  },
  {
    id: "video",
    emoji: "🎬",
    label: { he: "סרטונים", en: "Videos", ar: "فيديوهات", ru: "Видео", es: "Vídeos" },
  },
  {
    id: "apps",
    emoji: "📱",
    label: {
      he: "אפליקציות ומשחקים",
      en: "Apps & games",
      ar: "تطبيقات وألعاب",
      ru: "Приложения и игры",
      es: "Apps y juegos",
    },
  },
  {
    id: "music",
    emoji: "🎵",
    label: { he: "מוזיקה", en: "Music", ar: "موسيقى", ru: "Музыка", es: "Música" },
  },
  {
    id: "slides",
    emoji: "📊",
    label: {
      he: "מצגות",
      en: "Presentations",
      ar: "عروض تقديمية",
      ru: "Презентации",
      es: "Presentaciones",
    },
  },
  {
    id: "podcast",
    emoji: "🎙️",
    label: { he: "פודקאסט", en: "Podcast", ar: "بودكاست", ru: "Подкаст", es: "Pódcast" },
  },
  {
    id: "3d",
    emoji: "🖨️",
    label: { he: "תלת-ממד", en: "3D", ar: "ثلاثي الأبعاد", ru: "3D", es: "3D" },
  },
  {
    id: "custom",
    emoji: "📐",
    label: {
      he: "מידה מותאמת אישית",
      en: "Custom size",
      ar: "مقاس مخصص",
      ru: "Свой размер",
      es: "Tamaño personalizado",
    },
  },
];

export type Preset = {
  id: string;
  category: Exclude<CategoryId, "foryou" | "custom">;
  studio: StudioId;
  emoji: string;
  /** Tailwind gradient for the neon icon tile. */
  accent: string;
  canvas?: Canvas;
  /** Shown instead of a pixel size, e.g. "Responsive" or "STL". */
  tag?: Text;
  name: Text;
  /** What the AI should make, in English, used as the first line of the build request. */
  brief: string;
};

const RESPONSIVE: Text = {
  he: "רספונסיבי",
  en: "Responsive",
  ar: "متجاوب",
  ru: "Адаптивный",
  es: "Adaptable",
};

export const PRESETS: Preset[] = [
  {
    id: "video-16x9",
    category: "video",
    studio: "video",
    emoji: "🎬",
    accent: "from-rose-500 to-fuchsia-600",
    canvas: { w: 1920, h: 1080 },
    name: {
      he: "סרטון 16:9",
      en: "Video 16:9",
      ar: "فيديو 16:9",
      ru: "Видео 16:9",
      es: "Vídeo 16:9",
    },
    brief: "A landscape 16:9 video",
  },
  {
    id: "video-reels",
    category: "video",
    studio: "video",
    emoji: "📲",
    accent: "from-pink-500 to-orange-500",
    canvas: { w: 1080, h: 1920 },
    name: {
      he: "ריל / סטורי 9:16",
      en: "Reels / Story 9:16",
      ar: "ريلز / ستوري 9:16",
      ru: "Reels / Stories 9:16",
      es: "Reels / Historia 9:16",
    },
    brief: "A vertical 9:16 reel",
  },
  {
    id: "video-square",
    category: "video",
    studio: "video",
    emoji: "⏹️",
    accent: "from-fuchsia-500 to-purple-600",
    canvas: { w: 1080, h: 1080 },
    name: {
      he: "סרטון ריבועי 1:1",
      en: "Square video 1:1",
      ar: "فيديو مربع 1:1",
      ru: "Квадратное видео 1:1",
      es: "Vídeo cuadrado 1:1",
    },
    brief: "A square 1:1 social video",
  },

  {
    id: "app-web",
    category: "apps",
    studio: "apps",
    emoji: "💻",
    accent: "from-violet-500 to-indigo-600",
    tag: RESPONSIVE,
    name: {
      he: "אפליקציית ווב",
      en: "Web app",
      ar: "تطبيق ويب",
      ru: "Веб-приложение",
      es: "App web",
    },
    brief: "A responsive web app",
  },
  {
    id: "game-mobile",
    category: "apps",
    studio: "apps",
    emoji: "🎮",
    accent: "from-emerald-500 to-cyan-600",
    canvas: { w: 1080, h: 1920 },
    name: {
      he: "משחק מובייל 9:16",
      en: "Mobile game 9:16",
      ar: "لعبة جوال 9:16",
      ru: "Мобильная игра 9:16",
      es: "Juego móvil 9:16",
    },
    brief: "A vertical 9:16 mobile game with touch controls",
  },
  {
    id: "game-arcade",
    category: "apps",
    studio: "apps",
    emoji: "👾",
    accent: "from-amber-500 to-pink-600",
    canvas: { w: 1024, h: 768 },
    name: {
      he: "ארקייד רטרו 4:3",
      en: "Retro arcade 4:3",
      ar: "أركيد كلاسيكي 4:3",
      ru: "Ретро-аркада 4:3",
      es: "Arcade retro 4:3",
    },
    brief: "A 4:3 retro arcade game with pixel-art style",
  },

  {
    id: "music-track",
    category: "music",
    studio: "music",
    emoji: "🎵",
    accent: "from-purple-500 to-pink-600",
    tag: {
      he: "שיר מלא",
      en: "Full track",
      ar: "أغنية كاملة",
      ru: "Полный трек",
      es: "Pista completa",
    },
    name: {
      he: "שיר מלא",
      en: "Full track",
      ar: "أغنية كاملة",
      ru: "Полный трек",
      es: "Canción completa",
    },
    brief: "A full song with verse and chorus",
  },
  {
    id: "music-lofi",
    category: "music",
    studio: "music",
    emoji: "🎧",
    accent: "from-sky-500 to-violet-600",
    tag: { he: "ביט", en: "Beat", ar: "إيقاع", ru: "Бит", es: "Beat" },
    name: {
      he: "ביט לו-פיי",
      en: "Lo-Fi beat",
      ar: "إيقاع لو-فاي",
      ru: "Lo-Fi бит",
      es: "Beat lo-fi",
    },
    brief: "A chill lo-fi beat",
  },
  {
    id: "music-bgm",
    category: "music",
    studio: "music",
    emoji: "🔊",
    accent: "from-teal-500 to-emerald-600",
    tag: {
      he: "BGM ואפקטים",
      en: "BGM & SFX",
      ar: "موسيقى ومؤثرات",
      ru: "Фон и эффекты",
      es: "BGM y SFX",
    },
    name: {
      he: "מוזיקת רקע ואפקטים",
      en: "BGM & sound effects",
      ar: "موسيقى خلفية ومؤثرات",
      ru: "Фоновая музыка и эффекты",
      es: "Música de fondo y efectos",
    },
    brief: "Looping background music and sound effects for a game",
  },

  {
    id: "slides-16x9",
    category: "slides",
    studio: "slides",
    emoji: "📊",
    accent: "from-orange-500 to-rose-600",
    canvas: { w: 1920, h: 1080 },
    name: {
      he: "מצגת 16:9",
      en: "Presentation 16:9",
      ar: "عرض تقديمي 16:9",
      ru: "Презентация 16:9",
      es: "Presentación 16:9",
    },
    brief: "A 16:9 presentation",
  },
  {
    id: "slides-pitch",
    category: "slides",
    studio: "slides",
    emoji: "🚀",
    accent: "from-indigo-500 to-fuchsia-600",
    canvas: { w: 1920, h: 1080 },
    name: {
      he: "מצגת משקיעים",
      en: "Pitch deck",
      ar: "عرض للمستثمرين",
      ru: "Питч-дек",
      es: "Pitch deck",
    },
    brief: "A startup pitch deck (problem, solution, market, traction, team, ask)",
  },
  {
    id: "slides-mobile",
    category: "slides",
    studio: "slides",
    emoji: "📱",
    accent: "from-cyan-500 to-blue-600",
    canvas: { w: 1080, h: 1920 },
    name: {
      he: "שקפים למובייל",
      en: "Mobile slides",
      ar: "شرائح للجوال",
      ru: "Слайды для телефона",
      es: "Diapositivas móviles",
    },
    brief: "Vertical 9:16 slides for phones",
  },
  {
    id: "slides-3",
    category: "slides",
    studio: "slides",
    emoji: "⚡",
    accent: "from-amber-500 to-orange-600",
    canvas: { w: 1920, h: 1080 },
    name: { he: "מצגת קצרה · 3 שקופיות", en: "Quick deck · 3 slides", ar: "عرض سريع · 3 شرائح", ru: "Короткая · 3 слайда", es: "Breve · 3 diapositivas" },
    brief: "A 3-slide interactive presentation (3 slides)",
  },
  {
    id: "slides-5",
    category: "slides",
    studio: "slides",
    emoji: "📊",
    accent: "from-orange-500 to-pink-600",
    canvas: { w: 1920, h: 1080 },
    name: { he: "מצגת · 5 שקופיות", en: "Deck · 5 slides", ar: "عرض · 5 شرائح", ru: "Презентация · 5 слайдов", es: "Presentación · 5 diapositivas" },
    brief: "A 5-slide interactive presentation (5 slides)",
  },
  {
    id: "slides-10",
    category: "slides",
    studio: "slides",
    emoji: "🎤",
    accent: "from-fuchsia-500 to-purple-600",
    canvas: { w: 1920, h: 1080 },
    name: { he: "הרצאה · 10 שקופיות", en: "Talk · 10 slides", ar: "محاضرة · 10 شرائح", ru: "Доклад · 10 слайдов", es: "Charla · 10 diapositivas" },
    brief: "A 10-slide interactive presentation (10 slides)",
  },
  {
    id: "slides-15",
    category: "slides",
    studio: "slides",
    emoji: "🏟️",
    accent: "from-violet-500 to-indigo-600",
    canvas: { w: 1920, h: 1080 },
    name: { he: "כנס · 15 שקופיות", en: "Keynote · 15 slides", ar: "كلمة رئيسية · 15 شريحة", ru: "Кейноут · 15 слайдов", es: "Keynote · 15 diapositivas" },
    brief: "A 15-slide interactive presentation (15 slides)",
  },

  {
    id: "podcast-episode",
    category: "podcast",
    studio: "podcast",
    emoji: "🎙️",
    accent: "from-amber-500 to-red-600",
    canvas: { w: 3000, h: 3000 },
    name: {
      he: "פרק + עטיפה",
      en: "Episode + cover",
      ar: "حلقة + غلاف",
      ru: "Выпуск + обложка",
      es: "Episodio + portada",
    },
    brief: "A podcast episode page with a 3000×3000 square cover art",
  },
  {
    id: "podcast-solo",
    category: "podcast",
    studio: "podcast",
    emoji: "👤",
    accent: "from-violet-500 to-fuchsia-600",
    canvas: { w: 1080, h: 1920 },
    name: {
      he: "מגיש יחיד · צלילה לעומק",
      en: "Solo host · deep dive",
      ar: "مقدم واحد · تعمق",
      ru: "Один ведущий · разбор",
      es: "Un presentador · a fondo",
    },
    brief: "A solo deep-dive podcast episode with a single host, and a 9:16 audiogram for Reels",
  },
  {
    id: "podcast-duo",
    category: "podcast",
    studio: "podcast",
    emoji: "👥",
    accent: "from-cyan-500 to-violet-600",
    canvas: { w: 1920, h: 1080 },
    name: {
      he: "שני מגישים · שיחה דינמית",
      en: "Two co-hosts · banter",
      ar: "مقدمان · حوار حيوي",
      ru: "Два ведущих · диалог",
      es: "Dos presentadores · charla",
    },
    brief: "A podcast episode with two co-hosts in dynamic banter, and a 16:9 audiogram for YouTube",
  },
  {
    id: "podcast-audiogram",
    category: "podcast",
    studio: "podcast",
    emoji: "〰️",
    accent: "from-rose-500 to-amber-500",
    canvas: { w: 1080, h: 1080 },
    name: {
      he: "אודיוגרם וידאו",
      en: "Video audiogram",
      ar: "أوديوجرام فيديو",
      ru: "Видео-аудиограмма",
      es: "Audiograma en vídeo",
    },
    brief: "A podcast episode with a square 1:1 social audiogram (animated waveform and word-by-word captions)",
  },

  {
    id: "3d-stl",
    category: "3d",
    studio: "3d",
    emoji: "🖨️",
    accent: "from-lime-500 to-emerald-600",
    tag: {
      he: "STL להדפסה",
      en: "Print-ready STL",
      ar: "STL للطباعة",
      ru: "STL для печати",
      es: "STL para imprimir",
    },
    name: {
      he: "מודל להדפסה",
      en: "Printable model",
      ar: "نموذج للطباعة",
      ru: "Модель для печати",
      es: "Modelo imprimible",
    },
    brief: "A print-ready 3D model for 3D printing, with STL export",
  },
  {
    id: "3d-lowpoly",
    category: "3d",
    studio: "3d",
    emoji: "🔺",
    accent: "from-cyan-500 to-violet-600",
    tag: { he: "Low-Poly", en: "Low-Poly", ar: "Low-Poly", ru: "Low-Poly", es: "Low-Poly" },
    name: {
      he: "סצנת Low-Poly",
      en: "Low-poly scene",
      ar: "مشهد Low-Poly",
      ru: "Low-poly сцена",
      es: "Escena low-poly",
    },
    brief: "A low-poly 3D scene",
  },
  {
    id: "3d-asset",
    category: "3d",
    studio: "3d",
    emoji: "🧊",
    accent: "from-blue-500 to-purple-600",
    tag: {
      he: "נכס תלת-ממד",
      en: "3D asset",
      ar: "أصل ثلاثي الأبعاد",
      ru: "3D-ассет",
      es: "Recurso 3D",
    },
    name: {
      he: "נכס תלת-ממד",
      en: "3D asset",
      ar: "أصل ثلاثي الأبعاد",
      ru: "3D-ассет",
      es: "Recurso 3D",
    },
    brief: "A 3D game asset with an orbit viewer and GLB/STL export",
  },
];

export const RECOMMENDED_PRESETS = [
  "app-web",
  "video-reels",
  "music-track",
  "slides-16x9",
  "game-mobile",
  "3d-lowpoly",
];

export function presetById(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** "1920 × 1080 px" in the person's language, or the preset's tag. */
export function presetSize(p: Pick<Preset, "canvas" | "tag">, lang: Lang): string {
  if (p.canvas) return canvasLabel(p.canvas, lang);
  return p.tag ? tx(p.tag, lang) : "";
}

const PX: Text = { he: "פיקסלים", en: "px", ar: "بكسل", ru: "пикс.", es: "px" };
export function canvasLabel(c: Canvas, lang: Lang): string {
  return `${c.w} × ${c.h} ${tx(PX, lang)}`;
}

/** The unit after a pixel size ("px", "פיקסלים"...). */
export function pixelUnit(lang: Lang): string {
  return tx(PX, lang);
}

/** Presets whose name (any language), category or brief contains the query. */
export function searchPresets(query: string): Preset[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return PRESETS.filter((p) => {
    const hay = [
      ...Object.values(p.name),
      p.brief,
      p.category,
      p.studio,
      ...Object.values(STUDIO_LABELS[p.studio]),
    ]
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
}

/** The first line of the build request a preset starts with. */
export function presetBrief(p: Preset): string {
  const size = p.canvas ? ` (${p.canvas.w}×${p.canvas.h})` : "";
  return `${p.brief}${size}`;
}

/** The line added to the builder's system prompt when a creation has a fixed canvas. */
export function canvasPrompt(c: Canvas | null | undefined): string {
  const canvas = cleanCanvas(c);
  if (!canvas) return "";
  const g = gcd(canvas.w, canvas.h);
  return `\n\nCANVAS: this creation is designed for a ${canvas.w}×${canvas.h} canvas (aspect ratio ${canvas.w / g}:${canvas.h / g}). Lay the main stage out at exactly that aspect ratio, scaled to fit the window (letterboxed, centered), so it looks right at any preview size.`;
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

// ---- Local fallback: works even before the database has the studio columns. ----

export type StudioInfo = { studio: StudioId; canvas: Canvas | null };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const studioKey = (id: string) => `cravio_studio:${id}`;
const seedKey = (id: string) => `cravio_seed:${id}`;
const RECENT_KEY = "cravio_recent_presets";

function browserStore(): Store | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function saveLocalStudio(
  id: string,
  info: StudioInfo,
  store: Store | null = browserStore(),
): void {
  try {
    store?.setItem(studioKey(id), JSON.stringify(info));
  } catch {
    /* storage full or blocked */
  }
}

export function loadLocalStudio(
  id: string,
  store: Store | null = browserStore(),
): StudioInfo | null {
  try {
    const raw = store?.getItem(studioKey(id));
    if (!raw) return null;
    const v = JSON.parse(raw) as { studio?: unknown; canvas?: unknown };
    if (!isStudioId(v.studio)) return null;
    return { studio: v.studio, canvas: cleanCanvas(v.canvas) };
  } catch {
    return null;
  }
}

/** Text to put in a new creation's prompt bar once the builder opens. */
export function saveSeed(id: string, text: string, store: Store | null = browserStore()): void {
  try {
    store?.setItem(seedKey(id), text.slice(0, 500));
  } catch {
    /* ignore */
  }
}

export function takeSeed(id: string, store: Store | null = browserStore()): string | null {
  try {
    const v = store?.getItem(seedKey(id)) ?? null;
    store?.removeItem(seedKey(id));
    return v;
  } catch {
    return null;
  }
}

export function recentPresets(store: Store | null = browserStore()): string[] {
  try {
    const v = JSON.parse(store?.getItem(RECENT_KEY) ?? "[]") as unknown;
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string" && !!presetById(x)).slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

export function rememberPreset(id: string, store: Store | null = browserStore()): void {
  try {
    const next = [id, ...recentPresets(store).filter((x) => x !== id)].slice(0, 6);
    store?.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

// ---- Messages a running creation sends the builder (sanitized: the iframe is untrusted). ----

export type VideoState = {
  t: number;
  duration: number;
  playing: boolean;
  hasAudio: boolean;
  scenes: { name: string; start: number; end: number }[];
};

export type SlidesState = { index: number; count: number; titles: string[]; notes: string[] };

const num = (v: unknown, lo: number, hi: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
const str = (v: unknown, max = 80): string => (typeof v === "string" ? v.slice(0, max) : "");

export function readVideoState(v: unknown): VideoState | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const duration = num(o.duration, 0, 3600);
  if (duration <= 0) return null;
  const scenes = Array.isArray(o.scenes)
    ? o.scenes.slice(0, 100).flatMap((s) => {
        if (!s || typeof s !== "object") return [];
        const r = s as Record<string, unknown>;
        const start = num(r.start, 0, duration);
        const end = num(r.end, 0, duration);
        return end > start ? [{ name: str(r.name), start, end }] : [];
      })
    : [];
  return {
    t: num(o.t, 0, duration),
    duration,
    playing: o.playing === true,
    hasAudio: o.hasAudio === true,
    scenes,
  };
}

export function readSlidesState(v: unknown): SlidesState | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const count = Math.round(num(o.count, 0, 100));
  if (count < 1) return null;
  const list = (a: unknown, max: number) =>
    Array.from({ length: count }, (_, i) => (Array.isArray(a) ? str(a[i], max) : ""));
  return {
    index: Math.round(num(o.index, 0, count - 1)),
    count,
    titles: list(o.titles, 80),
    notes: list(o.notes, 400),
  };
}

/** "01:05.3" style timecode. */
export function timecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(1).padStart(4, "0")}`;
}
