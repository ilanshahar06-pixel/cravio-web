import { describe, expect, test } from "bun:test";
import { BUILD_SUMMARY_INSTRUCTION, MAX_SUMMARY_CHARS, parseBuildSummary } from "./build-summary";

const HTML = "<!DOCTYPE html>\n<html><head><title>x</title></head><body><h1>Hi</h1></body></html>";

describe("multi-line CRAVIO_SUMMARY", () => {
  test("the instruction asks for a structured summary in the person's language", () => {
    expect(BUILD_SUMMARY_INSTRUCTION).toContain("CRAVIO_SUMMARY:");
    expect(BUILD_SUMMARY_INSTRUCTION).toMatch(/same language/);
    expect(BUILD_SUMMARY_INSTRUCTION).toMatch(/how to use/i);
    expect(BUILD_SUMMARY_INSTRUCTION).toMatch(/ideas/i);
    expect(BUILD_SUMMARY_INSTRUCTION).not.toMatch(/1-3 short/);
  });

  test("captures every line up to the HTML", () => {
    const text = `CRAVIO_SUMMARY: I built a neon snake game.\n- Glowing grid and trail\n- Score and best score\n👉 Use the arrow keys or swipe.\n💡 Try: add power-ups, or a 2-player mode.\n\n${HTML}`;
    const { summary, rest } = parseBuildSummary(text);
    expect(summary.split("\n")).toEqual([
      "I built a neon snake game.",
      "- Glowing grid and trail",
      "- Score and best score",
      "👉 Use the arrow keys or swipe.",
      "💡 Try: add power-ups, or a 2-player mode.",
    ]);
    expect(rest.trim()).toBe(HTML);
  });

  test("stops at a code fence or <html>, never leaking markup", () => {
    const fenced = parseBuildSummary("CRAVIO_SUMMARY: Done.\nSecond line\n```html\n<html><body></body></html>\n```");
    expect(fenced.summary).toBe("Done.\nSecond line");
    expect(fenced.rest).toContain("```html");
    const bare = parseBuildSummary("CRAVIO_SUMMARY: שיניתי את הצבעים <b>לכחול</b>\n<html lang=he></html>");
    expect(bare.summary).toBe("שיניתי את הצבעים לכחול");
    expect(bare.summary).not.toMatch(/[<>]/);
  });

  test("Hebrew summary, bold wrappers and extra blank lines are tidied", () => {
    const { summary } = parseBuildSummary(`**CRAVIO_SUMMARY: בניתי משחק זיכרון.\n\n\n- 12 קלפים\n**\n${HTML}`);
    expect(summary).toBe("בניתי משחק זיכרון.\n\n- 12 קלפים");
  });

  test("no marker: empty summary and the text untouched", () => {
    expect(parseBuildSummary(HTML)).toEqual({ summary: "", rest: HTML });
  });

  test("a runaway summary is capped", () => {
    const long = Array.from({ length: 200 }, (_, i) => `- feature ${i}`).join("\n");
    const { summary } = parseBuildSummary(`CRAVIO_SUMMARY: x\n${long}\n${HTML}`);
    expect(summary.length).toBeLessThanOrEqual(MAX_SUMMARY_CHARS + 1);
    expect(summary.endsWith("…")).toBe(true);
  });
});
