import { describe, expect, test } from "bun:test";
import { isTypingTarget, previewControlsFor, shortcutFor, themeHook } from "./preview-controls";

const opts = { typing: false, devices: true, inspect: true, fullscreen: false, picking: false };

describe("preview controls", () => {
  test("devices and inspect only for web apps", () => {
    expect(previewControlsFor("apps", false)).toEqual({
      devices: true,
      inspect: true,
      annotate: true,
      magic: true,
    });
    expect(previewControlsFor("apps", true)).toEqual({
      devices: false,
      inspect: true,
      annotate: true,
      magic: true,
    });
    for (const s of ["music", "video", "podcast"] as const)
      expect(previewControlsFor(s, false)).toEqual({
        devices: false,
        inspect: false,
        annotate: false,
        magic: false,
      });
    for (const s of ["slides", "3d"] as const)
      expect(previewControlsFor(s, false)).toEqual({
        devices: false,
        inspect: false,
        annotate: true,
        magic: false,
      });
  });

  test("shortcuts", () => {
    expect(shortcutFor({ key: "f" }, opts)).toBe("fullscreen");
    expect(shortcutFor({ key: "F" }, opts)).toBe("fullscreen");
    expect(shortcutFor({ key: "i" }, opts)).toBe("inspect");
    expect(shortcutFor({ key: "1" }, opts)).toBe("desktop");
    expect(shortcutFor({ key: "2" }, opts)).toBe("phone");
    expect(shortcutFor({ key: "x" }, opts)).toBeNull();
    expect(shortcutFor({ key: "t" }, { ...opts, annotate: true })).toBe("text");
    expect(shortcutFor({ key: "d" }, { ...opts, annotate: true })).toBe("draw");
    expect(shortcutFor({ key: "s" }, { ...opts, annotate: false })).toBeNull();
    expect(shortcutFor({ key: "Escape" }, { ...opts, tool: true })).toBe("exit");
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

describe("device preview switcher", () => {
  test("desktop, tablet (768) and phone (390)", async () => {
    const { PREVIEW_DEVICES, DEVICE_WIDTH, deviceMaxWidth, shortcutFor, nextPreviewTheme } = await import("./preview-controls");
    expect(PREVIEW_DEVICES).toEqual(["desktop", "tablet", "phone"]);
    expect(DEVICE_WIDTH).toEqual({ desktop: null, tablet: 768, phone: 390 });
    expect(deviceMaxWidth("tablet")).toBe("768px");
    expect(deviceMaxWidth("phone")).toBe("390px");
    expect(deviceMaxWidth("desktop")).toBe("100%");
    const opts = { typing: false, devices: true, inspect: true, fullscreen: false, picking: false };
    expect(shortcutFor({ key: "3" }, opts)).toBe("tablet");
    expect(shortcutFor({ key: "3" }, { ...opts, devices: false })).toBeNull();
    // Light system: auto → dark → back to auto. Dark system: auto → light → auto.
    expect(nextPreviewTheme("auto", false)).toBe("dark");
    expect(nextPreviewTheme("dark", false)).toBe("auto");
    expect(nextPreviewTheme("light", false)).toBe("dark");
    expect(nextPreviewTheme("auto", true)).toBe("light");
    expect(nextPreviewTheme("light", true)).toBe("auto");
    expect(nextPreviewTheme("dark", true)).toBe("light");
  });
});

describe("preview theme: one place, clean frame", () => {
  test("the frame has a background before the creation loads", async () => {
    const { previewFrameBg } = await import("./preview-controls");
    expect(previewFrameBg("dark")).toBe("bg-[#0b0814]");
    expect(previewFrameBg("light")).toBe("bg-white");
    expect(previewFrameBg("auto")).toMatch(/bg-foreground/);
  });

  test("the theme toggle lives only in the preview's ••• menu, with an explanation", async () => {
    const { readFileSync } = await import("node:fs");
    const more = readFileSync(new URL("../components/PreviewFloatingControls.tsx", import.meta.url), "utf8");
    expect(more).toContain("nextPreviewTheme(theme, systemDark)");
    expect(more).toMatch(/bc\.themeHint/);
    const bar = readFileSync(new URL("../components/builder/PreviewAddressBar.tsx", import.meta.url), "utf8");
    expect(bar).not.toMatch(/onTheme|nextPreviewTheme/);
    const page = readFileSync(new URL("../routes/_authenticated/build.$projectId.tsx", import.meta.url), "utf8");
    expect(page.match(/onTheme=/g)).toHaveLength(1);
  });
});
