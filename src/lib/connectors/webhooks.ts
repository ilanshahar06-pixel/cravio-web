import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
import { toLang } from "@/lib/langs";
// Slack and Discord alerts through incoming webhooks: a person pastes their channel's webhook link,
// and Cravio posts when a build finishes or a creation is published. Pure and tested.

export type WebhookKind = "slack" | "discord";
export type WebhookEvent = "build" | "publish" | "test";

const SLACK = /^https:\/\/hooks\.slack\.com\/(services|workflows|triggers)\/[A-Za-z0-9_\-/]{10,300}$/;
const DISCORD = /^https:\/\/(?:ptb\.|canary\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d{5,30}\/[A-Za-z0-9_-]{20,200}$/;

/** Which service a webhook link belongs to; null for anything else (the server never posts elsewhere). */
export function webhookKind(url: string): WebhookKind | null {
  const u = url.trim();
  if (SLACK.test(u)) return "slack";
  if (DISCORD.test(u)) return "discord";
  return null;
}

/** Shows a saved link without its secret part. */
export function maskWebhook(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    const tail = parts.at(-1) ?? "";
    return `${u.hostname}/…/${tail.slice(0, 4)}••••`;
  } catch {
    return "••••";
  }
}

const EVENT_TEXT: Record<Lang, Record<WebhookEvent, string>> = localized({
  he: { build: "✅ הבנייה של \"{name}\" הסתיימה", publish: "🚀 \"{name}\" פורסם לארקייד", test: "🔔 קרביו מחובר לערוץ הזה" },
  en: { build: "✅ \"{name}\" finished building", publish: "🚀 \"{name}\" was published to the Arcade", test: "🔔 Cravio is connected to this channel" },
  ar: { build: "✅ اكتمل بناء \"{name}\"", publish: "🚀 تم نشر \"{name}\" في الأركيد", test: "🔔 كرافيو متصل بهذه القناة" },
  ru: { build: "✅ Сборка «{name}» завершена", publish: "🚀 «{name}» опубликовано в Аркаде", test: "🔔 Cravio подключён к этому каналу" },
  es: { build: "✅ «{name}» terminó de construirse", publish: "🚀 «{name}» se publicó en el Arcade", test: "🔔 Cravio está conectado a este canal" },
});
const OPEN: Record<Lang, string> = localized({ he: "פתיחה", en: "Open", ar: "فتح", ru: "Открыть", es: "Abrir" });

const slackEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The JSON body for one alert. Discord mentions are switched off so a creation name can't ping anyone. */
export function webhookBody(kind: WebhookKind, event: WebhookEvent, lang: string, opts: { name?: string; url?: string }): Record<string, unknown> {
  const L = toLang(lang);
  const name = (opts.name ?? "Cravio").replace(/[\r\n]+/g, " ").trim().slice(0, 100) || "Cravio";
  const text = EVENT_TEXT[L][event].replace("{name}", name);
  if (kind === "slack") {
    return { text: opts.url ? `${slackEscape(text)} · <${opts.url}|${OPEN[L]}>` : slackEscape(text) };
  }
  return {
    username: "Cravio",
    content: opts.url ? `${text}\n${opts.url}` : text,
    allowed_mentions: { parse: [] },
  };
}
