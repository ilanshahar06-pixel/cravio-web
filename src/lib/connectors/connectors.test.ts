import { describe, expect, test } from "bun:test";
import { maskWebhook, webhookBody, webhookKind } from "./webhooks";
import { figmaBuildPrompt, parseFigmaUrl } from "./figma";
import { LIVE_CONNECTOR_COPY } from "./connectors-copy";

const SLACK = "https://hooks.slack.com/services/T0000/B0000/XXXXXXXXXXXXXXXX";
const DISCORD = "https://discord.com/api/webhooks/123456789012/abcdefghijklmnopqrstuvwxyz_-123";

describe("Slack and Discord webhooks", () => {
  test("only real Slack/Discord webhook links are accepted", () => {
    expect(webhookKind(SLACK)).toBe("slack");
    expect(webhookKind(DISCORD)).toBe("discord");
    expect(webhookKind(DISCORD.replace("discord.com", "discordapp.com"))).toBe("discord");
    expect(webhookKind("http://hooks.slack.com/services/T0000/B0000/XXXX")).toBeNull();
    expect(webhookKind("https://hooks.slack.com.evil.io/services/T0000/B0000/XXXXXXXX")).toBeNull();
    expect(webhookKind("https://evil.io/?u=https://discord.com/api/webhooks/1/2")).toBeNull();
    expect(webhookKind("https://169.254.169.254/latest/meta-data")).toBeNull();
  });
  test("saved links are shown masked", () => {
    const m = maskWebhook(SLACK);
    expect(m).not.toContain("XXXXXXXXXXXXXXXX");
    expect(m.startsWith("hooks.slack.com")).toBe(true);
  });
  test("messages: Slack escaped with a link, Discord never pings anyone", () => {
    const s = webhookBody("slack", "build", "en", { name: "<Snake> & co", url: "https://x.app/build/1" });
    expect(s.text).toContain("&lt;Snake&gt; &amp; co");
    expect(s.text).toContain("<https://x.app/build/1|Open>");
    const d = webhookBody("discord", "publish", "he", { name: "@everyone hi", url: "https://x.app/p/s" });
    expect(d.allowed_mentions).toEqual({ parse: [] });
    expect(String(d.content)).toContain("פורסם");
  });
});

describe("Figma import", () => {
  test("reads design, file and proto links with their frame", () => {
    expect(parseFigmaUrl("https://www.figma.com/design/AbCdEf1234567890/My-App?node-id=12-345&t=x")).toEqual({ fileKey: "AbCdEf1234567890", nodeId: "12:345" });
    expect(parseFigmaUrl("https://figma.com/file/AbCdEf1234567890/x")).toEqual({ fileKey: "AbCdEf1234567890", nodeId: null });
    expect(parseFigmaUrl("https://evil.com/design/AbCdEf1234567890")).toBeNull();
    expect(parseFigmaUrl("not a url")).toBeNull();
  });
  test("build request in the person's language", () => {
    expect(figmaBuildPrompt("Login", "he")).toContain("Login");
    expect(figmaBuildPrompt("Login", "xx")).toContain("Figma design");
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(LIVE_CONNECTOR_COPY.en).sort();
    for (const c of Object.values(LIVE_CONNECTOR_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});
