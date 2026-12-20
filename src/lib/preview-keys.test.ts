import { describe, expect, test } from "bun:test";
import {
  GAME_KEY_CODES,
  isTyping,
  keyMessage,
  shouldForward,
  KEYBOARD_BRIDGE_HOOK,
} from "./preview-keys";

const key = (code: string, extra: Record<string, unknown> = {}) => ({
  code,
  key: code,
  keyCode: 37,
  which: 37,
  type: "keydown",
  ...extra,
});

describe("game keys in the preview", () => {
  test("arrows, space, WASD and Enter go to the game while the preview is active", () => {
    for (const c of [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "Enter",
    ])
      expect(shouldForward(key(c), true)).toBe(true);
    expect(GAME_KEY_CODES.has("KeyQ")).toBe(false);
  });
  test("key up is forwarded too, so holding a key keeps moving", () => {
    expect(shouldForward(key("ArrowLeft", { type: "keyup" }), true)).toBe(true);
  });
  test("nothing is forwarded when the preview is not active", () => {
    expect(shouldForward(key("ArrowUp"), false)).toBe(false);
  });
  test("typing in the builder and shortcuts stay with the builder", () => {
    expect(shouldForward(key("Space", { target: { tagName: "TEXTAREA" } }), true)).toBe(false);
    expect(shouldForward(key("KeyS", { target: { tagName: "INPUT" } }), true)).toBe(false);
    expect(
      shouldForward(key("KeyS", { target: { tagName: "DIV", isContentEditable: true } }), true),
    ).toBe(false);
    expect(shouldForward(key("KeyS", { ctrlKey: true }), true)).toBe(false);
    expect(isTyping({ tagName: "BUTTON" } as never)).toBe(false);
  });
  test("the message carries key, code, keyCode and which", () => {
    expect(keyMessage(key("ArrowLeft", { which: 0 }))).toEqual({
      __cravioKey: {
        type: "keydown",
        key: "ArrowLeft",
        code: "ArrowLeft",
        keyCode: 37,
        which: 37,
        repeat: false,
        shiftKey: false,
      },
    });
  });
  test("the bridge only listens to the builder page", () => {
    expect(KEYBOARD_BRIDGE_HOOK).toContain("e.source!==parent");
    expect(KEYBOARD_BRIDGE_HOOK).toContain("keyCode");
  });
});
