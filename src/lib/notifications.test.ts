import { describe, expect, test } from "bun:test";
import { BUILD_NOTICE_COPY, buildNotice, NOTIFY_VIBRATE, notifyBuildReady } from "./notifications";

describe("build notifications", () => {
  test("Hebrew text is exactly as specified", () => {
    expect(BUILD_NOTICE_COPY.he.title).toBe("✅ היצירה שלך מוכנה! ⚡");
    expect(BUILD_NOTICE_COPY.he.body).toBe("קרביו סיים לבנות את הפרויקט – לחץ לצפייה");
  });
  test("every language has a title and body", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(BUILD_NOTICE_COPY[l].title.length).toBeGreaterThan(3);
      expect(BUILD_NOTICE_COPY[l].body.length).toBeGreaterThan(3);
    }
  });
  test("a tap opens the project, the phone vibrates, one alert per project", () => {
    const n = buildNotice("abc", "en");
    expect(n.url).toBe("/build/abc");
    expect(n.options.data).toEqual({ url: "/build/abc" });
    expect(n.options.vibrate).toEqual(NOTIFY_VIBRATE);
    expect(n.options.tag).toBe("cravio-build-abc");
  });
  test("does nothing outside a browser", async () => {
    expect(await notifyBuildReady("abc", "he")).toBe(false);
  });
});
