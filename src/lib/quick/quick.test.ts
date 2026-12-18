import { describe, expect, test } from "bun:test";
import {
  availableCommands,
  isPaletteShortcut,
  matchScore,
  normalize,
  rankItems,
  registerCommand,
  runCommand,
} from "./commands";
import {
  cleanMeta,
  formatDuration,
  messageKey,
  messageLink,
  quoteFor,
  readFeedback,
  readMessageHash,
  toggleFeedback,
  writeFeedback,
} from "./messages";
import { canEnhance, cleanEnhanced, enhanceSystem, typingFrames } from "./enhance";
import {
  MAX_RULES,
  cleanRules,
  readLocalRules,
  rulesBlock,
  rulesColumnMissing,
  writeLocalRules,
} from "./rules";
import { BEZEL, PHONE_H, PHONE_W, phoneScreenSize } from "./phone-frame";
import { QUICK_COPY } from "./copy";
import { forStorage, messagesForRequest, sanitizeAdvisoryMessages } from "../advisory-chat";

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

describe("command palette", () => {
  test("⌘K and Ctrl+K open it, plain K does not", () => {
    expect(isPaletteShortcut({ key: "k", metaKey: true, ctrlKey: false, altKey: false })).toBe(
      true,
    );
    expect(isPaletteShortcut({ key: "K", metaKey: false, ctrlKey: true, altKey: false })).toBe(
      true,
    );
    expect(isPaletteShortcut({ key: "k", metaKey: false, ctrlKey: false, altKey: false })).toBe(
      false,
    );
    expect(isPaletteShortcut({ key: "k", metaKey: false, ctrlKey: true, altKey: true })).toBe(
      false,
    );
  });
  test("ranking: prefix beats word beats substring beats letters", () => {
    expect(matchScore("Settings", "set")).toBeGreaterThan(matchScore("Reset all", "set"));
    expect(matchScore("Open capabilities", "cap")).toBeGreaterThan(matchScore("Recap", "cap"));
    expect(matchScore("Export code", "xpc")).toBeGreaterThan(0);
    expect(matchScore("Export code", "zzz")).toBe(0);
    expect(matchScore("הגדרות", "הגד")).toBeGreaterThan(0);
    expect(normalize("Café")).toBe("cafe");
  });
  test("rankItems filters, orders and caps", () => {
    const items = [
      { id: "a", label: "Arcade", group: "pages" as const },
      { id: "b", label: "Space game", group: "projects" as const },
      { id: "c", label: "Settings", group: "actions" as const, keywords: "preferences" },
    ];
    expect(rankItems(items, "").map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(rankItems(items, "space").map((i) => i.id)).toEqual(["b"]);
    expect(rankItems(items, "pref").map((i) => i.id)).toEqual(["c"]);
    expect(rankItems(items, "", 2)).toHaveLength(2);
  });
  test("pages register commands and remove them on leave", () => {
    let ran = 0;
    const off = registerCommand("export-code", () => ran++);
    expect(availableCommands()).toContain("export-code");
    expect(runCommand("export-code")).toBe(true);
    expect(ran).toBe(1);
    off();
    expect(availableCommands()).not.toContain("export-code");
    expect(runCommand("export-code")).toBe(false);
  });
});

describe("message actions", () => {
  test("meta keeps only sane numbers", () => {
    expect(cleanMeta({ ms: 12345.6, credits: 2 })).toEqual({ ms: 12346, credits: 2 });
    expect(cleanMeta({ ms: -1, credits: "x" })).toBeUndefined();
    expect(cleanMeta(null)).toBeUndefined();
    expect(cleanMeta({ credits: 0 })).toEqual({ credits: 0 });
  });
  test("durations read naturally", () => {
    expect(formatDuration(12_000)).toBe("12s");
    expect(formatDuration(65_000)).toBe("1m 05s");
    expect(formatDuration(3_720_000)).toBe("1h 02m");
    expect(formatDuration(undefined)).toBeNull();
  });
  test("feedback toggles on and off and survives storage", () => {
    const s = mem();
    const k = messageKey(3, "hello");
    let fb = toggleFeedback({}, k, "up");
    expect(fb[k]).toBe("up");
    fb = toggleFeedback(fb, k, "down");
    expect(fb[k]).toBe("down");
    writeFeedback(s, "p1", fb);
    expect(readFeedback(s, "p1")).toEqual(fb);
    expect(toggleFeedback(fb, k, "down")[k]).toBeUndefined();
    expect(messageKey(3, "hello")).not.toBe(messageKey(3, "hello!"));
  });
  test("links and quotes", () => {
    expect(messageLink("https://x.app", "abc", 4)).toBe("https://x.app/build/abc#msg-4");
    expect(readMessageHash("#msg-4")).toBe(4);
    expect(readMessageHash("#other")).toBeNull();
    const q = quoteFor("line one\n```js\ncode\n```\nline two");
    expect(q.startsWith("> line one")).toBe(true);
    expect(q).not.toContain("code");
    expect(q.endsWith("\n\n")).toBe(true);
    expect(quoteFor("x".repeat(900)).length).toBeLessThan(700);
  });
  test("build meta travels with stored and requested chat messages (answers only)", () => {
    expect(
      forStorage({ role: "assistant", content: "done", meta: { ms: 5000, credits: 1 } }).meta,
    ).toEqual({ ms: 5000, credits: 1 });
    expect(forStorage({ role: "user", content: "hi", meta: { ms: 5 } }).meta).toBeUndefined();
    const sent = messagesForRequest([
      { role: "user", content: "a" },
      { role: "assistant", content: "b", meta: { ms: 900 } },
      { role: "user", content: "c" },
    ]);
    expect(sent[1]?.meta).toEqual({ ms: 900 });
    const safe = sanitizeAdvisoryMessages([
      { role: "assistant", content: "x", meta: { ms: 1, credits: 9999 } },
      { role: "user", content: "y" },
    ]);
    expect(safe[0]?.meta).toEqual({ ms: 1 });
  });
});

describe("prompt wand", () => {
  test("asks for a rich spec in the person's language", () => {
    expect(enhanceSystem("he")).toContain("Hebrew");
    expect(enhanceSystem("es")).toContain("Spanish");
  });
  test("cleans model noise", () => {
    expect(cleanEnhanced("```\n# Title\n- **Fast** levels\n```")).toBe("Title\n• Fast levels");
    expect(cleanEnhanced('"quoted"')).toBe("quoted");
  });
  test("needs a couple of characters", () => {
    expect(canEnhance("משחק חלל")).toBe(true);
    expect(canEnhance(" a ")).toBe(false);
    expect(canEnhance("x".repeat(2000))).toBe(false);
  });
  test("typing frames grow to the full text", () => {
    const f = typingFrames(100, 10);
    expect(f).toHaveLength(10);
    expect(f.at(-1)).toBe(100);
    for (let i = 1; i < f.length; i++) expect(f[i]!).toBeGreaterThan(f[i - 1]!);
    expect(typingFrames(3, 40)).toEqual([1, 2, 3]);
    expect(typingFrames(0)).toEqual([0]);
  });
});

describe("project rules", () => {
  test("clean, capped and added to instructions only when set", () => {
    expect(cleanRules("  dark  \r\n")).toBe("dark");
    expect(cleanRules("x".repeat(MAX_RULES + 50))).toHaveLength(MAX_RULES);
    expect(cleanRules(5)).toBe("");
    expect(rulesBlock("")).toBe("");
    expect(rulesBlock("rounded buttons")).toContain("rounded buttons");
    expect(rulesColumnMissing({ message: "column projects.custom_rules does not exist" })).toBe(
      true,
    );
  });
  test("device copy", () => {
    const s = mem();
    writeLocalRules(s, "p", "dark design");
    expect(readLocalRules(s, "p")).toBe("dark design");
    writeLocalRules(s, "p", "");
    expect(readLocalRules(s, "p")).toBe("");
  });
});

describe("phone frame", () => {
  test("fits the box and keeps the phone's shape", () => {
    const p = phoneScreenSize(1000, 700, false);
    expect(p.h).toBeLessThanOrEqual(700 - BEZEL * 2);
    expect(Math.abs(p.w / p.h - PHONE_W / PHONE_H)).toBeLessThan(0.01);
    const l = phoneScreenSize(1000, 700, true);
    expect(l.w).toBeGreaterThan(l.h);
    expect(l.w).toBeLessThanOrEqual(1000 - BEZEL * 2);
    expect(phoneScreenSize(5000, 5000, false).scale).toBe(1);
  });
});

describe("copy", () => {
  test("every language has every string", () => {
    const shape = (o: unknown): unknown =>
      Array.isArray(o)
        ? "array"
        : o && typeof o === "object"
          ? Object.fromEntries(
              Object.entries(o)
                .map(([k, v]) => [k, shape(v)])
                .sort(),
            )
          : typeof o;
    const he = JSON.stringify(shape(QUICK_COPY.he));
    for (const l of ["en", "ar", "ru", "es"] as const)
      expect(JSON.stringify(shape(QUICK_COPY[l]))).toBe(he);
    expect(QUICK_COPY.he.wand.undo).toBe("בטל שיפור");
  });
});
