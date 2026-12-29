// Context every build and edit gives the AI: the person's real date, year, weekday and time zone,
// and the rule that creations work out "today" themselves with new Date(). Plus the short
// automatic name a creation gets after its first build. Pure, so it is tested.

export type ClientClock = { tz?: string; offsetMin?: number; locale?: string };

/** The browser's time zone and UTC offset (minutes, east positive). */
export function readClientClock(now: Date = new Date()): ClientClock {
  let tz: string | undefined;
  let locale: string | undefined;
  try {
    const o = Intl.DateTimeFormat().resolvedOptions();
    tz = o.timeZone;
    locale = o.locale;
  } catch {
    /* very old browsers */
  }
  return { tz, offsetMin: -now.getTimezoneOffset(), locale };
}

const validTz = (tz: string | undefined): string | null => {
  if (!tz || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/.test(tz)) return null;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(0);
    return tz;
  } catch {
    return null;
  }
};

const offsetText = (min: number) => {
  const sign = min >= 0 ? "+" : "-";
  const a = Math.abs(min);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
};

/** The person's local date parts (falls back to the offset, then to UTC). */
export function localDateParts(now: Date, clock: ClientClock | undefined): { iso: string; weekday: string; long: string; year: number; zone: string } {
  const tz = validTz(clock?.tz);
  const offset = Number.isFinite(clock?.offsetMin) && Math.abs(clock!.offsetMin!) <= 14 * 60 ? Math.round(clock!.offsetMin!) : null;
  let d = now;
  let timeZone = "UTC";
  if (tz) timeZone = tz;
  else if (offset !== null) d = new Date(now.getTime() + offset * 60_000);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "long" }).formatToParts(d).map((p) => [p.type, p.value]),
  );
  const iso = `${parts.year}-${parts.month}-${parts.day}`;
  const long = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "long", day: "numeric" }).format(d);
  const zone = tz ? `${tz}${offset !== null ? ` (${offsetText(offset)})` : ""}` : offset !== null ? offsetText(offset) : "UTC";
  return { iso, weekday: parts.weekday, long, year: Number(parts.year), zone };
}

/** The block added to the builder's system prompt on every build and edit. */
export function dateContextPrompt(now: Date, clock: ClientClock | undefined): string {
  const p = localDateParts(now, clock);
  return `\n\nDATE AND TIME CONTEXT (the person's real clock right now):
- Today is ${p.weekday}, ${p.long} (${p.iso}). The year is ${p.year}. Time zone: ${p.zone}.
- Use this when the request mentions today, this week, this year, an age, a deadline or a holiday.
- Inside the creation's code, ALWAYS compute "today", the current date, weekday, year, time and every countdown at runtime with \`new Date()\` (in the viewer's own time zone). NEVER hardcode today's date or the current year: the creation must stay correct tomorrow and next year.`;
}

// ---------- Automatic names ----------

/** Names Cravio gives a creation before it has a real one (every language and older defaults). */
const DEFAULT_NAMES = new Set(["", "יצירה חדשה", "new creation", "creation", "إنشاء جديد", "новое творение", "nueva creación", "untitled"]);

const FILLER = [
  // he
  "תבנה", "תבני", "בנה", "בני", "צור", "צרי", "תיצור", "תצור", "תעשה", "עשה", "תכין", "הכן", "אני", "רוצה", "לי", "לנו", "בבקשה", "של", "משחק", "אפליקציה", "אתר", "דף",
  // en
  "make", "build", "create", "me", "a", "an", "the", "i", "want", "please", "can", "you", "game", "app", "website", "page", "of", "with", "simple", "cool",
  // ar
  "اصنع", "ابن", "أنشئ", "انشئ", "لي", "أريد", "اريد", "من", "فضلك", "لعبة", "تطبيق",
  // ru
  "сделай", "создай", "построй", "мне", "хочу", "пожалуйста", "игру", "игра", "приложение",
  // es
  "haz", "hazme", "crea", "créame", "construye", "un", "una", "quiero", "por", "favor", "juego", "aplicación", "de",
];
const FILLER_SET = new Set(FILLER);

const clean = (s: string) => s.normalize("NFKC").replace(/<[^>]*>/g, " ").replace(/&(?:amp|lt|gt|quot|#39);/g, " ").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").replace(/\s+/g, " ").trim();

/** A short name from the creation's own <title>: the part before " - ", " | ", ":"…, at most 4 words. */
export function shortTitle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const first = clean(raw).split(/\s[-–—|·•:]\s|\s?[|·•]\s?|:\s/)[0]!.trim();
  const words = first.split(" ").filter(Boolean);
  if (!words.length) return null;
  const name = words.slice(0, 4).join(" ").slice(0, 40).trim();
  return name.length >= 2 ? name : null;
}

/** Up to 4 meaningful words from the request (without "build me a", "תבנה לי", …). */
export function nameFromRequest(prompt: string): string | null {
  const words = clean(prompt.split("\n")[0] ?? "").replace(/[.,!?;"“”'׳״()[\]{}]/g, " ").split(" ").filter(Boolean);
  const meaningful = words.filter((w) => !FILLER_SET.has(w.toLowerCase()));
  // Prefer the meaningful words (one is enough: "змейка"); only filler left keeps the request's words.
  const pick = (meaningful.length ? meaningful : words).slice(0, 4);
  if (!pick.length) return null;
  const name = pick.join(" ").slice(0, 40).trim();
  return name.length >= 2 ? name : null;
}

/**
 * True when the current name was made by Cravio, not chosen by the person: a default name, or a
 * name taken from the start of the request (with or without "…").
 */
export function isAutoName(name: string | null | undefined, firstPrompt: string | null | undefined): boolean {
  // NFKC turns "…" into "...".
  const n = clean(name ?? "").replace(/(…|\.\.\.)$/, "").trim();
  if (DEFAULT_NAMES.has(n.toLowerCase())) return true;
  const p = clean((firstPrompt ?? "").split("\n")[0] ?? "");
  return n.length > 0 && p.length > 0 && p.startsWith(n) && n.length >= Math.min(p.length, 12);
}

/**
 * The name to give after a build, or undefined to keep the current one. Only on the first build
 * (or while the name is still a default), and never over a name the person chose.
 */
export function autoCreationName(o: { current: string | null | undefined; firstBuild: boolean; prompt: string; html: string }): string | undefined {
  const isDefault = DEFAULT_NAMES.has(clean(o.current ?? "").toLowerCase());
  if (!isDefault && !(o.firstBuild && isAutoName(o.current, o.prompt))) return undefined;
  const title = shortTitle(o.html.match(/<title[^>]*>([^<]{1,120})<\/title>/i)?.[1]);
  const next = title ?? nameFromRequest(o.prompt);
  if (!next || next === o.current) return undefined;
  return next;
}
