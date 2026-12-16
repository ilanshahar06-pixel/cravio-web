import { lyricStarts, type BeatSpec } from "./spec";

/**
 * AI Singer: the hook that turns a Cravio Beat song (structure, rhymed lyrics, style, tempo, key)
 * into a sung vocal take with an outside provider. Server-side only: keys come from the
 * environment and never reach the page.
 *
 * - suno:  a Suno-compatible gateway (for example the open-source "suno-api"), at SUNO_API_URL,
 *          POST /api/custom_generate with the full lyric sheet and style tags. Returns clips.
 * - udio:  a Udio-compatible gateway at UDIO_API_URL, POST /generate with the same fields.
 * - bark:  Suno's open Bark model on Hugging Face (HF_API_TOKEN). Bark sings short phrases
 *          wrapped in ♪, so each sung section is its own request and comes back as audio.
 */
export const VOCAL_PROVIDERS = ["suno", "udio", "bark"] as const;
export type VocalProvider = (typeof VOCAL_PROVIDERS)[number];
export type VocalVoice = "female" | "male";

export type VocalSection = {
  tag: string;
  name: string;
  lines: string[];
  startBar: number;
  bars: number;
};
export type VocalJob = {
  title: string;
  /** Style tags the singer follows: genre, instruments, tempo, key and voice. */
  tags: string;
  /** "[Verse 1]\n…\n\n[Chorus]\n…": the standard lyric sheet music models read. */
  sheet: string;
  sections: VocalSection[];
  bpm: number;
  key: string;
  voice: VocalVoice;
};
export type VocalsConfig = { provider: VocalProvider; key: string; baseUrl: string };
export type VocalRequest = { url: string; init: RequestInit; section?: number };
export type VocalTake =
  | { kind: "clips"; clips: { id: string; audioUrl: string }[] }
  | { kind: "audio"; bytes: Uint8Array; section?: number };

export class VocalsError extends Error {
  constructor(
    public code:
      | "VOCALS_NO_PROVIDER"
      | "VOCALS_KEY_INVALID"
      | "VOCALS_RATE_LIMIT"
      | "VOCALS_FAILED"
      | "VOCALS_NO_LYRICS",
    detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

// Section names arrive in the person's language; music models expect English tags.
const TAGS: [RegExp, string][] = [
  [/pre[- ]?chorus|טרום|предприпев|pre-?estribillo|ما قبل/i, "Pre-Chorus"],
  [/chorus|hook|פזמון|רפרן|припев|estribillo|coro|لازمة|كورس|قرار/i, "Chorus"],
  [/verse|בית|куплет|estrofa|verso|مقطع|كوبليه/i, "Verse"],
  [/bridge|גשר|бридж|мост|puente|جسر/i, "Bridge"],
  [/intro|פתיחה|вступление|интро|introducción|مقدمة/i, "Intro"],
  [/outro|סיום|סוף|аутро|концовка|final|cierre|ختام|خاتمة/i, "Outro"],
  [/drop|דרופ|дроп/i, "Drop"],
];

/** The standard tag for a section name ("בית 2" → "Verse 2", "פזמון אחרון" → "Chorus"). */
export function sectionTag(name: string): string {
  const found = TAGS.find(([re]) => re.test(name));
  if (!found) return "Verse";
  const num = name.match(/\d+/)?.[0];
  return found[1] === "Verse" && num ? `Verse ${num}` : found[1];
}

const STYLE_TAGS: Record<BeatSpec["style"], string> = {
  synthwave: "synthwave, 80s retro, supersaw pads, gated drums, dreamy",
  lofi: "lo-fi chill hop, rhodes piano, vinyl crackle, laid-back, mellow",
  cyberpunk: "cyberpunk, dark electro, industrial bass, aggressive, futuristic",
  trap: "modern trap, hip-hop, 808 glide, hi-hat rolls, rap flow",
  acoustic: "acoustic pop, strummed acoustic guitar, warm, intimate, singer-songwriter",
};

/** Everything a singer needs to perform the song, from the song itself. */
export function vocalsJob(spec: BeatSpec, voice: VocalVoice = "female"): VocalJob {
  let bar = 0;
  const verseCount: Record<string, number> = {};
  const sections: VocalSection[] = spec.sections.map((s) => {
    let tag = sectionTag(s.name);
    if (tag === "Verse") {
      verseCount.v = (verseCount.v ?? 0) + 1;
      tag = `Verse ${verseCount.v}`;
    } else if (tag.startsWith("Verse ")) verseCount.v = Number(tag.slice(6));
    const out = { tag, name: s.name, lines: s.lyrics.slice(), startBar: bar, bars: s.bars };
    bar += s.bars;
    return out;
  });
  const sheet = sections
    .map((s) => (s.lines.length ? `[${s.tag}]\n${s.lines.join("\n")}` : `[${s.tag}]`))
    .join("\n\n");
  const tags =
    `${STYLE_TAGS[spec.style]}, ${spec.genre}, ${spec.bpm} bpm, ${spec.key}, ${voice} vocals`
      .replace(/\s+/g, " ")
      .slice(0, 200);
  return { title: spec.title, tags, sheet, sections, bpm: spec.bpm, key: spec.key, voice };
}

/** When each sung line starts, in seconds from the song start, for lining the take up with the beat. */
export function vocalCues(spec: BeatSpec): { t: number; text: string }[] {
  const barSec = (4 * 60) / spec.bpm;
  let bar = 0;
  const out: { t: number; text: string }[] = [];
  for (const s of spec.sections) {
    const starts = lyricStarts(s);
    s.lyrics.forEach((text, i) =>
      out.push({ t: Math.round((bar + (starts[i] ?? 0)) * barSec * 1000) / 1000, text }),
    );
    bar += s.bars;
  }
  return out;
}

/** The HTTP requests for one vocal take. Bark gets one request per sung section. */
export function vocalsRequests(job: VocalJob, cfg: VocalsConfig): VocalRequest[] {
  if (!job.sections.some((s) => s.lines.length)) throw new VocalsError("VOCALS_NO_LYRICS");
  const base = cfg.baseUrl.replace(/\/+$/, "");
  const json = (body: unknown, headers: Record<string, string>): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (cfg.provider === "suno") {
    return [
      {
        url: `${base}/api/custom_generate`,
        init: json(
          {
            prompt: job.sheet.slice(0, 3000),
            tags: job.tags,
            title: job.title.slice(0, 80),
            make_instrumental: false,
            wait_audio: true,
          },
          cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {},
        ),
      },
    ];
  }
  if (cfg.provider === "udio") {
    return [
      {
        url: `${base}/generate`,
        init: json(
          {
            prompt: job.tags,
            lyrics: job.sheet.slice(0, 3000),
            title: job.title.slice(0, 80),
            instrumental: false,
          },
          cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {},
        ),
      },
    ];
  }
  const speaker = job.voice === "male" ? "v2/en_speaker_6" : "v2/en_speaker_9";
  return job.sections.flatMap((s, i) =>
    s.lines.length
      ? [
          {
            section: i,
            url: `${base || "https://api-inference.huggingface.co"}/models/suno/bark`,
            init: json(
              {
                inputs: `♪ ${s.lines.slice(0, 4).join(" ")} ♪`.slice(0, 300),
                parameters: { voice_preset: speaker },
              },
              { Authorization: `Bearer ${cfg.key}`, Accept: "audio/wav" },
            ),
          },
        ]
      : [],
  );
}

/** A clip URL the player may load: https only, nothing that could break out of an attribute. */
export function cleanClipUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 800 || /[\s"'<>\\]/.test(v)) return null;
  try {
    return new URL(v).protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

/** Reads a provider's answer: clip URLs from the song gateways, raw audio from Bark. */
export async function readVocalsResponse(
  cfg: VocalsConfig,
  res: Response,
  section?: number,
): Promise<VocalTake> {
  if (res.status === 401 || res.status === 403) throw new VocalsError("VOCALS_KEY_INVALID");
  if (res.status === 429) throw new VocalsError("VOCALS_RATE_LIMIT");
  if (!res.ok)
    throw new VocalsError(
      "VOCALS_FAILED",
      `${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`,
    );
  if (cfg.provider === "bark") {
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length < 200) throw new VocalsError("VOCALS_FAILED", "empty audio");
    return { kind: "audio", bytes, section };
  }
  const body = (await res.json().catch(() => null)) as unknown;
  const list = Array.isArray(body)
    ? body
    : body && typeof body === "object"
      ? ((body as { data?: unknown; clips?: unknown }).data ?? (body as { clips?: unknown }).clips)
      : null;
  const clips = (Array.isArray(list) ? list : [])
    .map((c) => {
      const o = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
      const audioUrl = cleanClipUrl(o.audio_url ?? o.audioUrl ?? o.song_path ?? o.url);
      return audioUrl ? { id: String(o.id ?? "").slice(0, 80), audioUrl } : null;
    })
    .filter((c): c is { id: string; audioUrl: string } => !!c);
  if (!clips.length) throw new VocalsError("VOCALS_FAILED", "no clips");
  return { kind: "clips", clips };
}

/** Sings the song: every request in order, through the given fetch (a fake one in tests). */
export async function singSong(
  job: VocalJob,
  cfg: VocalsConfig,
  fetcher: typeof fetch = fetch,
): Promise<VocalTake[]> {
  const out: VocalTake[] = [];
  for (const req of vocalsRequests(job, cfg)) {
    let res: Response;
    try {
      res = await fetcher(req.url, { ...req.init, signal: AbortSignal.timeout(240000) });
    } catch (e) {
      throw new VocalsError("VOCALS_FAILED", e instanceof Error ? e.message : String(e));
    }
    out.push(await readVocalsResponse(cfg, res, req.section));
  }
  return out;
}

/** The configured singer, if any: Suno, then Udio, then Bark. */
export function pickVocalsProvider(env: {
  SUNO_API_URL?: string;
  SUNO_API_KEY?: string;
  UDIO_API_URL?: string;
  UDIO_API_KEY?: string;
  HF_API_TOKEN?: string;
}): VocalsConfig | null {
  if (env.SUNO_API_URL)
    return { provider: "suno", key: env.SUNO_API_KEY ?? "", baseUrl: env.SUNO_API_URL };
  if (env.UDIO_API_URL)
    return { provider: "udio", key: env.UDIO_API_KEY ?? "", baseUrl: env.UDIO_API_URL };
  if (env.HF_API_TOKEN)
    return {
      provider: "bark",
      key: env.HF_API_TOKEN,
      baseUrl: "https://api-inference.huggingface.co",
    };
  return null;
}
