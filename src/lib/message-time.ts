// "Today at 5:25 PM" under chat messages, in Cravio's five languages.

const AT: Record<string, string> = { he: "בשעה", en: "at", ar: "الساعة", ru: "в", es: "a las" };

/** A valid ISO time from a stored message, or undefined. */
export function readAt(value: unknown): string | undefined {
  return typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value)) ? value : undefined;
}

/** "Today at 17:25", "Yesterday at 09:02", or "3 Dec at 14:00" (and the year when it is not this one). */
export function formatMessageTime(at: string, now: Date, lang: string, locale: string): string | null {
  const d = new Date(at);
  if (!Number.isFinite(d.getTime())) return null;
  const time = d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(d)) / 86_400_000);
  let day: string;
  if (days === 0 || days === 1) {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    day = rtf.format(-days, "day");
    day = day.charAt(0).toLocaleUpperCase(locale) + day.slice(1);
  } else {
    day = d.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
    });
  }
  return `${day} ${AT[lang] ?? AT.en} ${time}`;
}
