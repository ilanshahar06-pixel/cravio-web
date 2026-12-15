import { describe, expect, test } from "bun:test";
import { jumpButtonFor, scrollAfterChange, scrollTargetFor, type ChatShape } from "./chat-scroll";

const s = (count: number, lastRole: ChatShape["lastRole"], loading = false): ChatShape => ({
  count,
  lastRole,
  loading,
});

describe("chat scroll", () => {
  test("sending a message always shows it", () => {
    expect(scrollAfterChange(s(2, "assistant"), s(3, "user", true), false)).toBe("bottom");
  });
  test("a new answer opens at its first line, only for someone following along", () => {
    expect(scrollAfterChange(s(3, "user", true), s(4, "assistant", true), true)).toBe("answer");
    expect(scrollAfterChange(s(3, "user", true), s(4, "assistant", true), false)).toBeNull();
  });
  test("a growing answer never moves the page", () => {
    expect(scrollAfterChange(s(4, "assistant", true), s(4, "assistant", true), true)).toBeNull();
    expect(scrollAfterChange(s(4, "assistant", true), s(4, "assistant", false), true)).toBeNull();
  });
  test("opening a chat lands at its end", () => {
    expect(scrollAfterChange(s(0, null), s(6, "assistant"), false)).toBe("bottom");
    expect(scrollAfterChange(s(0, null), s(0, null), true)).toBeNull();
  });
  test("jump button", () => {
    expect(jumpButtonFor(900, false)).toBe("down");
    expect(jumpButtonFor(61, true)).toBe("down");
    expect(jumpButtonFor(59, true)).toBe("up");
    expect(jumpButtonFor(10, true)).toBe("up");
    expect(jumpButtonFor(10, false)).toBeNull();
  });
  test("scrolling to a message leaves room for the header", () => {
    expect(scrollTargetFor(1000, 300, 0, 80)).toBe(1220);
    expect(scrollTargetFor(500, 120, 100, 12)).toBe(508);
    expect(scrollTargetFor(0, -50, 0, 80)).toBe(0);
  });
});
