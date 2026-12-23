import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  DEFAULT_THEME, THEME_COPY, THEME_INIT_SCRIPT, THEME_KEY, THEME_VARS, applyThemeTo, isThemeMode,
  readTheme, resolveTheme, toggledTheme, writeTheme,
} from "./theme";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};
const fakeRoot = () => {
  const classes = new Set<string>(["dark"]);
  return {
    classes,
    classList: { add: (c: string) => void classes.add(c), remove: (...c: string[]) => c.forEach((x) => classes.delete(x)), toggle: (c: string) => classes.has(c) },
    dataset: {} as Record<string, string | undefined>,
    style: { colorScheme: "" },
  };
};

describe("theme modes", () => {
  test("dark, light and system resolve correctly", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(toggledTheme("dark")).toBe("light");
    expect(toggledTheme("light")).toBe("dark");
    expect(isThemeMode("system")).toBe(true);
    expect(isThemeMode("blue")).toBe(false);
  });
  test("applying sets one class, data-theme and the native color scheme", () => {
    const r = fakeRoot();
    applyThemeTo(r, "light");
    expect([...r.classes]).toEqual(["light"]);
    expect(r.dataset.theme).toBe("light");
    expect(r.style.colorScheme).toBe("light");
    applyThemeTo(r, "dark");
    expect([...r.classes]).toEqual(["dark"]);
  });
});

describe("theme storage", () => {
  test("saves and reads back every mode", () => {
    const st = mem();
    for (const m of ["light", "dark", "system"] as const) {
      writeTheme(st, m);
      expect(readTheme(st)).toBe(m);
    }
    // The default isn't stored at all.
    expect(st.m.has(THEME_KEY)).toBe(false);
  });
  test("junk, missing or blocked storage falls back to Auto (follow the device)", () => {
    expect(DEFAULT_THEME).toBe("system");
    const st = mem();
    st.m.set(THEME_KEY, "neon-pink");
    expect(readTheme(st)).toBe("system");
    expect(readTheme(null)).toBe("system");
    expect(readTheme({ getItem: () => { throw new Error("blocked"); } })).toBe("system");
  });
  test("the head script applies the saved theme before paint", () => {
    const run = (saved: string | null, prefersLight: boolean) => {
      const r = fakeRoot();
      const fn = new Function("localStorage", "window", "document", THEME_INIT_SCRIPT);
      fn({ getItem: (k: string) => (k === THEME_KEY ? saved : null) }, { matchMedia: () => ({ matches: prefersLight }) }, { documentElement: r });
      return [...r.classes].join();
    };
    // Nothing chosen yet: the device decides, before the first paint.
    expect(run(null, true)).toBe("light");
    expect(run(null, false)).toBe("dark");
    expect(run("dark", true)).toBe("dark");
    expect(run("light", false)).toBe("light");
    expect(run("system", true)).toBe("light");
    expect(run("system", false)).toBe("dark");
  });
});

describe("theme colors", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const block = (selector: RegExp) => {
    const m = css.match(selector);
    return m ? m[1]! : "";
  };
  const dark = block(/:root\s*\{([\s\S]*?)\n\}/);
  const light = block(/html\.light\s*\{([\s\S]*?)\n\}/);
  test("both themes define every color variable", () => {
    expect(dark.length).toBeGreaterThan(100);
    expect(light.length).toBeGreaterThan(100);
    for (const v of THEME_VARS) {
      expect(dark).toContain(`--${v}:`);
      expect(light).toContain(`--${v}:`);
    }
  });
  test("light mode uses the requested Pearl Glass values", () => {
    expect(light).toContain("--background: oklch(0.97 0.01 285)");
    expect(light).toContain("--card: oklch(0.99 0.01 285 / 0.85)");
    expect(light).toContain("--foreground: oklch(0.18 0.03 285)");
    expect(light).toContain("--border: oklch(0.68 0.18 295 / 0.18)");
  });
  test("copy in 5 languages", () => {
    const keys = Object.keys(THEME_COPY.en).sort();
    for (const c of Object.values(THEME_COPY)) expect(Object.keys(c).sort()).toEqual(keys);
  });
});

describe("synced appearance", () => {
  test("only a real choice (themeV 2) follows the account; old auto-saved dark is ignored", async () => {
    const { readExperiencePrefs, THEME_SYNC_VERSION } = await import("./account-sync");
    expect(readExperiencePrefs({ cravio_device_prefs: { theme: "dark" } })?.theme).toBeUndefined();
    expect(readExperiencePrefs({ cravio_device_prefs: { theme: "light", themeV: THEME_SYNC_VERSION } })?.theme).toBe("light");
    expect(readExperiencePrefs({ cravio_device_prefs: { theme: "system", themeV: THEME_SYNC_VERSION } })?.theme).toBe("system");
  });
  test("the header menu is labelled in every language", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) expect(THEME_COPY[lang].menu.length).toBeGreaterThan(5);
  });
});
