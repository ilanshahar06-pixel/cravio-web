import { describe, expect, test } from "bun:test";
import { MESH_LIB } from "./mesh";
import { renderPrintStudio } from "./player";
import { PRINT_RUNTIME } from "./runtime";
import { detectEngine } from "../engines";
import { detectStudio } from "../studios";
import { isPrintRequest, readPrintSpec, sanitizePrintSpec, PRINT_SHAPES } from "./spec";

type Shell = { p: number[]; t: number[] };
type Model = { shells: Shell[] };
// The very code that runs in the creation.
const M = new Function(`${MESH_LIB}; return CravioMesh;`)() as {
  build: (spec: unknown, grid: unknown) => Model;
  stats: (m: Model) => { size: number[]; volume: number; triangles: number };
  estimate: (s: unknown) => { grams: number; minutes: number };
  toBinaryStl: (m: Model, name: string) => ArrayBuffer;
  toAsciiStl: (m: Model, name: string) => string;
  checkShell: (s: Shell) => { watertight: boolean; outward: boolean; minArea: number };
  bitmap: (rows: string[]) => unknown;
  arrays: (m: Model) => {
    positions: Float32Array;
    normals: Float32Array;
    count: number;
    textFrom: number;
  };
};

// "Hi!" with a diagonal touch, to check runs and touching boxes.
const GRID = M.bitmap(["#..#.#.#", "#..#...#", "####.#.#", "#..#.#..", "#..#.#.#"]);
const VARIANTS: { shape: string; params?: Record<string, unknown> }[] = [
  ...PRINT_SHAPES.map((shape) => ({ shape })),
  { shape: "figurine", params: { kind: "bear" } },
  { shape: "figurine", params: { kind: "bunny", height: 120 } },
  { shape: "gear", params: { hole: 0, teeth: 40 } },
  { shape: "stand", params: { angle: 55, height: 110, width: 50 } },
  { shape: "vase", params: { sides: 5, twist: 180 } },
  { shape: "keychain", params: { width: 90, height: 14, thickness: 2 } },
];

describe("printable meshes", () => {
  for (const v of VARIANTS)
    test(`${v.shape} ${JSON.stringify(v.params ?? {})} is watertight`, () => {
      const m = M.build({ shape: v.shape, params: v.params ?? {}, text: "Hi" }, GRID);
      expect(m.shells.length).toBeGreaterThan(0);
      for (const s of m.shells) {
        const c = M.checkShell(s);
        expect(c.watertight).toBe(true);
        expect(c.outward).toBe(true);
        expect(c.minArea).toBeGreaterThan(1e-6);
      }
      const st = M.stats(m);
      // On the plate, centred, a sensible size for a desktop printer.
      const b = m.shells.flatMap((s) => s.p.filter((_, i) => i % 3 === 2));
      expect(Math.min(...b)).toBeCloseTo(0, 6);
      expect(st.size.every((d) => d > 1 && d < 256)).toBe(true);
      expect(st.volume).toBeGreaterThan(0);
    });

  test("raised text adds parts, and a vase ignores text", () => {
    const plain = M.build({ shape: "keychain", params: {} }, null);
    const named = M.build({ shape: "keychain", params: {}, text: "Hi" }, GRID);
    expect(named.shells.length).toBeGreaterThan(plain.shells.length);
    expect(M.stats(named).size[2]).toBeGreaterThan(M.stats(plain).size[2]);
    const vase = M.build({ shape: "vase", params: {}, text: "Hi" }, GRID);
    expect(vase.shells).toHaveLength(1);
  });

  test("the viewer gets the body first and the lettering after it", () => {
    const plain = M.arrays(M.build({ shape: "keychain", params: {} }, null));
    expect(plain.textFrom).toBe(plain.count);
    const named = M.arrays(M.build({ shape: "keychain", params: {}, text: "Hi" }, GRID));
    expect(named.textFrom).toBe(plain.count);
    expect(named.count).toBeGreaterThan(named.textFrom);
    expect(named.positions.length).toBe(named.count * 3);
  });

  test("binary STL: header, count and 50 bytes a triangle", () => {
    const m = M.build({ shape: "gear", params: {}, text: "Hi" }, GRID);
    const buf = M.toBinaryStl(m, "My Gear");
    const dv = new DataView(buf);
    const n = dv.getUint32(80, true);
    expect(n).toBe(M.stats(m).triangles);
    expect(buf.byteLength).toBe(84 + n * 50);
    const head = String.fromCharCode(...new Uint8Array(buf, 0, 5));
    expect(head).not.toBe("solid"); // readers would take it for ASCII
    // The first facet's normal is a unit vector and its vertices are finite.
    const nx = dv.getFloat32(84, true),
      ny = dv.getFloat32(88, true),
      nz = dv.getFloat32(92, true);
    expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 4);
    for (let i = 0; i < n * 12; i++)
      expect(
        Number.isFinite(dv.getFloat32(84 + Math.floor(i / 12) * 50 + (i % 12) * 4, true)),
      ).toBe(true);
  });

  test("ASCII STL has one facet per triangle", () => {
    const m = M.build({ shape: "keychain", params: {}, text: "Hi" }, GRID);
    const text = M.toAsciiStl(m, "Name tag!");
    expect(text.startsWith("solid Name_tag\n")).toBe(true);
    expect(text.trim().endsWith("endsolid Name_tag")).toBe(true);
    expect(text.match(/facet normal/g)?.length).toBe(M.stats(m).triangles);
    expect(text.match(/vertex /g)?.length).toBe(M.stats(m).triangles * 3);
  });

  test("print estimate", () => {
    const e = M.estimate(M.stats(M.build({ shape: "keychain", params: {} }, null)));
    expect(e.grams).toBeGreaterThanOrEqual(1);
    expect(e.minutes).toBeGreaterThan(5);
  });
});

describe("print spec", () => {
  test("sanitizes shape, material, ranges and text", () => {
    const s = sanitizePrintSpec({
      title: "  My   tag ",
      shape: "keychain",
      material: "chrome",
      text: "אילן שחר המלך של העולם כולו",
      params: { width: 500, height: "12", thickness: null, teeth: 30 },
    });
    expect(s.title).toBe("My tag");
    expect(s.material).toBe("purple");
    expect(s.params).toEqual({ width: 90, height: 14 });
    expect(s.text.length).toBeLessThanOrEqual(16);
    expect(sanitizePrintSpec({ shape: "rocket" }).shape).toBe("keychain");
    expect(sanitizePrintSpec({ shape: "vase", text: "Hi" }).text).toBe("");
    expect(sanitizePrintSpec({ shape: "figurine", params: { kind: "dragon" } }).params.kind).toBe(
      "cat",
    );
  });

  test("the page carries the model and reads back", () => {
    const spec = sanitizePrintSpec({
      title: "Gear </script>",
      shape: "gear",
      text: "A",
      material: "gold",
    });
    const html = renderPrintStudio({ spec, lang: "he" });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("הורד קובץ הדפסה STL");
    expect(html).not.toContain("Gear </script>");
    expect(readPrintSpec(html)).toEqual(spec);
    expect(readPrintSpec("<html></html>")).toBeNull();
    // The scripts parse.
    expect(() => new Function(PRINT_RUNTIME)).not.toThrow();
  });
});

describe("3D print detection", () => {
  test.each([
    "מחזיק מפתחות עם השם שלי",
    "תעשה לי מעמד לטלפון",
    "קובץ להדפסת תלת-ממד של אגרטל",
    "A 3D print of a keychain with my name",
    "phone stand STL",
    "a low poly cat figurine",
    "llavero con mi nombre",
    "брелок с моим именем",
    "ميدالية مفاتيح باسمي",
  ])("%s", (p) => expect(isPrintRequest(p)).toBe(true));
  test.each([
    "A printable worksheet for kids",
    "a todo app",
    "a cog in the machine of my startup's pitch deck",
    "שיר על חתול",
    "פלאייר להדפסה",
  ])("not: %s", (p) => expect(isPrintRequest(p)).toBe(false));
});

describe("3d engine routing", () => {
  test.each([
    "מחזיק מפתחות עם השם נועה",
    "מעמד לטלפון להדפסת תלת-ממד",
    "a 3D print keychain with my name",
    "low-poly cat figurine to print",
    "an STL of a mechanical gear",
    "Llavero con mi nombre para imprimir en 3D",
    "брелок с именем для 3D-печати",
  ])("3d: %s", (p) => expect(detectEngine(p)).toBe("3d"));

  test.each(["שיר על חתול", "a todo app with dark mode", "A printable worksheet for kids"])(
    "not 3d: %s",
    (p) => expect(detectEngine(p)).not.toBe("3d"),
  );

  test("a print creation opens in the 3D studio", () => {
    const spec = sanitizePrintSpec({
      title: "Key",
      shape: "keychain",
      text: "NOA",
      material: "gold",
      params: {},
    });
    expect(detectStudio(renderPrintStudio({ spec, lang: "en" }))).toBe("3d");
  });
});
