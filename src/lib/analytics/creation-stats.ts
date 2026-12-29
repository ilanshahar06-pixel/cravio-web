// Creator analytics: opens, plays and remixes per creation per day (plus likes), with no IP
// addresses, emails or other personal identifiers. Pure, so validation, de-duplication and
// aggregation are tested.
//
// De-duplication: one count per event kind, creation, device and UTC day. The server stores only
// a one-way hash of those four values, so the same device can't be linked across days or
// creations, and the hashes themselves are deleted after two days.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const CREATION_EVENTS = ["open", "play", "remix"] as const;
export type CreationEvent = (typeof CREATION_EVENTS)[number];
/** Events a visitor's browser may report (remixes are recorded by the server itself). */
export const VIEWER_EVENTS = ["open", "play"] as const;
export type ViewerEvent = (typeof VIEWER_EVENTS)[number];

export const isCreationEvent = (v: unknown): v is CreationEvent => typeof v === "string" && (CREATION_EVENTS as readonly string[]).includes(v);
export const isViewerEvent = (v: unknown): v is ViewerEvent => typeof v === "string" && (VIEWER_EVENTS as readonly string[]).includes(v);
/** A random per-device id (never personal): 6–64 letters, digits, dashes or underscores. */
export const isDeviceKey = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(v);

export const STATS_DAYS = [7, 30, 90] as const;
export type StatsDays = (typeof STATS_DAYS)[number];

/** "YYYY-MM-DD" in UTC. */
export function utcDay(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** The last `n` UTC days, oldest first, ending today. */
export function dayRange(n: number, today: Date = new Date()): string[] {
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Array.from({ length: n }, (_, i) => new Date(end - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

/** The de-duplication key: a hash of creation, event, day and device (32 hex characters). */
export async function dedupeKey(projectId: string, event: CreationEvent, day: string, device: string): Promise<string> {
  const bytes = new TextEncoder().encode(`cravio-stats|${projectId}|${event}|${day}|${device}`);
  const hash = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
  return [...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A token bucket: `capacity` events at once, refilled at `perMinute`. Used by the server to cap
 * how fast one creation's counter can move (a flood can't inflate numbers or load the database).
 */
export type Bucket = { tokens: number; at: number };
export function takeToken(bucket: Bucket | undefined, now: number, capacity: number, perMinute: number): { ok: boolean; bucket: Bucket } {
  const b = bucket ?? { tokens: capacity, at: now };
  const refilled = Math.min(capacity, b.tokens + ((now - b.at) / 60_000) * perMinute);
  if (refilled < 1) return { ok: false, bucket: { tokens: refilled, at: now } };
  return { ok: true, bucket: { tokens: refilled - 1, at: now } };
}

/** Client side: report each event once per page view at most (the server de-duplicates per day). */
export function onceKey(target: string, event: ViewerEvent): string {
  return `${target}#${event}`;
}

// ---------- Aggregation for the creator's Stats view ----------

export type DailyRow = { project_id: string; day: string; opens: number | null; plays: number | null; remixes: number | null };
export type StatsProject = { id: string; name: string; isPublished: boolean; slug: string | null };
export type CreationStats = {
  id: string;
  name: string;
  isPublished: boolean;
  slug: string | null;
  opens: number;
  plays: number;
  remixes: number;
  likes: number;
  /** Opens per day over the range, oldest first (zero where nothing happened). */
  series: number[];
};
export type StatsTotals = { opens: number; plays: number; remixes: number; likes: number };

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Real numbers only: rows outside the range or for other creations are ignored, never invented. */
export function aggregateStats(projects: readonly StatsProject[], rows: readonly DailyRow[], likes: ReadonlyMap<string, number>, days: readonly string[]): { creations: CreationStats[]; totals: StatsTotals } {
  const index = new Map(days.map((d, i) => [d, i]));
  const byId = new Map<string, CreationStats>(
    projects.map((p) => [p.id, { ...p, opens: 0, plays: 0, remixes: 0, likes: n(likes.get(p.id)), series: days.map(() => 0) }]),
  );
  for (const r of rows) {
    const c = byId.get(r.project_id);
    const i = index.get(String(r.day).slice(0, 10));
    if (!c || i === undefined) continue;
    c.opens += n(r.opens);
    c.plays += n(r.plays);
    c.remixes += n(r.remixes);
    c.series[i] += n(r.opens);
  }
  const creations = [...byId.values()].sort((a, b) => b.opens + b.plays - (a.opens + a.plays) || b.likes - a.likes || a.name.localeCompare(b.name));
  const totals = creations.reduce<StatsTotals>((t, c) => ({ opens: t.opens + c.opens, plays: t.plays + c.plays, remixes: t.remixes + c.remixes, likes: t.likes + c.likes }), { opens: 0, plays: 0, remixes: 0, likes: 0 });
  return { creations, totals };
}

/** Total views from daily rows (each row already counts a device once per day). */
export function sumOpens(rows: readonly { opens: number | null | undefined }[]): number {
  return rows.reduce((t, r) => t + n(r.opens), 0);
}

/** Counts likes per creation from raw rows (one row per like). */
export function countBy(rows: readonly { project_id: string }[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.project_id, (m.get(r.project_id) ?? 0) + 1);
  return m;
}

export type StatsResult =
  | { ready: false; reason: "migration" | "failed" }
  | { ready: true; days: string[]; creations: CreationStats[]; totals: StatsTotals };

// ---------- Copy ----------

export type StatsCopy = {
  title: string;
  intro: string;
  opens: string;
  plays: string;
  likes: string;
  remixes: string;
  lastDays: string;
  empty: string;
  emptyCta: string;
  comingSoon: string;
  failed: string;
  draft: string;
  open: string;
  perDay: string;
  link: string;
  back: string;
};

export const STATS_COPY: Record<Lang, StatsCopy> = localized<StatsCopy>({
  en: {
    title: "Stats",
    intro: "Real numbers for your creations: no estimates. Each device counts once per day.",
    opens: "Opens",
    plays: "Plays",
    likes: "Likes",
    remixes: "Remixes",
    lastDays: "Last {n} days",
    empty: "No visits yet. Share a creation to see it here.",
    emptyCta: "Go to my creations",
    comingSoon: "Stats are coming soon.",
    failed: "Couldn't load stats. Please try again.",
    draft: "Not published",
    open: "Open",
    perDay: "Opens per day",
    link: "Stats",
    back: "My creations",
  },
  he: {
    title: "סטטיסטיקות",
    intro: "מספרים אמיתיים ליצירות שלכם, בלי הערכות. כל מכשיר נספר פעם אחת ביום.",
    opens: "פתיחות",
    plays: "משחקים",
    likes: "לייקים",
    remixes: "רמיקסים",
    lastDays: "{n} הימים האחרונים",
    empty: "עוד אין ביקורים. שתפו יצירה כדי לראות אותה כאן.",
    emptyCta: "ליצירות שלי",
    comingSoon: "הסטטיסטיקות יגיעו בקרוב.",
    failed: "לא הצלחנו לטעון. נסו שוב.",
    draft: "לא פורסם",
    open: "פתיחה",
    perDay: "פתיחות ביום",
    link: "סטטיסטיקות",
    back: "היצירות שלי",
  },
  ar: {
    title: "الإحصاءات",
    intro: "أرقام حقيقية لإبداعاتك دون تقديرات. يُحتسب كل جهاز مرة واحدة يوميًا.",
    opens: "مرات الفتح",
    plays: "مرات اللعب",
    likes: "الإعجابات",
    remixes: "الريمكس",
    lastDays: "آخر {n} يومًا",
    empty: "لا زيارات بعد. شارك إبداعًا لتراه هنا.",
    emptyCta: "إلى إبداعاتي",
    comingSoon: "الإحصاءات قادمة قريبًا.",
    failed: "تعذّر التحميل. حاول مجددًا.",
    draft: "غير منشور",
    open: "فتح",
    perDay: "مرات الفتح يوميًا",
    link: "الإحصاءات",
    back: "إبداعاتي",
  },
  ru: {
    title: "Статистика",
    intro: "Настоящие цифры по вашим работам, без оценок. Каждое устройство учитывается раз в день.",
    opens: "Открытия",
    plays: "Игры",
    likes: "Лайки",
    remixes: "Ремиксы",
    lastDays: "Последние {n} дн.",
    empty: "Пока нет посещений. Поделитесь работой, чтобы увидеть её здесь.",
    emptyCta: "К моим работам",
    comingSoon: "Статистика скоро появится.",
    failed: "Не удалось загрузить. Попробуйте ещё раз.",
    draft: "Не опубликовано",
    open: "Открыть",
    perDay: "Открытия по дням",
    link: "Статистика",
    back: "Мои работы",
  },
  es: {
    title: "Estadísticas",
    intro: "Números reales de tus creaciones, sin estimaciones. Cada dispositivo cuenta una vez al día.",
    opens: "Aperturas",
    plays: "Partidas",
    likes: "Me gusta",
    remixes: "Remixes",
    lastDays: "Últimos {n} días",
    empty: "Aún no hay visitas. Comparte una creación para verla aquí.",
    emptyCta: "Ir a mis creaciones",
    comingSoon: "Las estadísticas llegarán pronto.",
    failed: "No se pudieron cargar. Inténtalo de nuevo.",
    draft: "Sin publicar",
    open: "Abrir",
    perDay: "Aperturas por día",
    link: "Estadísticas",
    back: "Mis creaciones",
  },
});
