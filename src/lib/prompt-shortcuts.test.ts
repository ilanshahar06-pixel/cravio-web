import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { promptShortcut } from "./prompt-shortcuts";

const enter = { key: "Enter", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, isComposing: false, repeat: false };

describe("prompt keyboard shortcuts", () => {
  test("Enter submits a request, including requests queued during generation", () => {
    assert.equal(promptShortcut(enter), "submit");
  });
  test("Ctrl+Enter stops instead of submitting", () => {
    assert.equal(promptShortcut({ ...enter, ctrlKey: true }), "stop");
  });
  test("Shift+Enter preserves multiline writing", () => {
    assert.equal(promptShortcut({ ...enter, shiftKey: true }), null);
  });
  test("composition and held Enter do not submit", () => {
    assert.equal(promptShortcut({ ...enter, isComposing: true }), null);
    assert.equal(promptShortcut({ ...enter, repeat: true }), null);
  });
});