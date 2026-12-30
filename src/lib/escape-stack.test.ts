import { describe, expect, it, vi } from "vitest";
import { escapeStackSize, onEscapeKey, pushEscape } from "./escape-stack";

const key = (k = "Escape") => ({ key: k, defaultPrevented: false, isComposing: false, preventDefault: vi.fn(), stopPropagation: vi.fn() });
const noRadix = { querySelector: () => null };

describe("Esc closes the topmost overlay", () => {
  it("closes only the newest open overlay, then the one under it", () => {
    const a = vi.fn();
    const b = vi.fn();
    const offA = pushEscape(a);
    const offB = pushEscape(b);
    expect(onEscapeKey(key(), noRadix)).toBe(true);
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
    offB();
    expect(onEscapeKey(key(), noRadix)).toBe(true);
    expect(a).toHaveBeenCalledTimes(1);
    offA();
    expect(escapeStackSize()).toBe(0);
    expect(onEscapeKey(key(), noRadix)).toBe(false);
  });

  it("ignores other keys, IME input and an open Radix menu", () => {
    const a = vi.fn();
    const off = pushEscape(a);
    expect(onEscapeKey(key("Enter"), noRadix)).toBe(false);
    expect(onEscapeKey({ ...key(), isComposing: true }, noRadix)).toBe(false);
    expect(onEscapeKey(key(), { querySelector: () => ({}) as Element })).toBe(false);
    expect(a).not.toHaveBeenCalled();
    off();
  });
});
