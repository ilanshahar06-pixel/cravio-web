// Winter and New Year decorations: the one place their dates live. Pure; the decorations read it
// in the browser only (after the page loads), on the person's own clock.

import { localized, type Lang } from "@/lib/langs";

type Moment = { month: number; day: number; hour: number; minute: number };
type Window = { start: Moment; end: Moment };

/** Each year: winter from Dec 1 00:00 to Jan 6 23:59; New Year from Dec 31 18:00 to Jan 1 23:59. */
export const SEASONS: { winter: Window; newYear: Window } = {
  winter: { start: { month: 12, day: 1, hour: 0, minute: 0 }, end: { month: 1, day: 6, hour: 23, minute: 59 } },
  newYear: { start: { month: 12, day: 31, hour: 18, minute: 0 }, end: { month: 1, day: 1, hour: 23, minute: 59 } },
};

/** A moment of the year as one comparable number (month, day, hour, minute). */
const key = (m: Moment) => ((m.month * 100 + m.day) * 100 + m.hour) * 100 + m.minute;

function inWindow(date: Date, w: Window): boolean {
  const now = key({ month: date.getMonth() + 1, day: date.getDate(), hour: date.getHours(), minute: date.getMinutes() });
  const a = key(w.start);
  const b = key(w.end);
  // A window that crosses the new year (Dec → Jan) wraps around.
  return a <= b ? now >= a && now <= b : now >= a || now <= b;
}

export type Season = { winter: boolean; newYear: boolean };

/** Which decorations belong to this local date and time. */
export function seasonAt(date: Date): Season {
  return { winter: inWindow(date, SEASONS.winter), newYear: inWindow(date, SEASONS.newYear) };
}

/** No decorations: what the server always renders, and the state before the page has loaded. */
export const NO_SEASON: Season = { winter: false, newYear: false };

/** The person's "Holiday decorations" switch (on unless turned off), kept in this browser. */
export const DECOR_KEY = "cravio_holiday_decor";
export const DECOR_EVENT = "cravio:holiday-decor";

export function decorEnabled(raw: string | null): boolean {
  return raw !== "off";
}

export type SeasonCopy = {
  toggle: string;
  toggleHint: string;
  /** Extra rotating hints in the home composer during winter. */
  winterHints: string[];
  newYear: string;
  dismiss: string;
};

export const SEASON_COPY: Record<Lang, SeasonCopy> = localized<SeasonCopy>({
  he: {
    toggle: "קישוטי חג",
    toggleHint: "שלג, אורות וחגיגות קטנות בעונת החורף.",
    winterHints: ["בנה מרוץ מזחלות במורד ההר…", "צור קרב כדורי שלג עם חברים…", "בנה משחק תפוס את המתנות…"],
    newYear: "שנה טובה ויצירתית! 🎆",
    dismiss: "סגירה",
  },
  en: {
    toggle: "Holiday decorations",
    toggleHint: "Snow, lights and small celebrations in winter.",
    winterHints: ["Build a sled race down the mountain…", "Create a snowball fight with friends…", "Build a catch-the-presents game…"],
    newYear: "Happy and creative New Year! 🎆",
    dismiss: "Close",
  },
  ar: {
    toggle: "زينة الأعياد",
    toggleHint: "ثلج وأضواء واحتفالات صغيرة في الشتاء.",
    winterHints: ["أنشئ سباق زلاجات أسفل الجبل…", "أنشئ معركة كرات ثلج مع الأصدقاء…", "أنشئ لعبة التقاط الهدايا…"],
    newYear: "سنة جديدة سعيدة ومبدعة! 🎆",
    dismiss: "إغلاق",
  },
  ru: {
    toggle: "Праздничные украшения",
    toggleHint: "Снег, огоньки и маленькие праздники зимой.",
    winterHints: ["Создай гонку на санях с горы…", "Создай битву снежками с друзьями…", "Создай игру «Поймай подарки»…"],
    newYear: "Счастливого и творческого Нового года! 🎆",
    dismiss: "Закрыть",
  },
  es: {
    toggle: "Decoración festiva",
    toggleHint: "Nieve, luces y pequeñas celebraciones en invierno.",
    winterHints: ["Crea una carrera de trineos montaña abajo…", "Crea una guerra de bolas de nieve con amigos…", "Crea un juego de atrapar los regalos…"],
    newYear: "¡Feliz y creativo Año Nuevo! 🎆",
    dismiss: "Cerrar",
  },
});

export const seasonCopy = (lang: string): SeasonCopy => SEASON_COPY[lang as Lang] ?? SEASON_COPY.en;

/** The home composer's rotating hints: the usual ones, plus the winter ones only in winter. */
export function seasonalHints(base: string[], season: Season, lang: string, on: boolean): string[] {
  return season.winter && on ? [...base, ...seasonCopy(lang).winterHints] : base;
}

/** Snowflakes for a screen this wide: at most 25, at most 12 on a phone. */
export const flakeCount = (width: number) => (width < 640 ? 12 : 25);

