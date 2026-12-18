import { deflateSync } from "fflate";

/** A lightning bolt on a 0..1 square, the Cravio mark used on generated app icons. */
export const BOLT: [number, number][] = [
  [0.58, 0.14],
  [0.28, 0.56],
  [0.48, 0.56],
  [0.4, 0.86],
  [0.72, 0.42],
  [0.52, 0.42],
  [0.62, 0.14],
];

/** A stable hue for a name (purple → cyan family), so a creation always gets the same icon colors. */
export function nameHue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return 250 + (h % 70);
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** Encodes RGBA pixels as a PNG file. */
export function encodePng(w: number, h: number, rgba: Uint8Array): Uint8Array {
  const raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 1 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** x ranges where a polygon covers the scanline at y (even-odd rule). */
function spans(poly: [number, number][], y: number): number[] {
  const xs: number[] = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[j];
    if (y1 > y !== y2 > y) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  }
  return xs.sort((a, b) => a - b);
}

/**
 * A square app icon: neon gradient with the bolt. "maskable" fills the whole square and keeps
 * the bolt inside the 80% safe zone; "any" draws a rounded tile on a dark background.
 */
export function iconPng(
  name: string,
  size: number,
  purpose: "any" | "maskable" = "any",
): Uint8Array {
  const s = Math.max(16, Math.min(1024, Math.round(size)));
  const hue = nameHue(name);
  const c1 = hslToRgb(hue, 85, 58);
  const c2 = hslToRgb((hue + 60) % 360, 90, 50);
  const px = new Uint8Array(s * s * 4);
  const pad = purpose === "maskable" ? 0 : s * 0.06;
  const r = purpose === "maskable" ? 0 : (s - pad * 2) * 0.24;
  const boltScale = purpose === "maskable" ? 0.62 : 0.8;
  const boltOff = (s - s * boltScale) / 2;
  const bolt = BOLT.map(
    ([x, y]) => [boltOff + x * s * boltScale, boltOff + y * s * boltScale] as [number, number],
  );
  for (let y = 0; y < s; y++) {
    const cy = y + 0.5;
    // Rounded tile: horizontal extent of the tile on this row.
    let x0 = pad,
      x1 = s - pad;
    const top = pad + r,
      bottom = s - pad - r;
    if (cy < pad || cy > s - pad) {
      x0 = 1;
      x1 = 0;
    } else if (r > 0 && (cy < top || cy > bottom)) {
      const dy = cy < top ? top - cy : cy - bottom;
      const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
      x0 = pad + r - dx;
      x1 = s - pad - r + dx;
    }
    const sp = spans(bolt, cy);
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      const cx = x + 0.5;
      // Coverage of the tile, softened over one pixel at the edges.
      const cov = Math.max(0, Math.min(1, cx - x0 + 0.5, x1 - cx + 0.5));
      const t = (x + y) / (2 * s);
      let R = c1[0] + (c2[0] - c1[0]) * t,
        G = c1[1] + (c2[1] - c1[1]) * t,
        B = c1[2] + (c2[2] - c1[2]) * t;
      let inBolt = 0;
      for (let k = 0; k + 1 < sp.length; k += 2) {
        const a = Math.max(0, Math.min(1, cx - sp[k] + 0.5, sp[k + 1] - cx + 0.5));
        if (a > inBolt) inBolt = a;
      }
      R += (255 - R) * inBolt;
      G += (255 - G) * inBolt;
      B += (255 - B) * inBolt;
      // Dark background behind the rounded tile (opaque, as stores want).
      px[i] = Math.round(12 + (R - 12) * cov);
      px[i + 1] = Math.round(7 + (G - 7) * cov);
      px[i + 2] = Math.round(20 + (B - 20) * cov);
      px[i + 3] = 255;
    }
  }
  return encodePng(s, s, px);
}
