import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PROJECT_MENU_COPY, projectMenuLayout } from "./project-menu";

const page = readFileSync(new URL("../routes/_authenticated/build.$projectId.tsx", import.meta.url), "utf8");
const header = page.slice(page.indexOf("<header"), page.indexOf("</header>"));

describe("builder project menu", () => {
  it("three groups: project, tools, export; Make Alive lives inside the toolbox", () => {
    const l = projectMenuLayout({ screens: true });
    expect(l.map((g) => g.group)).toEqual(["project", "tools", "export"]);
    expect(l[0]!.ids).toEqual(["rename", "details", "time", "rules", "screens"]);
    expect(l[1]!.ids).toEqual(["hub", "tools", "learn", "brand"]);
    expect(l[2]!.ids).toEqual(["teaser", "native"]);
    expect(page).not.toMatch(/id: "alive"/);
    expect(projectMenuLayout({ screens: false })[0]!.ids).not.toContain("screens");
  });

  it("the top bar keeps only back, name, kind, chat, view/code, live voice and share & publish", () => {
    expect(header).toMatch(/to="\/projects"/); // back
    expect(header).toMatch(/<StudioBadge/);
    expect(header).toMatch(/showChat\(chatHidden\)/);
    expect(header).toMatch(/label=\{spc\.views\}/);
    expect(header).toMatch(/setVoiceOpen\(true\)/);
    expect(header).toMatch(/label=\{bc\.sharePublish\}/);
    // Moved out: store export, the screen-map switch and share-to-edit.
    expect(header).not.toMatch(/setNativeOpen\(true\)\}\s*title=/);
    expect(header).not.toMatch(/label=\{bc\.viewToggle\}/);
    // Share-to-edit opens from the Share & publish window; the bar only shows who is online.
    expect(header).toMatch(/<OwnerCollab[^>]*open=\{collabOpen\}/);
    expect(page).toMatch(/setShareOpen\(false\); setCollabOpen\(true\)/);
  });

  it("group titles in five languages", () => {
    for (const l of ["he", "en", "ar", "ru", "es"] as const) {
      const c = PROJECT_MENU_COPY[l];
      for (const v of [...Object.values(c.groups), c.shareToEdit]) expect(v.trim(), l).not.toBe("");
    }
    expect(PROJECT_MENU_COPY.he.groups).toEqual({ project: "פרויקט", tools: "כלים", export: "ייצוא" });
  });
});
