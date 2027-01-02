import { describe, expect, it } from "vitest";
import {
  DEFAULT_UI_PREFS,
  RESETTABLE_KEYS,
  TEMP_KEYS,
  UI_PREFS_INIT_SCRIPT,
  parseUiPrefs,
  removeKeys,
  startScreenTarget,
  uiPrefsClasses,
} from "./ui-prefs";
import { promptShortcut } from "./prompt-shortcuts";
import { followUpIdeas, FOLLOW_UP_COPY } from "./follow-ups";

describe("browser preferences", () => {
  it("falls back to the defaults for missing, broken or unknown values", () => {
    expect(parseUiPrefs(null)).toEqual(DEFAULT_UI_PREFS);
    expect(parseUiPrefs("not json")).toEqual(DEFAULT_UI_PREFS);
    expect(parseUiPrefs("[1,2]")).toEqual(DEFAULT_UI_PREFS);
    expect(parseUiPrefs(JSON.stringify({ accent: "red", startScreen: "admin", enterKey: 5, reduceMotion: "yes", voice: "robot", voiceSpeed: 9 }))).toEqual(DEFAULT_UI_PREFS);
  });

  it("keeps valid choices", () => {
    const p = parseUiPrefs(JSON.stringify({ reduceMotion: true, highContrast: true, accent: "gold", arcadeMute: true, startScreen: "arcade", defaultModel: "smart", followUps: false, enterKey: "newline", voice: "adam", voiceSpeed: "slow" }));
    expect(p).toEqual({ reduceMotion: true, highContrast: true, accent: "gold", arcadeMute: true, startScreen: "arcade", defaultModel: "smart", followUps: false, enterKey: "newline", voice: "adam", voiceSpeed: "slow" });
  });

  it("puts classes on the page only for non-default choices", () => {
    expect(uiPrefsClasses(DEFAULT_UI_PREFS)).toEqual({ reduceMotion: false, contrast: false, accent: null });
    expect(uiPrefsClasses({ ...DEFAULT_UI_PREFS, reduceMotion: true, highContrast: true, accent: "cyan" })).toEqual({ reduceMotion: true, contrast: true, accent: "cyan" });
  });

  it("the head script only accepts known accents", () => {
    expect(UI_PREFS_INIT_SCRIPT).toContain('"cravio_ui_prefs"');
    expect(UI_PREFS_INIT_SCRIPT).toContain('p.accent==="cyan"||p.accent==="pink"||p.accent==="gold"');
    expect(UI_PREFS_INIT_SCRIPT).not.toContain("innerHTML");
  });
});

describe("start screen", () => {
  const home = { pathname: "/", search: "", hash: "" };
  it("opens the chosen screen from the plain home page, once per visit", () => {
    expect(startScreenTarget({ startScreen: "arcade" }, home, false, false)).toBe("/arcade");
    expect(startScreenTarget({ startScreen: "projects" }, home, true, false)).toBe("/projects");
    expect(startScreenTarget({ startScreen: "arcade" }, home, false, true)).toBeNull();
    expect(startScreenTarget({ startScreen: "home" }, home, true, false)).toBeNull();
  });
  it("never moves guests to My creations, other pages, or links with a query or hash", () => {
    expect(startScreenTarget({ startScreen: "projects" }, home, false, false)).toBeNull();
    expect(startScreenTarget({ startScreen: "arcade" }, { ...home, pathname: "/p/x" }, true, false)).toBeNull();
    expect(startScreenTarget({ startScreen: "arcade" }, { ...home, search: "?ref=a" }, true, false)).toBeNull();
    expect(startScreenTarget({ startScreen: "arcade" }, { ...home, hash: "#type=recovery" }, true, false)).toBeNull();
  });
});

describe("reset and clear", () => {
  it("never clears sign-in, saved accounts, drafts, creations or the cookie answer", () => {
    for (const k of ["cravio_saved_accounts", "cravio_auto_login", "cravio_cookie_consent", "cravio_cookie_prefs", "cravio_personal_scores", "cravio_project_org", "cravio_device_id"]) {
      expect(RESETTABLE_KEYS).not.toContain(k);
      expect(TEMP_KEYS).not.toContain(k);
    }
    expect(RESETTABLE_KEYS).toContain("cravio_ui_prefs");
    expect(TEMP_KEYS).toContain("cravio_arcade_searches");
  });
  it("removes the keys and survives blocked storage", () => {
    const removed: string[] = [];
    expect(removeKeys(["a", "b"], { removeItem: (k) => void removed.push(k) })).toBe(2);
    expect(removed).toEqual(["a", "b"]);
    expect(removeKeys(["a"], null)).toBe(0);
    expect(removeKeys(["a"], { removeItem: () => { throw new Error("blocked"); } })).toBe(0);
  });
});

describe("Enter key setting", () => {
  const enter = { key: "Enter", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, isComposing: false, repeat: false };
  it("send mode: Enter sends, Shift+Enter is a new line (unchanged)", () => {
    expect(promptShortcut({ ...enter, enterKey: "send" })).toBe("submit");
    expect(promptShortcut({ ...enter })).toBe("submit");
    expect(promptShortcut({ ...enter, shiftKey: true, enterKey: "send" })).toBeNull();
  });
  it("new-line mode: Enter is a new line, Ctrl/⌘+Enter sends", () => {
    expect(promptShortcut({ ...enter, enterKey: "newline", voice: "adam" })).toBeNull();
    expect(promptShortcut({ ...enter, ctrlKey: true, enterKey: "newline", voice: "adam" })).toBe("submit");
    expect(promptShortcut({ ...enter, metaKey: true, enterKey: "newline", voice: "adam" })).toBe("submit");
  });
  it("phones always get a new line", () => {
    expect(promptShortcut({ ...enter, isMobile: true, ctrlKey: true, enterKey: "newline", voice: "adam" })).toBeNull();
  });
});

describe("follow-up ideas", () => {
  it("game ideas for games, app ideas for the rest, in every core language", () => {
    const game = "<canvas id=c></canvas><script>requestAnimationFrame(loop); let score=0;</script>";
    expect(followUpIdeas(game, "en")).toEqual(FOLLOW_UP_COPY.en.game);
    expect(followUpIdeas("<h1>Todo list</h1>", "he")).toEqual(FOLLOW_UP_COPY.he.app);
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(followUpIdeas(null, l)).toHaveLength(3);
  });
});
