import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { autoCreationName, dateContextPrompt, isAutoName, localDateParts, nameFromRequest, shortTitle } from "./build-context";
import { sumOpens } from "./analytics/creation-stats";
import { HOME_COPY_TABLE } from "@/components/CravioHome";

describe("date context for every build and edit", () => {
  // 22:30 UTC on Wednesday 30 Dec 2026 is already Thursday 31 Dec in Jerusalem (UTC+2).
  const now = new Date("2026-12-30T22:30:00Z");

  it("uses the person's time zone: date, weekday and year", () => {
    expect(localDateParts(now, { tz: "Asia/Jerusalem", offsetMin: 120 })).toMatchObject({ iso: "2026-12-31", weekday: "Thursday", year: 2026, zone: "Asia/Jerusalem (UTC+02:00)" });
    expect(localDateParts(now, { tz: "America/Los_Angeles", offsetMin: -480 })).toMatchObject({ iso: "2026-12-30", weekday: "Wednesday", zone: "America/Los_Angeles (UTC-08:00)" });
  });

  it("falls back to the offset, then to UTC, and ignores a made-up zone", () => {
    expect(localDateParts(now, { offsetMin: 120 }).iso).toBe("2026-12-31");
    expect(localDateParts(now, { tz: "Not/AZone", offsetMin: 120 })).toMatchObject({ iso: "2026-12-31", zone: "UTC+02:00" });
    expect(localDateParts(now, undefined)).toMatchObject({ iso: "2026-12-30", zone: "UTC" });
    expect(localDateParts(now, { offsetMin: 99999 }).zone).toBe("UTC");
  });

  it("tells the AI the date and to compute 'today' with new Date() inside creations", () => {
    const p = dateContextPrompt(new Date("2027-01-01T08:00:00Z"), { tz: "Europe/Madrid", offsetMin: 60 });
    expect(p).toContain("Today is Friday, January 1, 2027 (2027-01-01). The year is 2027. Time zone: Europe/Madrid (UTC+01:00).");
    expect(p).toMatch(/ALWAYS compute "today".*new Date\(\)/);
    expect(p).toMatch(/NEVER hardcode today's date or the current year/);
  });

  it("is added to the build system prompt, and the browser sends its clock", () => {
    const server = readFileSync(new URL("./projects.functions.ts", import.meta.url), "utf8");
    expect(server).toMatch(/\+ dateContextPrompt\(new Date\(\), data\.clock\)/);
    expect(server).toMatch(/clock: z\.object\(\{ tz: z\.string\(\)\.max\(64\)/);
    const client = readFileSync(new URL("./background-jobs.ts", import.meta.url), "utf8");
    expect(client).toMatch(/clock: readClientClock\(\)/);
  });
});

describe("automatic names", () => {
  it("takes a short name from the creation's title", () => {
    expect(shortTitle("Neon Racer - The Ultimate Edition | Play now")).toBe("Neon Racer");
    expect(shortTitle("Galaxy Defender: Rise of the Bosses")).toBe("Galaxy Defender");
    expect(shortTitle("משחק החלל הגדול של דני והחברים")).toBe("משחק החלל הגדול של");
    expect(shortTitle("  ")).toBeNull();
  });

  it("or 2–4 words of the request without the filler", () => {
    expect(nameFromRequest("תבנה לי משחק חלל עם אויבים ובוסים")).toBe("חלל עם אויבים ובוסים");
    expect(nameFromRequest("Build me a snake game with neon colors")).toBe("snake neon colors");
    expect(nameFromRequest("сделай мне игру змейка")).toBe("змейка");
  });

  it("knows Cravio's own names from names people chose", () => {
    expect(isAutoName("יצירה חדשה", "x")).toBe(true);
    expect(isAutoName("New creation", "x")).toBe(true);
    expect(isAutoName("Build me a snake game with neon…", "Build me a snake game with neon colors and a score")).toBe(true);
    expect(isAutoName("תבנה לי משחק חלל עם אויבים ובוסים", "תבנה לי משחק חלל עם אויבים ובוסים")).toBe(true);
    expect(isAutoName("Snake Deluxe", "Build me a snake game")).toBe(false);
  });

  it("renames after the first build only, and never a chosen name", () => {
    const html = "<html><head><title>Snake Neon Arena - v2</title></head></html>";
    const prompt = "Build me a snake game with neon colors";
    expect(autoCreationName({ current: prompt, firstBuild: true, prompt, html })).toBe("Snake Neon Arena");
    expect(autoCreationName({ current: "יצירה חדשה", firstBuild: false, prompt, html })).toBe("Snake Neon Arena");
    expect(autoCreationName({ current: "My Snake", firstBuild: true, prompt, html })).toBeUndefined();
    expect(autoCreationName({ current: prompt, firstBuild: false, prompt, html })).toBeUndefined();
    expect(autoCreationName({ current: "יצירה חדשה", firstBuild: true, prompt: "תבנה לי משחק חלל עם אויבים", html: "<p>no title</p>" })).toBe("חלל עם אויבים");
  });
});

describe("views counter", () => {
  it("adds up daily rows (each device once per day), ignoring bad values", () => {
    expect(sumOpens([{ opens: 3 }, { opens: 2 }, { opens: null }, { opens: -4 }])).toBe(5);
    expect(sumOpens([])).toBe(0);
  });

  it("the /p page reads the daily views and refreshes after its own visit is counted", () => {
    const page = readFileSync(new URL("../routes/p.$publishSlug.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/useServerFn\(getViewCount\)/);
    expect(page).toMatch(/queryKey: \["views", slug\]/);
    const hook = readFileSync(new URL("../hooks/useCreationEvents.ts", import.meta.url), "utf8");
    expect(hook).toMatch(/invalidateQueries\(\{ queryKey: \["views", target\.slug\] \}\)/);
  });

  it("the game sits between the bars (never under them), and fills the height when they are closed", () => {
    const page = readFileSync(new URL("../routes/p.$publishSlug.tsx", import.meta.url), "utf8");
    // One column: top bar, the creation (min-h-0 flex-1), the phone bar; the bars only when showHud.
    expect(page).toContain('className="fixed inset-0 flex flex-col overflow-hidden');
    expect(page).toContain('<div className="relative min-h-0 flex-1">{frame}{branded && <BoltWatermark />}</div>');
    expect(page).toMatch(/\{showHud && \(\s*<div className="relative z-20 shrink-0 px-2 pt-2"/);
    expect(page).toMatch(/\{showHud && \(\s*<div className="relative z-20 shrink-0 px-2 pb-2 pt-1\.5 lg:hidden"/);
  });
});

describe("home text", () => {
  it("about a minute, and only game examples, in all five languages", () => {
    expect(HOME_COPY_TABLE.he.sub).toContain("תוך כדקה");
    expect(HOME_COPY_TABLE.en.sub).toContain("in about a minute");
    expect(HOME_COPY_TABLE.ar.sub).toContain("دقيقة");
    expect(HOME_COPY_TABLE.ru.sub).toContain("минуту");
    expect(HOME_COPY_TABLE.es.sub).toContain("un minuto");
    const game = { he: /משחק/, en: /game|shooter|platformer/i, ar: /لعبة/, ru: /игр|шутер|гонку|платформер/i, es: /juego/i } as const;
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      expect(HOME_COPY_TABLE[l].sub).not.toMatch(/שניות|seconds|ثوان|секунд|segundos/);
      for (const p of HOME_COPY_TABLE[l].placeholders) expect(p, `${l}: ${p}`).toMatch(game[l]);
    }
  });
});
