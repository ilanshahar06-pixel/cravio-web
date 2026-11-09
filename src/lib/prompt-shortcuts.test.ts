import { describe, expect, test } from "bun:test";
import { promptShortcut } from "./prompt-shortcuts";

const enter = { key: "Enter", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, isComposing: false, repeat: false };

describe("prompt keyboard shortcuts", () => {
  test("Enter submits a request, including requests queued during generation", () => {
    expect(promptShortcut(enter)).toBe("submit");
  });
  test("Ctrl+Enter stops instead of submitting", () => {
    expect(promptShortcut({ ...enter, ctrlKey: true })).toBe("stop");
  });
  test("Shift+Enter preserves multiline writing", () => {
    expect(promptShortcut({ ...enter, shiftKey: true })).toBeNull();
  });
  test("composition and held Enter do not submit", () => {
    expect(promptShortcut({ ...enter, isComposing: true })).toBeNull();
    expect(promptShortcut({ ...enter, repeat: true })).toBeNull();
  });
});