import { describe, expect, test } from "bun:test";
import { formatElapsed } from "./elapsed";

describe("formatElapsed", () => {
  test("seconds under a minute, then minutes and two-digit seconds", () => {
    expect(formatElapsed(42_400, "en")).toBe("42s");
    expect(formatElapsed(67_000, "en")).toBe("1m 07s");
    expect(formatElapsed(67_000, "he")).toBe("1 דק׳ ו-07 שנ׳");
    expect(formatElapsed(125_000, "ru")).toBe("2 мин 05 с");
    expect(formatElapsed(-5, "es")).toBe("0 s");
  });
});
