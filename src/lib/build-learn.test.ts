import { describe, expect, test } from "bun:test";
import "@/lib/i18n-phrases/full/all";
import { BUILD_LEARN_KEY, isBuildSummary, LEARN_COPY, learnCard, learnTraits, readBuildLearn, writeBuildLearn } from "./build-learn";

function memory(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}

describe("Build & Learn", () => {
  test("off by default, on the server and without storage (hydration-safe)", () => {
    expect(readBuildLearn(memory())).toBe(false);
    expect(readBuildLearn(null)).toBe(false);
    expect(readBuildLearn(undefined)).toBe(false);
    expect(readBuildLearn({ getItem: () => { throw new Error("blocked"); }, setItem: () => {} })).toBe(false);
  });

  test("the choice is kept on the device", () => {
    const s = memory();
    writeBuildLearn(true, s);
    expect(s.m.get(BUILD_LEARN_KEY)).toBe("1");
    expect(readBuildLearn(s)).toBe(true);
    writeBuildLearn(false, s);
    expect(readBuildLearn(s)).toBe(false);
  });

  test("traits come from the code", () => {
    const t = learnTraits("<canvas></canvas><script>requestAnimationFrame(f);addEventListener('keydown',k);localStorage.setItem('a','1')</script>");
    expect(t).toMatchObject({ canvas: true, loop: true, keys: true, saves: true, touch: false });
  });

  test("3 plain-language bullets (layout, interaction, logic) and one tweak", () => {
    const game = learnCard("<canvas></canvas><script>requestAnimationFrame(f);addEventListener('keydown',k);ontouchstart=1;var score=0;</script>", "en");
    expect(game.bullets).toHaveLength(3);
    expect(game.bullets[0]).toMatch(/canvas/);
    expect(game.bullets[1]).toMatch(/keyboard or by touch/);
    expect(game.bullets[2]).toMatch(/game loop/);
    expect(game.tweak).toBe(LEARN_COPY.en.tweak.score);
    const page = learnCard("<div style='display:grid'><button onclick='x()'>Hi</button></div>", "he");
    expect(page.bullets[0]).toBe(LEARN_COPY.he.layout.grid);
    expect(page.bullets[1]).toBe(LEARN_COPY.he.interaction.clicks);
  });

  test("the build summary's own idea is preferred as the tweak", () => {
    const card = learnCard("<div></div>", "en", "Built a todo app.\n💡 Try: add due dates with reminders");
    expect(card.tweak).toBe("add due dates with reminders");
  });

  test("only build summaries get the card", () => {
    expect(isBuildSummary("🎨 I built a neon snake game.")).toBe(true);
    expect(isBuildSummary("🛠️ Fixed the score bug.")).toBe(true);
    expect(isBuildSummary("Paris is the capital of France.")).toBe(false);
    // The playtest report that follows a build is not a summary, so the card stays on the summary.
    expect(isBuildSummary("🤖 Cravio's playtester played it on a virtual phone: 2 console errors.")).toBe(false);
  });

  test("copy in the 5 core languages; fully translated languages get theirs", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) expect(LEARN_COPY[l].title.length).toBeGreaterThan(3);
    expect(LEARN_COPY.he.title).toBe("בנה ולמד");
    expect(LEARN_COPY.de.title).toBe("Bauen & Lernen");
  });
});
