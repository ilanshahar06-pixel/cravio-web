import { describe, expect, test } from "bun:test";
import {
  annotateClickables,
  autoLayout,
  clampZoom,
  injectLink,
  scanScreens,
  tokenize,
  wirePath,
  zoomAt,
} from "./screens";
import { readAnchor, readDrag, readStateChange, showScreenHook, stateHook } from "./hooks";
import { CANVAS_COPY } from "./copy";

const APP = `<!DOCTYPE html><html><body>
<div data-screen="home" data-title="Home">
  <h1>Hi</h1>
  <button data-go="settings">Settings ⚙️</button>
  <button id="play">Play</button>
  <!-- <button data-go="ghost">x</button> -->
</div>
<section data-screen="settings">
  <a href="#" data-go="home">Back</a>
  <input type="checkbox"><img src="x.png">
  <div onclick="go('profile')">Profile</div>
</section>
<div data-screen="profile"><button onclick="alert('<b>')">Hi</button></div>
<script>const s = "<button data-go='home'>"; document.querySelector("button")</script>
</body></html>`;

describe("screen scanner", () => {
  test("finds marked screens with titles", () => {
    const m = scanScreens(APP);
    expect(m.marked).toBe(true);
    expect(m.screens.map((s) => s.id)).toEqual(["home", "settings", "profile"]);
    expect(m.screens[0].label).toBe("Home");
    expect(m.screens[1].label).toBe("Settings");
  });

  test("finds links from data-go, onclick and ignores comments and scripts", () => {
    const m = scanScreens(APP);
    const pairs = m.links.map((l) => `${l.from}>${l.to}`);
    expect(pairs).toEqual(["home>settings", "settings>home", "settings>profile"]);
    expect(m.links[0].label).toBe("Settings ⚙️");
  });

  test("tokenizer skips script contents and handles quotes with >", () => {
    const tags = tokenize(`<div title="a>b"><script>if(a<b){}</script></div>`);
    expect(tags.map((t) => (t.closing ? "/" : "") + t.name)).toEqual([
      "div",
      "script",
      "/script",
      "/div",
    ]);
    expect(tags[0].attrs.title).toBe("a>b");
  });

  test("falls back to screen-like ids in older creations", () => {
    const m = scanScreens(
      `<div id="app"><div id="home-screen"><button onclick="show('game-screen')">Go</button></div><div id="game-screen" class="hidden"></div></div>`,
    );
    expect(m.marked).toBe(false);
    expect(m.screens.map((s) => s.id)).toEqual(["home-screen", "game-screen"]);
    expect(m.screens[0].label).toBe("Home");
    expect(m.links).toHaveLength(1);
  });

  test("nothing screen-like means no screens", () => {
    expect(scanScreens("<div><p>hi</p></div>").screens).toEqual([]);
  });
});

describe("link injection", () => {
  test("annotates clickables in source order", () => {
    const out = annotateClickables(APP);
    expect(out).toContain('<button data-cv-i="0" data-go="settings">');
    expect(out).toContain('<button data-cv-i="1" id="play">');
    expect(out).toContain('<a data-cv-i="2" href="#"');
    expect(out).toContain('<div data-cv-i="3" onclick');
    // Scripts and comments are untouched.
    expect(out).toContain(`"<button data-go='home'>"`);
    expect(out).toContain('<!-- <button data-go="ghost">x</button> -->');
  });

  test("adds data-go to the chosen button and the router once", () => {
    const once = injectLink(APP, 1, "profile")!;
    expect(once).toContain('<button data-go="profile" id="play">');
    expect(once.match(/data-cravio-router/g)).toHaveLength(1);
    expect(once.indexOf("data-cravio-router")).toBeLessThan(once.indexOf("</body>"));
    const twice = injectLink(once, 1, "settings")!;
    expect(twice).toContain('<button data-go="settings" id="play">');
    expect(twice.match(/data-cravio-router/g)).toHaveLength(1);
    expect(
      scanScreens(twice).links.some(
        (l) => l.from === "home" && l.to === "settings" && l.anchor === 1,
      ),
    ).toBe(true);
  });

  test("replaces an existing data-go", () => {
    expect(injectLink(APP, 0, "profile")).toContain('<button data-go="profile">Settings');
  });

  test("refuses unsafe targets and missing anchors", () => {
    expect(injectLink(APP, 1, 'x" onclick="evil()')).toBeNull();
    expect(injectLink(APP, 99, "home")).toBeNull();
    expect(injectLink(APP, -1, "home")).toBeNull();
  });
});

describe("canvas geometry", () => {
  test("zoom is clamped to 25–200%", () => {
    expect(clampZoom(0.1)).toBe(0.25);
    expect(clampZoom(5)).toBe(2);
    expect(clampZoom(Number.NaN)).toBe(1);
  });

  test("zooming keeps the point under the cursor still", () => {
    const v = { x: 10, y: 20, z: 1 };
    const n = zoomAt(v, 110, 220, 2);
    expect((110 - n.x) / n.z).toBeCloseTo((110 - v.x) / v.z);
    expect((220 - n.y) / n.z).toBeCloseTo((220 - v.y) / v.z);
  });

  test("auto layout has no overlaps", () => {
    const ps = autoLayout(5, 100, 200);
    const keys = new Set(ps.map((p) => `${p.x},${p.y}`));
    expect(keys.size).toBe(5);
  });

  test("wire path starts and ends at the given points", () => {
    expect(wirePath({ x: 0, y: 0 }, { x: 300, y: 50 })).toMatch(/^M 0 0 C .* 300 50$/);
  });
});

describe("card hooks", () => {
  test("hooks escape the data they embed", () => {
    expect(stateHook({ k: "</script><script>alert(1)</script>" })).not.toContain(
      "</script><script>alert",
    );
    expect(showScreenHook("a</script>", ["a</script>"], true)).not.toContain('a</script>"');
  });

  test("messages from cards are cleaned", () => {
    expect(readAnchor({ __cvAnchor: { i: 3, label: "<b>Go</b>\n", x: 10, y: 20 } })).toEqual({
      i: 3,
      label: " b Go /b  ",
      x: 10,
      y: 20,
    });
    expect(readAnchor({ __cvAnchor: { i: -1 } })).toBeNull();
    expect(readAnchor({ __cvAnchor: { i: 1.5 } })).toBeNull();
    expect(readDrag({ __cvDrag: { x: 1e9, y: 2, up: true } })).toEqual({ x: 5000, y: 2, up: true });
    expect(readStateChange({ __cvState: { k: "score", v: "3" } })).toEqual({ k: "score", v: "3" });
    expect(readStateChange({ __cvState: { k: "score", v: null } })).toEqual({
      k: "score",
      v: null,
    });
    expect(readStateChange({ __cvState: { k: 4, v: "3" } })).toBeNull();
    expect(readStateChange({ __cvState: { k: "x", v: "y".repeat(60_000) } })).toBeNull();
  });
});

describe("canvas copy", () => {
  test("all five languages have every string", () => {
    const keys = Object.keys(CANVAS_COPY.en).sort();
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(CANVAS_COPY[lang]).sort()).toEqual(keys);
      expect(CANVAS_COPY[lang].newScreenPrompt("x", ["home"])).toContain("data-screen");
    }
  });
});
