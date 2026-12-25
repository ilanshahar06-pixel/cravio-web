import { describe, expect, test } from "bun:test";
import { advisoryFirstWordsMs } from "./advisory-timing";

describe("advisory failover timing", () => {
  test("silent failover after 4.5s (advisory) and 2.5s (quick / voice)", () => {
    expect(advisoryFirstWordsMs(false)).toBe(4_500);
    expect(advisoryFirstWordsMs(true)).toBe(2_500);
  });
});
