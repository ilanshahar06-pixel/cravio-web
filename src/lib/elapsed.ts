// Elapsed time for the progress line: seconds alone under a minute, then minutes and seconds.
import type { Lang } from "./i18n";
import { localized } from "@/lib/langs";

const UNITS: Record<Lang, { s: (n: number) => string; ms: (m: number, s: string) => string }> = localized({
  he: { s: (n) => `${n} שנ׳`, ms: (m, s) => `${m} דק׳ ו-${s} שנ׳` },
  en: { s: (n) => `${n}s`, ms: (m, s) => `${m}m ${s}s` },
  ar: { s: (n) => `${n} ث`, ms: (m, s) => `${m} د ${s} ث` },
  ru: { s: (n) => `${n} с`, ms: (m, s) => `${m} мин ${s} с` },
  es: { s: (n) => `${n} s`, ms: (m, s) => `${m} min ${s} s` },
});

export function formatElapsed(ms: number, lang: Lang): string {
  const u = UNITS[lang] ?? UNITS.en;
  const total = Math.max(0, Math.floor(ms / 1000));
  if (total < 60) return u.s(total);
  return u.ms(Math.floor(total / 60), String(total % 60).padStart(2, "0"));
}
