import { z } from "zod";
import { TTS_PROVIDERS, type TtsProvider } from "./tts";

/**
 * Cravio Pod: a podcast episode described as data. The model writes the script as JSON and Cravio's
 * studio (runtime.ts) reads it aloud with the browser's speech synthesis, with a script viewer and
 * a social audiogram (waveform and word-by-word captions).
 */
export const POD_FORMATS = ["solo", "duo"] as const;
export type PodFormat = (typeof POD_FORMATS)[number];
export const POD_ASPECTS = ["9:16", "1:1", "16:9"] as const;
export type PodAspect = (typeof POD_ASPECTS)[number];

export type PodHost = { name: string; role: string; emoji: string };
export type PodLine = { host: 0 | 1; text: string };
export type PodSegment = { topic: string; lines: PodLine[] };

/** Studio voices for an episode: one stored MP3 per line, in script order ("" = not read yet). */
export type PodVoice = {
  provider: TtsProvider;
  voices: string[];
  /** podLineKey of each line, so an edited script keeps the audio of lines that did not change. */
  keys: string[];
  urls: string[];
};

export type PodSpec = {
  title: string;
  tagline: string;
  /** One emoji for the cover art. */
  cover: string;
  format: PodFormat;
  hosts: PodHost[];
  segments: PodSegment[];
  aspect: PodAspect;
  summary: string;
  voice?: PodVoice;
};

export const POD_DATA_ID = "cravio-pod-data";
export const MAX_SEGMENTS = 12;
export const MAX_LINES = 160;
const MAX_LINE_CHARS = 400;
/** Spoken words per second at normal speed, for timestamps before anything is played. */
export const WORDS_PER_SECOND = 2.5;
/** Pause between two lines, in seconds. */
export const LINE_GAP = 0.35;

const cleanText = (v: unknown, max: number, fallback = "") =>
  typeof v === "string"
    ? Array.from(v, (ch) => (ch < " " || ch === "<" || ch === ">" ? " " : ch))
        .join("")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max) || fallback
    : fallback;

function cleanEmoji(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  const m = v.trim().match(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*/u);
  return m ? m[0] : fallback;
}

const RawSpec = z
  .object({
    title: z.unknown().optional(),
    tagline: z.unknown().optional(),
    cover: z.unknown().optional(),
    format: z.unknown().optional(),
    hosts: z.array(z.unknown()).optional(),
    segments: z.array(z.unknown()).min(1),
    aspect: z.unknown().optional(),
    summary: z.unknown().optional(),
    voice: z.unknown().optional(),
  })
  .passthrough();

const DEFAULT_HOSTS: PodHost[] = [
  { name: "Noa", role: "Host", emoji: "🎙️" },
  { name: "Ari", role: "Co-host", emoji: "🎧" },
];

/** Checks and cleans an episode from the model (or from an old page). Throws if it has no lines. */
export function sanitizePodSpec(input: unknown, aspect: PodAspect = "1:1"): PodSpec {
  const raw = RawSpec.parse(input);
  const hostsRaw = (raw.hosts ?? []).slice(0, 2).map((h, i) => {
    const o = (h && typeof h === "object" ? h : {}) as Record<string, unknown>;
    return {
      name: cleanText(o.name, 30, DEFAULT_HOSTS[i].name),
      role: cleanText(o.role, 40, DEFAULT_HOSTS[i].role),
      emoji: cleanEmoji(o.emoji, DEFAULT_HOSTS[i].emoji),
    };
  });
  let format: PodFormat =
    raw.format === "solo" || raw.format === "duo"
      ? raw.format
      : hostsRaw.length >= 2
        ? "duo"
        : "solo";
  const hosts = hostsRaw.length ? hostsRaw : [DEFAULT_HOSTS[0]];
  if (format === "duo" && hosts.length < 2) hosts.push(DEFAULT_HOSTS[1]);

  let budget = MAX_LINES;
  const segments: PodSegment[] = [];
  for (const [i, s] of raw.segments.slice(0, MAX_SEGMENTS).entries()) {
    const o = (s && typeof s === "object" ? s : {}) as { topic?: unknown; lines?: unknown };
    const lines: PodLine[] = [];
    for (const l of Array.isArray(o.lines) ? o.lines : []) {
      if (budget <= 0) break;
      const lo = (l && typeof l === "object" ? l : { text: l }) as {
        host?: unknown;
        speaker?: unknown;
        text?: unknown;
      };
      const text = cleanText(lo.text, MAX_LINE_CHARS);
      if (!text) continue;
      const who = Number(lo.host ?? lo.speaker);
      lines.push({ host: format === "duo" && who === 1 ? 1 : 0, text });
      budget--;
    }
    if (lines.length) segments.push({ topic: cleanText(o.topic, 60, `#${i + 1}`), lines });
  }
  if (!segments.length) throw new Error("an episode needs at least one line");
  // A "duo" where only one host ever speaks is really a solo episode.
  if (format === "duo" && !segments.some((s) => s.lines.some((l) => l.host === 1))) format = "solo";

  return {
    title: cleanText(raw.title, 80, "Cravio Pod"),
    tagline: cleanText(raw.tagline, 140),
    cover: cleanEmoji(raw.cover, "🎙️"),
    format,
    hosts: format === "duo" ? hosts.slice(0, 2) : hosts.slice(0, 1),
    segments,
    aspect: POD_ASPECTS.includes(raw.aspect as PodAspect) ? (raw.aspect as PodAspect) : aspect,
    summary: cleanText(raw.summary, 400),
    ...withVoice(raw.voice),
  };
}

/** Where studio voice audio is stored: Cravio's public "podcast-audio" storage. */
export function isVoiceUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 600 || /[\s"'<>\\]/.test(v)) return false;
  try {
    const u = new URL(v);
    return (
      u.protocol === "https:" &&
      u.hostname.endsWith(".supabase.co") &&
      u.pathname.startsWith("/storage/v1/object/public/podcast-audio/")
    );
  } catch {
    return false;
  }
}

function withVoice(v: unknown): { voice?: PodVoice } {
  if (!v || typeof v !== "object") return {};
  const o = v as Record<string, unknown>;
  if (!TTS_PROVIDERS.includes(o.provider as TtsProvider)) return {};
  const keys = Array.isArray(o.keys) ? o.keys.slice(0, MAX_LINES) : [];
  const urls = Array.isArray(o.urls) ? o.urls.slice(0, MAX_LINES) : [];
  if (!keys.length || keys.length !== urls.length) return {};
  return {
    voice: {
      provider: o.provider as TtsProvider,
      voices: (Array.isArray(o.voices) ? o.voices : []).slice(0, 2).map((x) => cleanText(x, 60)).filter(Boolean),
      keys: keys.map((k) => (typeof k === "string" && /^[0-9a-f]{8,16}$/.test(k) ? k : "")),
      urls: urls.map((u) => (isVoiceUrl(u) ? u : "")),
    },
  };
}

/** A short stable id for one spoken line: who reads it, with which voice, and the words. */
export function podLineKey(provider: string, voice: string, text: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  const s = `${provider}|${voice}|${text}`;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

/** Every line of the episode in script order, with the voice that reads it. */
export function voicedLines(spec: Pick<PodSpec, "segments">, provider: string, voices: string[]) {
  return spec.segments.flatMap((s) =>
    s.lines.map((l) => {
      const voice = voices[l.host] ?? voices[0] ?? "";
      return { text: l.text, host: l.host, voice, key: podLineKey(provider, voice, l.text) };
    }),
  );
}

/**
 * Lines up studio voices with the current script: lines whose words and voice did not change
 * keep their audio; the rest are "" (to be read). Null when there is no studio voice.
 */
export function alignVoice(spec: Pick<PodSpec, "segments">, voice: PodVoice | undefined | null): PodVoice | null {
  if (!voice) return null;
  const known = new Map<string, string>();
  voice.keys.forEach((k, i) => {
    if (k && voice.urls[i]) known.set(k, voice.urls[i]);
  });
  const lines = voicedLines(spec, voice.provider, voice.voices);
  return { ...voice, keys: lines.map((l) => l.key), urls: lines.map((l) => known.get(l.key) ?? "") };
}

/** True when every line has studio audio. */
export function voiceReady(spec: Pick<PodSpec, "segments" | "voice">): boolean {
  const v = spec.voice;
  const total = spec.segments.reduce((n, s) => n + s.lines.length, 0);
  return !!v && v.urls.length === total && v.urls.every(Boolean);
}

/** The audiogram shape that fits the studio's canvas best. */
export function aspectForCanvas(canvas: { w: number; h: number } | null | undefined): PodAspect {
  if (!canvas) return "1:1";
  const r = canvas.w / canvas.h;
  return r < 0.8 ? "9:16" : r > 1.25 ? "16:9" : "1:1";
}

/** The number of spoken words in a line. */
export const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

export type TimedLine = {
  segment: number;
  line: number;
  host: 0 | 1;
  text: string;
  start: number;
  end: number;
};

/** When each line starts and ends, estimated from its words, at a speaking speed (1 = normal). */
export function estimateTimeline(spec: Pick<PodSpec, "segments">, speed = 1): TimedLine[] {
  const wps = WORDS_PER_SECOND * Math.max(0.25, speed);
  const out: TimedLine[] = [];
  let t = 0;
  spec.segments.forEach((s, si) =>
    s.lines.forEach((l, li) => {
      const d = Math.max(0.8, wordCount(l.text) / wps);
      out.push({ segment: si, line: li, host: l.host, text: l.text, start: t, end: t + d });
      t += d + LINE_GAP;
    }),
  );
  return out;
}

const srtTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** Subtitles for the episode (SubRip), with the speaker's name when two hosts talk. */
export function toSrt(spec: Pick<PodSpec, "segments" | "hosts" | "format">, speed = 1): string {
  return estimateTimeline(spec, speed)
    .map((l, i) => {
      const who = spec.format === "duo" ? `${spec.hosts[l.host]?.name ?? ""}: ` : "";
      return `${i + 1}\n${srtTime(l.start)} --> ${srtTime(l.end)}\n${who}${l.text}\n`;
    })
    .join("\n");
}

/** "m:ss". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The episode stored in a Cravio Pod page, or null when the code is not one. */
export function readPodSpec(html: string | null | undefined): PodSpec | null {
  if (!html || !html.includes(POD_DATA_ID)) return null;
  const m = html.match(new RegExp(`<script[^>]+id="${POD_DATA_ID}"[^>]*>([\\s\\S]*?)</script>`));
  if (!m?.[1]) return null;
  try {
    const data = JSON.parse(m[1]) as { episode?: unknown };
    return sanitizePodSpec(data.episode);
  } catch {
    return null;
  }
}
