import { z } from "zod";
import { MEDIA_LIMITS } from "../media/limits";

/** Cravio Beat: a song described as data. The player turns it into sound in the browser. */
export const BEAT_STYLES = ["synthwave", "lofi", "cyberpunk", "trap", "acoustic"] as const;
export type BeatStyle = (typeof BEAT_STYLES)[number];
export const BEAT_LEADS = ["synth", "guitar", "piano", "none"] as const;
export type BeatLead = (typeof BEAT_LEADS)[number];

export type BeatSection = {
  name: string;
  bars: number;
  chords: string[];
  /** 0 (quiet) to 1 (everything playing). */
  energy: number;
  lyrics: string[];
  /**
   * When each lyric line starts, in bars from the start of the section (0, 1.5, 3...), for the
   * karaoke highlight. Same length as lyrics, rising; missing when the lines are evenly spread.
   */
  lyricBars?: number[];
  /** A big drop: a riser before it and a heavy kick and sub bass in it. */
  drop: boolean;
};

export type BeatSpec = {
  title: string;
  genre: string;
  style: BeatStyle;
  bpm: number;
  key: string;
  lead: BeatLead;
  seed: number;
  sections: BeatSection[];
  summary: string;
};

/** Song length limits, in seconds. */
export const FREE_MAX_SECONDS = MEDIA_LIMITS.music.free.generate;
export const PRO_MAX_SECONDS = MEDIA_LIMITS.music.pro.generate;
const MIN_SECONDS = 20;
/** Versions kept inside one player (v1, v2, v3…). */
export const MAX_BEAT_VERSIONS = 5;

const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const cleanText = (v: unknown, max: number, fallback = "") =>
  typeof v === "string"
    ? Array.from(v, (ch) => (ch < " " || ch === "<" || ch === ">" ? " " : ch))
        .join("")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max) || fallback
    : fallback;

const CHORD_RE = /^([A-G])([#b]?)(maj7|maj|min7|min|m7|m|7|sus2|sus4|dim|add9|5)?$/;

/** A chord symbol the player understands, or null. "Amin" → "Am", "Cmaj" → "C". */
export function normalizeChord(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const m = raw.trim().replace(/♯/g, "#").replace(/♭/g, "b").match(CHORD_RE);
  if (!m) return null;
  const quality =
    m[3] === "min" ? "m" : m[3] === "min7" ? "m7" : m[3] === "maj" ? "" : (m[3] ?? "");
  return `${m[1]}${m[2]}${quality}`;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "F# minor" → { root: 6, minor: true }. Unknown keys become A minor. */
export function parseKey(raw: unknown): { root: number; minor: boolean; name: string } {
  const m =
    typeof raw === "string"
      ? raw.trim().match(/^([A-Ga-g])([#b♯♭]?)\s*(major|minor|maj|min|m)?$/i)
      : null;
  if (!m) return { root: 9, minor: true, name: "A minor" };
  const letter = (m[1] ?? "A").toUpperCase();
  const shift = m[2] === "#" || m[2] === "♯" ? 1 : m[2] === "b" || m[2] === "♭" ? -1 : 0;
  const root = ((NOTE_INDEX[letter] ?? 9) + shift + 12) % 12;
  const minor = !!m[3] && /^(minor|min|m)$/i.test(m[3]) && m[3] !== "M";
  return { root, minor, name: `${NOTE_NAMES[root]} ${minor ? "minor" : "major"}` };
}

/** A safe four-chord loop in the song's key, for sections the model left without chords. */
export function fallbackChords(key: string): string[] {
  const { root, minor } = parseKey(key);
  const at = (step: number, q: string) => `${NOTE_NAMES[(root + step) % 12]}${q}`;
  return minor
    ? [at(0, "m"), at(8, ""), at(3, ""), at(10, "")]
    : [at(0, ""), at(7, ""), at(9, "m"), at(5, "")];
}

export const songSeconds = (spec: Pick<BeatSpec, "bpm" | "sections">) =>
  spec.sections.reduce((sum, s) => sum + s.bars, 0) * 4 * (60 / spec.bpm);

/** Cuts a song to the plan's length (whole bars), and stretches a too-short one by repeating it. */
export function limitSongLength<T extends Pick<BeatSpec, "bpm" | "sections">>(
  spec: T,
  maxSeconds: number,
): T {
  const barSeconds = 4 * (60 / spec.bpm);
  const maxBars = Math.max(1, Math.floor(maxSeconds / barSeconds));
  const sections: BeatSection[] = [];
  let used = 0;
  for (const section of spec.sections) {
    if (used >= maxBars) break;
    const bars = Math.min(section.bars, maxBars - used);
    sections.push({ ...section, bars });
    used += bars;
  }
  const minBars = Math.ceil(MIN_SECONDS / barSeconds);
  const original = sections.slice();
  for (let i = 0; used < minBars && original.length > 0 && i < 50; i++) {
    const again = original[i % original.length]!;
    const bars = Math.min(again.bars, maxBars - used);
    if (bars <= 0) break;
    sections.push({ ...again, bars });
    used += bars;
  }
  return { ...spec, sections };
}

const RawSection = z.object({
  name: z.unknown().optional(),
  bars: z.unknown().optional(),
  chords: z.array(z.unknown()).optional(),
  energy: z.unknown().optional(),
  lyrics: z.array(z.unknown()).optional(),
  drop: z.unknown().optional(),
});
const RawSpec = z.object({
  title: z.unknown().optional(),
  genre: z.unknown().optional(),
  style: z.unknown().optional(),
  bpm: z.unknown().optional(),
  key: z.unknown().optional(),
  lead: z.unknown().optional(),
  seed: z.unknown().optional(),
  sections: z.array(RawSection).min(1).max(24),
  summary: z.unknown().optional(),
});

/** Most lyric lines in one section (a long verse with two lines a bar). */
export const MAX_SECTION_LINES = 24;

/**
 * Lyric lines from the model: plain strings, or {"text", "bar"} with the bar (from the start of
 * the section) where the line is sung. Times are kept only when every line has a sensible one.
 */
export function cleanLyrics(raw: unknown[], bars: number): { lyrics: string[]; lyricBars?: number[] } {
  const lines: { text: string; bar: number | null }[] = [];
  for (const item of raw) {
    const obj = item && typeof item === "object" ? (item as Record<string, unknown>) : null;
    const text = cleanText(obj ? (obj.text ?? obj.line) : item, 120);
    if (!text) continue;
    const at = obj ? Number(obj.bar ?? obj.at) : NaN;
    lines.push({ text, bar: Number.isFinite(at) ? Math.round(at * 4) / 4 : null });
    if (lines.length >= MAX_SECTION_LINES) break;
  }
  const lyrics = lines.map((l) => l.text);
  const times = lines.map((l) => l.bar);
  const timed =
    times.length > 0 &&
    times.every((t, i) => t !== null && t >= 0 && t < bars && (i === 0 || t > (times[i - 1] as number)));
  return timed ? { lyrics, lyricBars: times as number[] } : { lyrics };
}

/** When each line of a section starts, in bars from the section start: the given times, or evenly spread. */
export function lyricStarts(section: Pick<BeatSection, "bars" | "lyrics" | "lyricBars">): number[] {
  const n = section.lyrics.length;
  if (section.lyricBars && section.lyricBars.length === n) return section.lyricBars;
  // Evenly spread on quarter-bar steps, so two lines a bar each get their own moment.
  return section.lyrics.map((_, i) => Math.round(((i * section.bars) / n) * 4) / 4);
}

/** Checks and cleans a song spec from the model (or from an old player). Throws if it has no sections. */
export function sanitizeBeatSpec(input: unknown, maxSeconds: number): BeatSpec {
  const raw = RawSpec.parse(input);
  const key = parseKey(raw.key).name;
  const fallback = fallbackChords(key);
  const style = BEAT_STYLES.includes(raw.style as BeatStyle)
    ? (raw.style as BeatStyle)
    : "synthwave";
  const lead = BEAT_LEADS.includes(raw.lead as BeatLead) ? (raw.lead as BeatLead) : "synth";
  const sections: BeatSection[] = raw.sections.map((s, i) => {
    const chords = (s.chords ?? [])
      .map(normalizeChord)
      .filter((c): c is string => !!c)
      .slice(0, 16);
    const bars = Math.round(clampNum(s.bars, 1, 32, 8));
    const { lyrics, lyricBars } = cleanLyrics(s.lyrics ?? [], bars);
    return {
      name: cleanText(s.name, 30, `Part ${i + 1}`),
      bars,
      chords: chords.length ? chords : fallback,
      energy: Math.round(clampNum(s.energy, 0, 1, 0.6) * 100) / 100,
      lyrics,
      ...(lyricBars ? { lyricBars } : {}),
      drop: s.drop === true,
    };
  });
  const spec: BeatSpec = {
    title: cleanText(raw.title, 60, "Cravio Beat"),
    genre: cleanText(raw.genre, 40, style),
    style,
    bpm: Math.round(clampNum(raw.bpm, 60, 180, 110)),
    key,
    lead,
    seed: Math.round(clampNum(raw.seed, 1, 999_999, 7)),
    sections,
    summary: cleanText(raw.summary, 400),
  };
  return limitSongLength(spec, maxSeconds);
}

/** Pulls the JSON object out of a model answer (with or without ``` fences). */
export function parseBeatJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object");
  return JSON.parse(fenced.slice(start, end + 1));
}

export const BEAT_DATA_ID = "cravio-beat-data";

/** The versions stored in a Cravio Beat player, or null when the code is not a player. */
export function readBeatVersions(html: string | null | undefined): BeatSpec[] | null {
  if (!html || !html.includes(BEAT_DATA_ID)) return null;
  const m = html.match(new RegExp(`<script[^>]+id="${BEAT_DATA_ID}"[^>]*>([\\s\\S]*?)</script>`));
  if (!m?.[1]) return null;
  try {
    const data = JSON.parse(m[1]) as { versions?: unknown };
    if (!Array.isArray(data.versions)) return null;
    const out: BeatSpec[] = [];
    for (const v of data.versions.slice(-MAX_BEAT_VERSIONS)) {
      try {
        out.push(sanitizeBeatSpec(v, PRO_MAX_SECONDS));
      } catch {
        /* skip a broken version */
      }
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}
