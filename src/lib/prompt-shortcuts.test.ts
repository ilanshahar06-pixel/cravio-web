import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { promptShortcut, createCtrlTap } from "./prompt-shortcuts";

describe("lone Ctrl tap", () => {
  test("Ctrl alone adds a new line", () => {
    const t = createCtrlTap(); t.down("Control");
    assert.equal(t.up("Control"), true);
  });
  test("Ctrl+Enter does not add a new line", () => {
    const t = createCtrlTap(); t.down("Control"); t.down("Enter");
    assert.equal(t.up("Control"), false);
  });
});

const enter = { key: "Enter", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, isComposing: false, repeat: false };

describe("prompt keyboard shortcuts", () => {
  test("mobile return only inserts a newline", () => {
    assert.equal(promptShortcut({ ...enter, isMobile: true }), null);
    assert.equal(promptShortcut({ ...enter, isMobile: true, ctrlKey: true }), null);
  });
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