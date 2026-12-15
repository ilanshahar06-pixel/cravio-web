import { describe, expect, test } from "bun:test";
import { isTypingTarget, previewControlsFor, shortcutFor, themeHook } from "./preview-controls";

const opts = { typing: false, devices: true, inspect: true, fullscreen: false, picking: false };

describe("preview controls", () => {
  test("devices and inspect only for web apps", () => {
    expect(previewControlsFor("apps", false)).toEqual({ devices: true, inspect: true });
    expect(previewControlsFor("apps", true)).toEqual({ devices: false, inspect: true });
    for (const s of ["music", "video", "podcast", "slides", "3d"] as const)
      expect(previewControlsFor(s, false)).toEqual({ devices: false, inspect: false });
  });

  test("shortcuts", () => {
    expect(shortcutFor({ key: "f" }, opts)).toBe("fullscreen");
    expect(shortcutFor({ key: "F" }, opts)).toBe("fullscreen");
    expect(shortcutFor({ key: "i" }, opts)).toBe("inspect");
    expect(shortcutFor({ key: "1" }, opts)).toBe("desktop");
    expect(shortcutFor({ key: "2" }, opts)).toBe("phone");
    expect(shortcutFor({ key: "x" }, opts)).toBeNull();
  });

  test("no shortcuts while typing, with modifiers, or for hidden controls", () => {
    expect(shortcutFor({ key: "f" }, { ...opts, typing: true })).toBeNull();
    expect(shortcutFor({ key: "f", ctrlKey: true }, opts)).toBeNull();
    expect(shortcutFor({ key: "i" }, { ...opts, inspect: false })).toBeNull();
    expect(shortcutFor({ key: "2" }, { ...opts, devices: false })).toBeNull();
  });

  test("Escape leaves inspect or fullscreen, even while typing", () => {
    expect(shortcutFor({ key: "Escape" }, { ...opts, picking: true, typing: true })).toBe("exit");
    expect(shortcutFor({ key: "Escape" }, opts)).toBeNull();
  });

  test("typing targets", () => {
    expect(
      isTypingTarget({ tagName: "TEXTAREA", isContentEditable: false } as unknown as EventTarget),
    ).toBe(true);
    expect(
      isTypingTarget({ tagName: "BUTTON", isContentEditable: false } as unknown as EventTarget),
    ).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  test("theme script", () => {
    expect(themeHook("auto")).toBe("");
    expect(themeHook("dark")).toContain('toggle("dark",true)');
    expect(themeHook("light")).toContain('colorScheme="light"');
  });
});
