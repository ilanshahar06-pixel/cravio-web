import { describe, expect, test } from "bun:test";
import QRCode from "qrcode";
import { loadQrEncoder, QR_ENCODER_JS } from "./encoder";

const { cravioQr, cravioQrSvg } = loadQrEncoder();

/** The reference matrix from the `qrcode` package, same text, level M, byte mode, same mask. */
function reference(text: string, mask: number) {
  const qr = QRCode.create([{ data: text, mode: "byte" }], { errorCorrectionLevel: "M", maskPattern: mask as never });
  const size = qr.modules.size;
  const rows: boolean[][] = [];
  for (let y = 0; y < size; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x++) row.push(!!qr.modules.get(y, x));
    rows.push(row);
  }
  return { size, version: qr.version, rows };
}

const SAMPLES = [
  "https://cravio-web.lovable.app/p/neon-snake",
  "a",
  "https://example.com/s/abc123?ref=qr#slide-3",
  "שלום עולם — Cravio 🎉",
  "x".repeat(60),
  "https://cravio.app/p/" + "deck-".repeat(40),
  "y".repeat(300),
  "z".repeat(590),
];

describe("real scannable QR codes", () => {
  test("module-for-module identical to the qrcode package (every mask, versions 1-25)", () => {
    for (const text of SAMPLES) {
      for (let mask = 0; mask < 8; mask++) {
        const mine = cravioQr(text, mask)!;
        const ref = reference(text, mask);
        expect(mine.version).toBe(ref.version);
        expect(mine.size).toBe(ref.size);
        expect(mine.modules).toEqual(ref.rows);
      }
    }
  });

  test("picks a mask by itself, and too-long text returns null", () => {
    const qr = cravioQr("https://cravio.app/p/demo")!;
    expect(qr.mask).toBeGreaterThanOrEqual(0);
    expect(qr.mask).toBeLessThan(8);
    expect(cravioQr("q".repeat(5000))).toBeNull();
  });

  test("SVG has a white quiet zone and crisp edges", () => {
    const svg = cravioQrSvg("https://cravio.app/p/demo", 4);
    const size = cravioQr("https://cravio.app/p/demo")!.size;
    expect(svg).toContain(`viewBox="0 0 ${size + 8} ${size + 8}"`);
    expect(svg).toContain('fill="#fff"');
    expect(svg).toContain("crispEdges");
    expect(cravioQrSvg("q".repeat(5000))).toBe("");
  });

  test("the embedded source is plain ES5 (no backticks, arrows, let/const or template placeholders)", () => {
    expect(QR_ENCODER_JS).not.toMatch(/`|=>|\$\{|\blet\b|\bconst\b/);
  });
});
