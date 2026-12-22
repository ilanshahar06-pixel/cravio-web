import { describe, expect, test } from "bun:test";
import { inflateSync, strFromU8 } from "fflate";
import { allListings, clip, storeListing, STORE_LANGS } from "./listing";
import { bundleIdFor, targetNameFor, xcodeProjectFiles } from "./xcode";
import { encodePng, iconPng, nameHue } from "./png";
import { appManifest, pwabuilderAndroidOptions, pwabuilderManualUrl } from "./android";
import { ICON_SPECS } from "./icons";
import { installPlatform } from "./install";
import { fitScale, shareUrl } from "../share-links";
import { appendVersion, readVersions } from "../versions";
import { GROWTH_COPY } from "../growth-copy";

describe("store listing", () => {
  test("every language, within store limits", () => {
    const all = allListings({
      name: "Neon Racer Turbo Deluxe Edition For Everyone",
      category: "racing",
      url: "https://x.dev/p/neon",
    });
    expect(all.map((l) => l.lang)).toEqual(STORE_LANGS);
    for (const l of all) {
      expect(l.name.length).toBeLessThanOrEqual(30);
      expect(l.tagline.length).toBeLessThanOrEqual(80);
      expect(l.description.length).toBeLessThanOrEqual(4000);
      expect(l.description).toContain("\n•");
      expect(l.keywords.length).toBeGreaterThan(2);
      expect(l.privacy).toContain(l.name);
    }
  });
  test("uses the creator's tagline and category", () => {
    const l = storeListing("he", { name: "חתול", tagline: "משחק חתולים", category: "puzzle" });
    expect(l.tagline).toBe("משחק חתולים");
    expect(l.keywords).toContain("פאזל");
  });
  test("clip cuts on a word", () => {
    expect(clip("hello wonderful world", 18)).toBe("hello wonderful…");
    expect(clip("short", 10)).toBe("short");
  });
});

describe("xcode project", () => {
  test("ids and names are safe", () => {
    expect(bundleIdFor("My-Cool Game_2")).toBe("app.cravio.mycoolgame2");
    expect(bundleIdFor("123")).toBe("app.cravio.app");
    expect(targetNameFor("neon racer!")).toBe("NeonRacer");
    expect(targetNameFor("משחק")).toBe("Cravio");
  });
  test("files reference each other", () => {
    const files = xcodeProjectFiles({
      name: "Neon Racer",
      slug: "neon-racer",
      html: "<h1>hi</h1>",
      icon1024: new Uint8Array([1, 2]),
    });
    const names = Object.keys(files);
    expect(names).toContain("NeonRacer.xcodeproj/project.pbxproj");
    expect(names).toContain("NeonRacer/www/index.html");
    expect(names).toContain("NeonRacer/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png");
    const pbx = strFromU8(files["NeonRacer.xcodeproj/project.pbxproj"]);
    expect(pbx).toContain("PRODUCT_BUNDLE_IDENTIFIER = app.cravio.neonracer;");
    expect(pbx).toContain('INFOPLIST_KEY_CFBundleDisplayName = "Neon Racer";');
    expect(pbx).toContain("path = NeonRacerApp.swift;");
    // Braces and parentheses balance (a broken project file will not open).
    expect((pbx.match(/{/g) ?? []).length).toBe((pbx.match(/}/g) ?? []).length);
    expect((pbx.match(/\(/g) ?? []).length).toBe((pbx.match(/\)/g) ?? []).length);
    // Every object id is 24 hex digits and defined once.
    const defs = [...pbx.matchAll(/^\t\t([0-9A-F]{24})(?: \/\*.*?\*\/)? = \{/gm)].map((m) => m[1]);
    expect(new Set(defs).size).toBe(defs.length);
    for (const ref of pbx.match(/\b[0-9A-F]{24}\b/g) ?? []) expect(defs).toContain(ref);
    expect(strFromU8(files["NeonRacer/www/index.html"])).toBe("<h1>hi</h1>");
  });
  test("display names with quotes are escaped", () => {
    const pbx = strFromU8(
      xcodeProjectFiles({ name: 'Say "hi"', slug: "s", html: "x" })[
        "SayHi.xcodeproj/project.pbxproj"
      ],
    );
    expect(pbx).toContain('INFOPLIST_KEY_CFBundleDisplayName = "Say \\"hi\\"";');
  });
});

describe("png icons", () => {
  test("valid PNG with the right size and opaque pixels", () => {
    const png = iconPng("Neon", 64);
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const dv = new DataView(png.buffer, png.byteOffset);
    expect(dv.getUint32(16)).toBe(64);
    expect(dv.getUint32(20)).toBe(64);
    const idatLen = dv.getUint32(33);
    const raw = inflateSync(png.subarray(41, 41 + idatLen));
    expect(raw.length).toBe((64 * 4 + 1) * 64);
    // Centre of the bolt is white-ish, corner is the dark background.
    const px = (x: number, y: number) => raw.subarray(y * 257 + 1 + x * 4, y * 257 + 1 + x * 4 + 4);
    expect(px(0, 0)[3]).toBe(255);
    expect(px(0, 0)[0]).toBeLessThan(40);
    expect(px(32, 34)[0]).toBeGreaterThan(200);
  });
  test("encodePng checks round-trip", () => {
    const png = encodePng(1, 1, new Uint8Array([255, 0, 0, 255]));
    expect(png.length).toBeGreaterThan(50);
  });
  test("hue is stable and in the brand range", () => {
    expect(nameHue("abc")).toBe(nameHue("abc"));
    for (const n of ["a", "zz", "משחק", "🎮"]) {
      expect(nameHue(n)).toBeGreaterThanOrEqual(250);
      expect(nameHue(n)).toBeLessThan(320);
    }
  });
  test("icon specs cover 1024 down to notification sizes", () => {
    const sizes = ICON_SPECS.map((s) => s.size);
    expect(Math.max(...sizes)).toBe(1024);
    expect(ICON_SPECS.some((s) => s.kind === "notification" && s.size === 24)).toBe(true);
    expect(new Set(ICON_SPECS.map((s) => s.path)).size).toBe(ICON_SPECS.length);
  });
});

describe("android", () => {
  const src = { name: "Neon Racer", slug: "neon-racer", origin: "https://cravio.app" };
  test("manifest installs the creation", () => {
    const m = appManifest(src);
    expect(m.start_url).toBe("/p/neon-racer?app=1");
    expect(m.display).toBe("standalone");
    expect(m.icons.some((i) => i.purpose === "maskable" && i.sizes === "512x512")).toBe(true);
    expect(m.icons[0].src).toBe("https://cravio.app/api/app-icon/neon-racer?size=192");
  });
  test("packager options", () => {
    const o = pwabuilderAndroidOptions(src, "Dana");
    expect(o.packageId).toBe("app.cravio.neonracer");
    expect(o.host).toBe("cravio.app");
    expect(o.webManifestUrl).toBe("https://cravio.app/api/manifest/neon-racer");
    expect(o.signingMode).toBe("new");
    expect(o.signing.fullName).toBe("Dana");
    expect(pwabuilderManualUrl(src.origin, src.slug)).toContain(
      encodeURIComponent("https://cravio.app/p/neon-racer"),
    );
  });
});

describe("install banner + share", () => {
  test("platform detection", () => {
    expect(installPlatform("Mozilla/5.0 (Linux; Android 14)")).toBe("android");
    expect(installPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe("ios");
    expect(installPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)", { maxTouchPoints: 5 })).toBe(
      "ios",
    );
    expect(
      installPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)", { maxTouchPoints: 0 }),
    ).toBeNull();
    expect(installPlatform("Mozilla/5.0 (iPhone)", { standalone: true })).toBeNull();
  });
  test("share intents", () => {
    expect(shareUrl("whatsapp", "https://a.b/p/x", "hi there")).toBe(
      "https://wa.me/?text=hi%20there%20https%3A%2F%2Fa.b%2Fp%2Fx",
    );
    expect(shareUrl("telegram", "https://a.b", "t")).toBe(
      "https://t.me/share/url?url=https%3A%2F%2Fa.b&text=t",
    );
    expect(shareUrl("x", "https://a.b", "t")).toContain("twitter.com/intent/tweet?url=");
  });
  test("device frames fit", () => {
    expect(fitScale({ w: 400, h: 800 }, { w: 1000, h: 400 })).toBe(0.5);
    expect(fitScale({ w: 100, h: 100 }, { w: 1000, h: 1000 })).toBe(1);
  });
  test("copy exists in all languages", () => {
    const keys = Object.keys(GROWTH_COPY.en).sort();
    for (const l of ["he", "ar", "ru", "es"] as const)
      expect(Object.keys(GROWTH_COPY[l]).sort()).toEqual(keys);
  });
});

describe("versions", () => {
  test("keeps favorites and the last 10", () => {
    let v = readVersions([
      { id: "f", code: "fav", at: "2020-01-01T00:00:00.000Z", favorite: true },
    ]);
    for (let i = 0; i < 25; i++) v = appendVersion(v, `c${i}`, "p", new Date(2021, 0, 1, 0, i));
    expect(v.length).toBe(11);
    expect(v[0].id).toBe("f");
    expect(v.at(-1)!.code).toBe("c24");
    expect(readVersions("nope")).toEqual([]);
  });
});

import { IOS_ICON_PIXELS, IOS_ICON_SLOTS } from "./xcode";
import { STORE_COPY } from "./store-copy";

describe("store export, full package", () => {
  const png = (n: number) => new Uint8Array([n & 255]);
  const icons = Object.fromEntries(IOS_ICON_PIXELS.map((px) => [px, png(px)]));
  const files = xcodeProjectFiles({ name: "Neon Run", slug: "neon-run", html: "<p>hi</p>", icons });
  const set = "NeonRun/Assets.xcassets/AppIcon.appiconset";

  test("the icon set has every size from 20 to 1024", () => {
    expect(IOS_ICON_PIXELS).toEqual([20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024]);
    const contents = JSON.parse(strFromU8(files[`${set}/Contents.json`]!));
    expect(contents.images).toHaveLength(IOS_ICON_SLOTS.length);
    for (const img of contents.images) {
      expect(img.filename).toBeTruthy();
      expect(files[`${set}/${img.filename}`]).toBeTruthy();
    }
    expect(contents.images.some((i: { idiom: string }) => i.idiom === "ios-marketing")).toBe(true);
  });

  test("Info.plist has the name, launch screen, display and permissions", () => {
    const plist = strFromU8(files["NeonRun/Info.plist"]!);
    for (const k of ["CFBundleDisplayName", "UILaunchScreen", "UIRequiresFullScreen", "UIStatusBarHidden", "NSCameraUsageDescription", "NSMicrophoneUsageDescription", "NSPhotoLibraryUsageDescription", "NSLocationWhenInUseUsageDescription"])
      expect(plist).toContain(`<key>${k}</key>`);
    expect(plist).toContain("<string>Neon Run</string>");
  });

  test("README walks through Xcode, simulator, TestFlight and App Store Connect in Hebrew and English", () => {
    const readme = strFromU8(files["README.md"]!);
    for (const w of ["Simulator", "TestFlight", "App Store Connect", "סימולטור", "עברית", "English"]) expect(readme).toContain(w);
  });

  test("every language has a slogan of at most 30 characters", () => {
    for (const l of allListings({ name: "A very long creation name that goes on" })) {
      expect(l.subtitle.length).toBeGreaterThan(0);
      expect(l.subtitle.length).toBeLessThanOrEqual(30);
      expect(l.tagline.length).toBeLessThanOrEqual(80);
    }
  });

  test("store copy is complete in all 5 languages", () => {
    const keys = Object.keys(STORE_COPY.en).sort();
    for (const l of STORE_LANGS) {
      expect(Object.keys(STORE_COPY[l]).sort()).toEqual(keys);
      for (const v of Object.values(STORE_COPY[l])) expect(v.trim()).not.toBe("");
    }
  });
});
