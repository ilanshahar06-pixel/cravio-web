// Reading Cravio's answers aloud. What is read and how it is cut into pieces is pure; the player
// reads one answer at a time, on one audio element, fetching the next piece while one plays.
import { localized, type Lang } from "@/lib/langs";
import { speakable } from "./live";
import { readUiPrefs } from "../ui-prefs";
import { VOICE_SPEEDS, type VoiceId } from "./voices";

export const READ_COPY: Record<Lang, { read: string; stop: string; loading: string; failed: string }> = localized({
  he: { read: "הקראה בקול", stop: "עצירת ההקראה", loading: "מכין את הקול…", failed: "הקול הטבעי לא זמין כרגע. נסו שוב בעוד רגע." },
  en: { read: "Read aloud", stop: "Stop reading", loading: "Preparing the voice…", failed: "The natural voice isn't available right now. Try again in a moment." },
  ar: { read: "قراءة بصوت عالٍ", stop: "إيقاف القراءة", loading: "جارٍ تحضير الصوت…", failed: "الصوت الطبيعي غير متاح الآن. حاول مجددًا بعد قليل." },
  ru: { read: "Прочитать вслух", stop: "Остановить чтение", loading: "Готовим голос…", failed: "Естественный голос сейчас недоступен. Попробуйте чуть позже." },
  es: { read: "Leer en voz alta", stop: "Detener la lectura", loading: "Preparando la voz…", failed: "La voz natural no está disponible ahora. Inténtalo en un momento." },
});

/** The first piece is short so the voice starts soon; the rest are longer, for an even flow. */
const FIRST = 220;
const REST = 700;

/** An answer as pieces to read: no code, links or symbols, each list item its own sentence. */
export function readingPieces(markdown: string): string[] {
  const sentences = markdown
    .replace(/```[\s\S]*?(```|$)/g, "\n")
    .split("\n")
    .map((l) => speakable(l.replace(/^\s*(?:[-+*]|#{1,6})\s+/, "").replace(/^[\s|:-]+$/, "").replace(/\s*\|\s*/g, ", ")).replace(/^[,\s]+|[,\s]+$/g, ""))
    .filter((l) => /[\p{L}\p{N}]/u.test(l))
    .map((l) => (/[.!?…:。؟！？]$/.test(l) ? l : `${l}.`))
    .flatMap((l) => l.match(/[^.!?…。؟！？]+(?:[.!?…。؟！？]+(?=\s|$)|[.!?…。؟！？]+|$)/g)?.reduce<string[]>((out, s) => {
      // A dot inside a word or number ("3.5", "app.js") doesn't end a sentence.
      const last = out.at(-1);
      if (last !== undefined && !/^\s/.test(s) && !/[。！？]$/.test(last)) out[out.length - 1] = last + s;
      else out.push(s);
      return out;
    }, []) ?? [l])
    .map((s) => s.trim());
  const out: string[] = [];
  let cur = "";
  const limit = () => (out.length ? REST : FIRST);
  for (let s of sentences) {
    if (cur && cur.length + s.length + 1 > limit()) {
      out.push(cur);
      cur = "";
    }
    while (s.length > REST) {
      const cut = s.lastIndexOf(" ", REST);
      const at = cut > REST / 2 ? cut : REST;
      out.push(s.slice(0, at).trim());
      s = s.slice(at).trim();
    }
    cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

const SCRIPTS: [RegExp, Lang, Lang[]][] = [
  [/\p{Script=Hebrew}/gu, "he", ["he"]],
  [/\p{Script=Arabic}/gu, "ar", ["ar", "arz", "fa", "ur", "pa-PK"]],
  [/\p{Script=Cyrillic}/gu, "ru", ["ru", "uk"]],
];

/** The language to read a text in: the person's own, unless the answer is clearly written in another script. */
export function readingLang(text: string, ui: Lang): Lang {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return ui;
  for (const [re, lang, same] of SCRIPTS)
    if ((text.match(re)?.length ?? 0) > letters * 0.4) return same.includes(ui) ? ui : lang;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  const nonLatin: Lang[] = ["he", "ar", "arz", "fa", "ur", "pa-PK", "ru", "uk", "zh", "yue", "ja", "ko", "hi", "bn", "mr", "te", "ta"];
  return latin > letters * 0.8 && nonLatin.includes(ui) ? "en" : ui;
}

// ---- Player ----

export type Reading = { id: string; state: "loading" | "playing" } | null;
export type Clip = { audio: string; mime: string; source?: string } | null;
export type FetchClip = (text: string, lang: Lang, voice: VoiceId) => Promise<Clip>;

/** Who read last in this visit. Asked first next time, so Cravio doesn't change voice midway. */
let source: string | undefined;
type Speak = (o: { data: { text: string; lang: Lang; voice: VoiceId; source?: string } }) => Promise<Clip>;
/** Fetches pieces through the server function `speak`, staying with one source. */
export const naturalClip =
  (speak: Speak): FetchClip =>
  async (text, lang, voice) => {
    const clip = await speak({ data: { text, lang, voice, ...(source ? { source } : {}) } });
    if (clip?.source) source = clip.source;
    return clip;
  };
export const hasVoiceSource = () => source !== undefined;

let reading: Reading = null;
let run = 0;
let el: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();
/** Pieces already read in this visit, so listening again is instant and free of the limit. */
const clips = new Map<string, Promise<Clip>>();

function set(next: Reading) {
  reading = next;
  listeners.forEach((f) => f());
}
export const subscribeReading = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const currentReading = () => reading;

export function stopReading() {
  run++;
  el?.pause();
  set(null);
}

/** Silence, played inside the tap so phones let the real audio start once it arrives. */
export const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

const play = (clip: NonNullable<Clip>, mine: number) =>
  new Promise<boolean>((resolve) => {
    const a = el!;
    const end = (ok: boolean) => {
      a.onended = a.onerror = a.onpause = null;
      resolve(ok);
    };
    a.onended = () => end(true);
    a.onerror = () => end(false);
    a.onpause = () => {
      if (!a.ended && mine === run) stopReading();
      if (!a.ended) end(true);
    };
    // A new source starts at the default rate, so both are set.
    a.defaultPlaybackRate = a.playbackRate = VOICE_SPEEDS[readUiPrefs().voiceSpeed];
    a.src = `data:${clip.mime};base64,${clip.audio}`;
    a.play().catch(() => end(false));
  });

/** Reads an answer; `false` when no natural voice could be had. Starting one stops any other. */
export async function readAnswer(
  id: string,
  markdown: string,
  ui: Lang,
  voice: VoiceId,
  fetchClip: FetchClip,
): Promise<boolean> {
  stopReading();
  const mine = run;
  const pieces = readingPieces(markdown);
  if (!pieces.length) return true;
  const lang = readingLang(markdown, ui);
  el ??= new Audio();
  el.onended = el.onerror = el.onpause = null;
  el.src = SILENCE;
  void el.play().catch(() => {});
  set({ id, state: "loading" });

  const clip = (i: number): Promise<Clip> => {
    const text = pieces[i]!;
    const key = `${voice}:${lang}:${text}`;
    const known = clips.get(key);
    if (known) return known;
    const got = fetchClip(text, lang, voice).catch(() => null);
    clips.set(key, got);
    if (clips.size > 40) clips.delete(clips.keys().next().value!);
    void got.then((c) => { if (!c) clips.delete(key); });
    return got;
  };

  for (let i = 0; i < pieces.length; i++) {
    const wait = clip(i);
    const quick = await Promise.race([wait, new Promise<"slow">((r) => setTimeout(() => r("slow"), 250))]);
    if (mine !== run) return true;
    if (quick === "slow") set({ id, state: "loading" });
    const c = quick === "slow" ? await wait : quick;
    if (mine !== run) return true;
    if (!c) {
      stopReading();
      return false;
    }
    set({ id, state: "playing" });
    if (i + 1 < pieces.length) void clip(i + 1);
    const ok = await play(c, mine);
    if (mine !== run) return true;
    if (!ok) {
      stopReading();
      return false;
    }
  }
  set(null);
  return true;
}
