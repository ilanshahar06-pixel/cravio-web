// The home screen's greeting, by the time of day on the person's own clock.
import type { Lang } from "./i18n";

export type DayPart = "morning" | "afternoon" | "evening" | "night";

/** Morning 05-12, afternoon 12-18, evening 18-22, night 22-05. */
export function dayPartOf(hour: number): DayPart {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18 && h < 22) return "evening";
  return "night";
}

type Line = { hello: string; emoji: string; ask: string };

const GREETINGS: Record<Lang, { comma: string } & Record<DayPart, Line>> = {
  he: {
    comma: ",",
    morning: { hello: "בוקר טוב", emoji: "☀️", ask: "מה נבנה היום?" },
    afternoon: { hello: "צהריים טובים", emoji: "🚀", ask: "מוכן ליצור?" },
    evening: { hello: "ערב טוב", emoji: "✨", ask: "מה החזון הבא שלך?" },
    night: { hello: "לילה טוב", emoji: "🌙", ask: "השראה לילית?" },
  },
  en: {
    comma: ",",
    morning: { hello: "Good morning", emoji: "☀️", ask: "What shall we build today?" },
    afternoon: { hello: "Good afternoon", emoji: "🚀", ask: "Ready to create?" },
    evening: { hello: "Good evening", emoji: "✨", ask: "What's your next vision?" },
    night: { hello: "Up late", emoji: "🌙", ask: "Feeling inspired tonight?" },
  },
  ar: {
    comma: "،",
    morning: { hello: "صباح الخير", emoji: "☀️", ask: "ماذا سنبني اليوم؟" },
    afternoon: { hello: "نهارك سعيد", emoji: "🚀", ask: "مستعد للإبداع؟" },
    evening: { hello: "مساء الخير", emoji: "✨", ask: "ما رؤيتك التالية؟" },
    night: { hello: "تصبح على خير", emoji: "🌙", ask: "إلهام ليلي؟" },
  },
  ru: {
    comma: ",",
    morning: { hello: "Доброе утро", emoji: "☀️", ask: "Что построим сегодня?" },
    afternoon: { hello: "Добрый день", emoji: "🚀", ask: "Готовы творить?" },
    evening: { hello: "Добрый вечер", emoji: "✨", ask: "Какая ваша следующая идея?" },
    night: { hello: "Доброй ночи", emoji: "🌙", ask: "Ночное вдохновение?" },
  },
  es: {
    comma: ",",
    morning: { hello: "Buenos días", emoji: "☀️", ask: "¿Qué construimos hoy?" },
    afternoon: { hello: "Buenas tardes", emoji: "🚀", ask: "¿Listo para crear?" },
    evening: { hello: "Buenas noches", emoji: "✨", ask: "¿Cuál es tu próxima visión?" },
    night: { hello: "Buenas noches", emoji: "🌙", ask: "¿Inspiración nocturna?" },
  },
};

/** The greeting's parts, so the name can be styled on its own: `${before}${name} ${emoji}` then `ask`. */
export function greetingFor(
  hour: number,
  lang: Lang,
): { before: string; emoji: string; ask: string; part: DayPart } {
  const g = GREETINGS[lang] ?? GREETINGS.en;
  const part = dayPartOf(hour);
  const line = g[part];
  return { before: `${line.hello}${g.comma} `, emoji: line.emoji, ask: line.ask, part };
}

/** The whole greeting as one line, e.g. "בוקר טוב, דנה ☀️ מה נבנה היום?". */
export function greetingText(hour: number, lang: Lang, name: string): string {
  const g = greetingFor(hour, lang);
  return `${g.before}${name} ${g.emoji} ${g.ask}`;
}
