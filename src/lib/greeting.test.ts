import { describe, expect, test } from "bun:test";
import { dayPartOf, greetingFor, greetingText } from "./greeting";

describe("greeting", () => {
  test("day parts follow the clock", () => {
    expect(dayPartOf(4)).toBe("night");
    expect(dayPartOf(5)).toBe("morning");
    expect(dayPartOf(11)).toBe("morning");
    expect(dayPartOf(12)).toBe("afternoon");
    expect(dayPartOf(17)).toBe("afternoon");
    expect(dayPartOf(18)).toBe("evening");
    expect(dayPartOf(21)).toBe("evening");
    expect(dayPartOf(22)).toBe("night");
    expect(dayPartOf(0)).toBe("night");
    expect(dayPartOf(24)).toBe("night");
  });
  test("Hebrew greetings", () => {
    expect(greetingText(8, "he", "דנה")).toBe("בוקר טוב, דנה ☀️ מה נבנה היום?");
    expect(greetingText(14, "he", "דנה")).toBe("צהריים טובים, דנה 🚀 מוכן ליצור?");
    expect(greetingText(19, "he", "דנה")).toBe("ערב טוב, דנה ✨ מה החזון הבא שלך?");
    expect(greetingText(23, "he", "דנה")).toBe("לילה טוב, דנה 🌙 השראה לילית?");
  });
  test("every language has every part", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const)
      for (const h of [6, 13, 19, 2]) {
        const g = greetingFor(h, lang);
        expect(g.before.trim().length).toBeGreaterThan(1);
        expect(g.ask.length).toBeGreaterThan(3);
      }
    expect(greetingFor(8, "ar").before).toBe("صباح الخير، ");
  });
});
