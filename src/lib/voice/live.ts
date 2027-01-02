/**
 * Cravio Live Voice: the pure parts of the voice copilot (personas, sentence chunking for
 * streamed speech, build-instruction parsing, mic level and barge-in). No browser APIs here,
 * so all of it runs in tests and on the server.
 */
import type { Lang } from "@/lib/i18n";
import { SPEECH_LANG, SPEECH_LOCALES, langName } from "@/lib/langs";

export type PersonaId = "warm" | "energetic" | "executive";
export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export const PERSONA_IDS: PersonaId[] = ["warm", "energetic", "executive"];
export const PERSONA_KEY = "cravio_voice_persona";
export const BARGE_KEY = "cravio_voice_barge_in";

export type Persona = {
  /** How fast it talks. The voice itself is the one chosen in the settings. */
  rate: number;
  /** How the model should talk. */
  prompt: string;
};

export const PERSONAS: Record<PersonaId, Persona> = {
  warm: {
    rate: 1,
    prompt:
      "Speak warmly and kindly, like a supportive friend. Encourage the person and keep a calm, gentle pace.",
  },
  energetic: {
    rate: 1.08,
    prompt:
      "Speak with energy and creative excitement. Offer bold, playful ideas and keep the momentum high.",
  },
  executive: {
    rate: 1.04,
    prompt:
      "Speak like a focused senior product lead: crisp, structured, no filler. Lead with the answer, then one next step.",
  },
};

export { SPEECH_LANG };

export function isPersona(v: unknown): v is PersonaId {
  return typeof v === "string" && (PERSONA_IDS as string[]).includes(v);
}

/** The marker line the model writes when the person asked to change their creation. */
export const BUILD_MARKER = "CRAVIO_BUILD:";

/** The system prompt rules for a spoken reply. */
export function voiceSystemRules(persona: PersonaId, lang: Lang, sees = false): string {
  return `You are talking out loud with the person in a live voice call, in ${langName(lang)} (${SPEECH_LANG[lang]}).
${PERSONAS[persona].prompt}
Keep every reply short and spoken: one or two natural sentences (three only if truly needed), and put the answer itself in the very first sentence. No lists, no markdown, no code, no emoji, no URLs.${sees ? `
The person shared what their camera sees right now and/or a file. Answer from what you actually see or read in it, naturally, as if looking together ("I can see..."). If it's unclear, say so briefly.` : ""}
If the person asks to change, add, fix or remove something in their creation, first confirm in one short sentence what you will do, then on its own last line write exactly:
${BUILD_MARKER} <a clear, complete build instruction for the builder, in the person's language>
Never write that line for questions, opinions or small talk.`;
}

/**
 * The part of a streamed reply that is said out loud: everything before the build marker.
 * While the marker may still be arriving, a trailing partial "CRAVIO_..." is held back.
 */
export function spokenPart(text: string): string {
  const at = text.indexOf(BUILD_MARKER);
  if (at >= 0) return text.slice(0, at).trimEnd();
  for (let n = Math.min(BUILD_MARKER.length - 1, text.length); n > 0; n--) {
    if (BUILD_MARKER.startsWith(text.slice(-n))) {
      // Only a real start of the marker (line start or after space) is held back.
      const before = text.slice(0, -n);
      if (before === "" || /\s$/.test(before)) return before.trimEnd();
    }
  }
  return text;
}

/** The build instruction the reply ends with, or null. */
export function buildAction(text: string): string | null {
  const at = text.indexOf(BUILD_MARKER);
  if (at < 0) return null;
  const line = text
    .slice(at + BUILD_MARKER.length)
    .split("\n")[0]
    .trim()
    .replace(/^["'“”«»]+|["'“”«»]+$/g, "")
    .trim();
  return line.length >= 3 ? line.slice(0, 1200) : null;
}

/**
 * Cuts a growing reply into sentences that can be spoken now. `from` is how many characters
 * were already sent to speech; returns the new sentences and the new offset. With `final`,
 * the rest is flushed too.
 */
export function nextSentences(
  text: string,
  from: number,
  final = false,
): { sentences: string[]; offset: number } {
  const rest = text.slice(from);
  const sentences: string[] = [];
  let offset = from;
  const re = /[^.!?…。؟\n]*[.!?…。؟\n]+["'”»)]*(?=\s|$)/g;
  let m: RegExpExecArray | null;
  let consumed = 0;
  while ((m = re.exec(rest))) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    // A sentence boundary only counts once something follows it (or the reply is done).
    const end = m.index + m[0].length;
    if (end >= rest.length && !final) break;
    const s = m[0].trim();
    if (s) sentences.push(s);
    consumed = end;
  }
  offset += consumed;
  if (final) {
    const tail = text.slice(offset).trim();
    if (tail) sentences.push(tail);
    offset = text.length;
  }
  return { sentences, offset };
}

/** Text cleaned for reading aloud: no markdown symbols, links or emoji. */
export function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>~|]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Root-mean-square loudness of a time-domain byte buffer (128 = silence), 0..1. */
export function levelOf(buf: ArrayLike<number>): number {
  if (!buf.length) return 0;
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / buf.length) * 2.5);
}

export type BargeState = { frames: number };
export const BARGE_LEVEL = 0.32;
export const BARGE_FRAMES = 6;

/**
 * One animation frame of barge-in detection. The person must be clearly louder than the
 * echo-cancelled speaker for a few frames in a row, so Cravio's own voice does not cut itself off.
 */
export function bargeStep(
  state: BargeState,
  opts: { enabled: boolean; speaking: boolean; level: number },
): { state: BargeState; interrupt: boolean } {
  if (!opts.enabled || !opts.speaking) return { state: { frames: 0 }, interrupt: false };
  const frames = opts.level >= BARGE_LEVEL ? state.frames + 1 : Math.max(0, state.frames - 1);
  if (frames >= BARGE_FRAMES) return { state: { frames: 0 }, interrupt: true };
  return { state: { frames }, interrupt: false };
}

export type VoiceLike = { name: string; lang: string; localService?: boolean };

/**
 * The most natural browser voice for a language: Microsoft neural ("Online (Natural)"),
 * then other natural or Google voices, then any voice in the language. `names` are names of
 * voices like the chosen one (a woman or a man), preferred when the browser has them.
 */
export function pickVoice<V extends VoiceLike>(voices: V[], lang: Lang, names: string[] = []): V | null {
  // Try each locale for the language (Cantonese: yue, then zh-HK...), matching by its first part.
  const norm = (l: string) => l.toLowerCase().replace("_", "-");
  let inLang: V[] = [];
  let tag = norm(SPEECH_LANG[lang] ?? "en-US");
  for (const loc of SPEECH_LOCALES[lang] ?? [SPEECH_LANG[lang]]) {
    tag = norm(loc);
    const base = tag.split("-")[0]!;
    const exact = voices.filter((v) => norm(v.lang) === tag);
    inLang = exact.length ? exact : voices.filter((v) => norm(v.lang).split("-")[0] === base);
    if (inLang.length) break;
  }
  if (!inLang.length) return null;
  const score = (v: V) => {
    const n = v.name.toLowerCase();
    let s = 0;
    if (/natural|neural/.test(n)) s += 8;
    if (n.includes("microsoft") && n.includes("online")) s += 4;
    if (n.includes("google")) s += 3;
    if (names.some((x) => n.includes(x.toLowerCase()))) s += 2;
    if (/premium|enhanced|siri/.test(n)) s += 3;
    if (v.lang.toLowerCase().replace("_", "-") === tag) s += 2;
    if (v.localService === false) s += 1;
    return s;
  };
  return [...inLang].sort((a, b) => score(b) - score(a))[0];
}

/** The last N turns of a call, trimmed for the request. */
export type VoiceTurn = { role: "user" | "assistant"; content: string };
export function recentTurns(turns: VoiceTurn[], max = 12): VoiceTurn[] {
  return turns
    .filter((t) => t.content.trim())
    .slice(-max)
    .map((t) => ({ role: t.role, content: t.content.slice(0, 2000) }));
}

/** Seconds before a spoken build instruction is sent to the builder (the person can cancel). */
export const BUILD_COUNTDOWN = 3;

/** Silence after an interim transcript that counts as the end of what the person said. */
export const SILENCE_MS = 600;
/**
 * How long a line waits for the natural voice. After that the browser's voice reads the rest of
 * the call, so the two never alternate.
 */
export const NATURAL_WAIT_MS = 9000;

/**
 * The first piece of a reply that can be spoken right away, before a whole sentence is in:
 * up to the first comma-like pause after two words or more, or the first ~8 words. Returns the
 * number of characters to release (0 = wait for more).
 */
export function firstChunk(text: string): number {
  const pause = /[,;:،—–]\s/g;
  let m: RegExpExecArray | null;
  while ((m = pause.exec(text))) {
    const head = text.slice(0, m.index + 1);
    if (head.trim().split(/\s+/).length >= 2) return m.index + 1;
  }
  const words = [...text.matchAll(/\S+\s+/g)];
  if (words.length >= 8) {
    const w = words[7];
    return w.index + w[0].length;
  }
  return 0;
}

/** Whether a late "final" transcript is the same thing the person already said (sent early). */
export function sameUtterance(a: string, b: string): boolean {
  const n = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const x = n(a);
  const y = n(b);
  if (!x || !y) return false;
  return x === y || x.startsWith(y) || y.startsWith(x);
}
