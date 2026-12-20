import { describe, expect, test } from "bun:test";
import { creationKind, planActiveStep, planSteps, understood } from "./build-plan";

describe("dynamic build plan", () => {
  test("a leaderboard request gets its own steps", () => {
    expect(planSteps("הוסף טבלת שיאים עם שמירה מקומית", "he")).toEqual([
      "ניתוח מנגנון הניקוד",
      "בניית הניקוד וטבלת השיאים",
      "שמירה מקומית במכשיר",
      "עיצוב ובדיקה",
    ]);
  });
  test("steps follow the UI language, whatever the prompt language", () => {
    const en = planSteps("הוסף טבלת שיאים", "en");
    expect(en[0]).toBe("Analyze the scoring system");
    expect(planSteps("add a high score", "ru")[1]).toBe("Собрать очки и таблицу рекордов");
  });
  test("between 2 and 5 steps, never more", () => {
    for (const p of [
      "",
      "x",
      "a neon space game with levels, enemies, sound, timer, high score and saving",
    ]) {
      for (const l of ["he", "en", "ar", "ru", "es"] as const) {
        const s = planSteps(p, l);
        expect(s.length).toBeGreaterThanOrEqual(2);
        expect(s.length).toBeLessThanOrEqual(5);
        expect(s.every((x) => x.trim().length > 0)).toBe(true);
      }
    }
  });
  test("no topics: steps by creation kind", () => {
    expect(creationKind("make a platformer game")).toBe("game");
    expect(creationKind("אתר לעסק שלי")).toBe("site");
    expect(planSteps("משחק חדש", "he")[0]).toBe("תכנון מכניקת המשחק");
  });
  test("design comes last among topics", () => {
    expect(understood("neon theme with a high score", "en")).toEqual([
      "the scoring system",
      "the design",
    ]);
  });
  test("progress moves forward and holds on the last step", () => {
    expect(planActiveStep(4, 0, 10_000)).toBe(0);
    expect(planActiveStep(4, 2_000, 10_000)).toBe(1);
    expect(planActiveStep(4, 8_000, 10_000)).toBe(2);
    expect(planActiveStep(4, 999_000, 10_000)).toBe(3);
    expect(planActiveStep(2, 5_000, 10_000)).toBe(0);
    expect(planActiveStep(5, 5_000, 0)).toBe(0);
  });
});
