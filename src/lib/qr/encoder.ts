/**
 * A small, self-contained QR Code encoder (byte mode, error correction level M, versions 1-25:
 * up to ~595 bytes of UTF-8), written as plain ES5 text so it can be embedded as-is inside a
 * standalone exported creation (the Cravio Slide deck). It follows ISO/IEC 18004; the tests check
 * it module-for-module against the `qrcode` package.
 *
 * `cravioQr(text[, mask])` returns { size, modules } (modules[y][x] true = dark) or null when the
 * text is too long. `cravioQrSvg(text, quiet)` returns an SVG string with a white quiet zone.
 */
export const QR_ENCODER_JS = String.raw`
function cravioQr(text, forcedMask) {
  var ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28];
  var BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21];
  var MAXV = 25;
  var bytes = [], i, j, k;
  for (i = 0; i < text.length; i++) {
    var c = text.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < text.length) {
      var d = text.charCodeAt(i + 1);
      if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  function rawModules(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(v) { return Math.floor(rawModules(v) / 8) - ECC[v] * BLOCKS[v]; }
  var ver = 0;
  for (var v = 1; v <= MAXV; v++) {
    if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCodewords(v) * 8) { ver = v; break; }
  }
  if (!ver) return null;
  // Bit stream: byte mode, length, data, terminator, padding.
  var bits = [];
  function put(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1); }
  put(4, 4);
  put(bytes.length, ver < 10 ? 8 : 16);
  for (i = 0; i < bytes.length; i++) put(bytes[i], 8);
  var cap = dataCodewords(ver) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - bits.length % 8) % 8);
  for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  var data = [];
  for (i = 0; i < bits.length; i += 8) { var by = 0; for (j = 0; j < 8; j++) by = (by << 1) | bits[i + j]; data.push(by); }
  // Reed-Solomon error correction, per block, then interleaved.
  function mul(x, y) { var z = 0; for (var b = 7; b >= 0; b--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> b) & 1) * x; } return z; }
  var deg = ECC[ver], div = [], root = 1;
  for (i = 0; i < deg - 1; i++) div.push(0);
  div.push(1);
  for (i = 0; i < deg; i++) {
    for (j = 0; j < div.length; j++) { div[j] = mul(div[j], root); if (j + 1 < div.length) div[j] ^= div[j + 1]; }
    root = mul(root, 2);
  }
  function remainder(dat) {
    var r = []; for (var q = 0; q < deg; q++) r.push(0);
    for (var p = 0; p < dat.length; p++) {
      var f = dat[p] ^ r.shift(); r.push(0);
      for (var q2 = 0; q2 < deg; q2++) r[q2] ^= mul(div[q2], f);
    }
    return r;
  }
  var nb = BLOCKS[ver], raw = Math.floor(rawModules(ver) / 8);
  var shortCount = nb - raw % nb, shortLen = Math.floor(raw / nb);
  var blocks = [], at = 0;
  for (i = 0; i < nb; i++) {
    var dl = shortLen - deg + (i < shortCount ? 0 : 1);
    var dat = data.slice(at, at + dl); at += dl;
    var ec = remainder(dat);
    if (i < shortCount) dat.push(-1);
    blocks.push(dat.concat(ec));
  }
  var words = [];
  for (i = 0; i < blocks[0].length; i++)
    for (j = 0; j < nb; j++) if (blocks[j][i] !== -1) words.push(blocks[j][i]);
  // The matrix: function patterns first.
  var size = ver * 4 + 17, mods = [], fn = [];
  for (i = 0; i < size; i++) { mods.push([]); fn.push([]); for (j = 0; j < size; j++) { mods[i].push(false); fn[i].push(false); } }
  function setF(x, y, dark) { mods[y][x] = dark; fn[y][x] = true; }
  for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  function finder(x, y) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, dist !== 2 && dist !== 4);
    }
  }
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  var align = [];
  if (ver > 1) {
    var na2 = Math.floor(ver / 7) + 2;
    var step = Math.ceil((ver * 4 + 4) / (na2 * 2 - 2)) * 2;
    align = [6];
    for (var pos = ver * 4 + 10; align.length < na2; pos -= step) align.splice(1, 0, pos);
  }
  for (i = 0; i < align.length; i++) for (j = 0; j < align.length; j++) {
    var last = align.length - 1;
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
    for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++)
      setF(align[i] + ax, align[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
  }
  function formatBits(mask) {
    var fd = (0 << 3) | mask, rem = fd;
    for (var q = 0; q < 10; q++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var fb = ((fd << 10) | rem) ^ 0x5412;
    function g(n) { return ((fb >>> n) & 1) !== 0; }
    for (q = 0; q <= 5; q++) setF(8, q, g(q));
    setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
    for (q = 9; q < 15; q++) setF(14 - q, 8, g(q));
    for (q = 0; q < 8; q++) setF(size - 1 - q, 8, g(q));
    for (q = 8; q < 15; q++) setF(8, size - 15 + q, g(q));
    setF(8, size - 8, true);
  }
  formatBits(0);
  if (ver >= 7) {
    var vr = ver;
    for (i = 0; i < 12; i++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1f25);
    var vb = (ver << 12) | vr;
    for (i = 0; i < 18; i++) {
      var bit = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, b2 = Math.floor(i / 3);
      setF(a, b2, bit); setF(b2, a, bit);
    }
  }
  // Data, in the zigzag order.
  var n = 0;
  for (var right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
      var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && n < words.length * 8) { mods[y][x] = ((words[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0; n++; }
    }
  }
  function masked(mask, x2, y2) {
    switch (mask) {
      case 0: return (x2 + y2) % 2 === 0;
      case 1: return y2 % 2 === 0;
      case 2: return x2 % 3 === 0;
      case 3: return (x2 + y2) % 3 === 0;
      case 4: return (Math.floor(x2 / 3) + Math.floor(y2 / 2)) % 2 === 0;
      case 5: return (x2 * y2) % 2 + (x2 * y2) % 3 === 0;
      case 6: return ((x2 * y2) % 2 + (x2 * y2) % 3) % 2 === 0;
      default: return ((x2 + y2) % 2 + (x2 * y2) % 3) % 2 === 0;
    }
  }
  function applyMask(mask) {
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++)
      if (!fn[yy][xx] && masked(mask, xx, yy)) mods[yy][xx] = !mods[yy][xx];
  }
  function penalty() {
    var score = 0, dark = 0, yy, xx, run, prev;
    for (var dir = 0; dir < 2; dir++) for (yy = 0; yy < size; yy++) {
      run = 0; prev = null;
      for (xx = 0; xx < size; xx++) {
        var cur = dir ? mods[xx][yy] : mods[yy][xx];
        if (cur === prev) { run++; if (run === 5) score += 3; else if (run > 5) score++; }
        else { run = 1; prev = cur; }
      }
      for (xx = 0; xx + 10 < size; xx++) {
        var w = 0;
        for (var t = 0; t < 11; t++) w = (w << 1) | ((dir ? mods[xx + t][yy] : mods[yy][xx + t]) ? 1 : 0);
        if (w === 0x5d0 || w === 0x05d) score += 40;
      }
    }
    for (yy = 0; yy < size - 1; yy++) for (xx = 0; xx < size - 1; xx++) {
      var c2 = mods[yy][xx];
      if (c2 === mods[yy][xx + 1] && c2 === mods[yy + 1][xx] && c2 === mods[yy + 1][xx + 1]) score += 3;
    }
    for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) if (mods[yy][xx]) dark++;
    score += Math.abs(Math.ceil((dark * 100 / (size * size)) / 5) - 10) * 10;
    return score;
  }
  var best = typeof forcedMask === 'number' ? forcedMask : -1;
  if (best < 0) {
    var low = Infinity;
    for (k = 0; k < 8; k++) {
      applyMask(k); formatBits(k);
      var p = penalty();
      if (p < low) { low = p; best = k; }
      applyMask(k);
    }
  }
  applyMask(best); formatBits(best);
  return { size: size, version: ver, mask: best, modules: mods };
}
function cravioQrSvg(text, quiet) {
  var qr = cravioQr(text);
  if (!qr) return '';
  var q = quiet == null ? 4 : quiet, full = qr.size + q * 2, d = '';
  for (var y = 0; y < qr.size; y++) for (var x = 0; x < qr.size; x++)
    if (qr.modules[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + full + ' ' + full + '" shape-rendering="crispEdges">' +
    '<rect width="' + full + '" height="' + full + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
}
`;

export type QrMatrix = { size: number; version: number; mask: number; modules: boolean[][] };
type Encoder = {
  cravioQr: (text: string, mask?: number) => QrMatrix | null;
  cravioQrSvg: (text: string, quiet?: number) => string;
};

/** The same encoder, loaded from its embedded source (used by tests to check the exact text). */
export function loadQrEncoder(): Encoder {
  return new Function(`${QR_ENCODER_JS}\nreturn { cravioQr: cravioQr, cravioQrSvg: cravioQrSvg };`)() as Encoder;
}
