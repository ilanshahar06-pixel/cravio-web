import { describe, expect, test } from "bun:test";
import { formatMessageTime, readAt } from "./message-time";

describe("message time", () => {
  const now = new Date(2026, 11, 21, 18, 0);
  test("today and yesterday", () => {
    expect(formatMessageTime(new Date(2026, 11, 21, 17, 25).toISOString(), now, "en", "en-US")).toBe("Today at 5:25 PM");
    expect(formatMessageTime(new Date(2026, 11, 20, 9, 2).toISOString(), now, "en", "en-US")).toBe("Yesterday at 9:02 AM");
    expect(formatMessageTime(new Date(2026, 11, 21, 17, 25).toISOString(), now, "he", "he-IL")).toBe("היום בשעה 17:25");
  });
  test("older dates", () => {
    expect(formatMessageTime(new Date(2026, 11, 3, 14, 0).toISOString(), now, "en", "en-US")).toBe("Dec 3 at 2:00 PM");
    expect(formatMessageTime(new Date(2025, 0, 3, 14, 0).toISOString(), now, "en", "en-US")).toContain("2025");
  });
  test("bad input", () => {
    expect(readAt("nope")).toBeUndefined();
    expect(readAt(5)).toBeUndefined();
    expect(readAt("2026-12-21T10:00:00.000Z")).toBe("2026-12-21T10:00:00.000Z");
    expect(formatMessageTime("x", now, "en", "en-US")).toBeNull();
  });
});
