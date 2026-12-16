// Cravio 3D Print: the printable geometry and the STL writer, as plain ES5 that runs inside the
// creation (and in the tests, the very same text). Every part is a closed, consistently oriented
// triangle shell (watertight), sitting on z = 0 in millimetres with +z up. Parts may overlap, as
// in most printable models: slicers (Bambu Studio, PrusaSlicer, Cura) merge overlapping shells.
//
// No backticks or dollar-brace in here: it is embedded in a template string.

export const MESH_LIB = String.raw`var CravioMesh = (function () {
  var PI = Math.PI;
  function num(v, d, lo, hi) { v = Number(v); if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, v)); }
  function shell() { return { p: [], t: [] }; }
  function vert(s, x, y, z) { s.p.push(x, y, z); return s.p.length / 3 - 1; }
  function tri(s, a, b, c) { s.t.push(a, b, c); }
  function quad(s, a, b, c, d) { tri(s, a, b, c); tri(s, a, c, d); }
  function move(s, dx, dy, dz) { for (var i = 0; i < s.p.length; i += 3) { s.p[i] += dx; s.p[i + 1] += dy; s.p[i + 2] += dz; } return s; }
  function ring(n, r, a0, cx, cy) { var out = []; for (var i = 0; i < n; i++) { var a = a0 + 2 * PI * i / n; out.push([(cx || 0) + r * Math.cos(a), (cy || 0) + r * Math.sin(a)]); } return out; }

  // A solid through rings of the same point count (each counter-clockwise and star-shaped around
  // the origin), closed with flat caps; with holeRings (same angles, smaller), a tube with a hole.
  function loft(rings, holeRings) {
    var s = shell(), N = rings[0].pts.length, L = rings.length, o = [], h = [], i, j, k, T = L - 1;
    for (k = 0; k < L; k++) { o[k] = []; for (i = 0; i < N; i++) o[k].push(vert(s, rings[k].pts[i][0], rings[k].pts[i][1], rings[k].z)); }
    for (k = 0; k < T; k++) for (i = 0; i < N; i++) { j = (i + 1) % N; quad(s, o[k][i], o[k][j], o[k + 1][j], o[k + 1][i]); }
    if (holeRings) {
      for (k = 0; k < L; k++) { h[k] = []; for (i = 0; i < N; i++) h[k].push(vert(s, holeRings[k].pts[i][0], holeRings[k].pts[i][1], holeRings[k].z)); }
      for (k = 0; k < T; k++) for (i = 0; i < N; i++) { j = (i + 1) % N; quad(s, h[k][i], h[k + 1][i], h[k + 1][j], h[k][j]); }
      for (i = 0; i < N; i++) {
        j = (i + 1) % N;
        quad(s, o[T][i], o[T][j], h[T][j], h[T][i]);
        quad(s, o[0][j], o[0][i], h[0][i], h[0][j]);
      }
    } else {
      var c0 = vert(s, 0, 0, rings[0].z), c1 = vert(s, 0, 0, rings[T].z);
      for (i = 0; i < N; i++) { j = (i + 1) % N; tri(s, c0, o[0][j], o[0][i]); tri(s, c1, o[T][i], o[T][j]); }
    }
    return s;
  }

  function cross2(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
  // Inside or on the edge: a point on an ear's edge blocks it too (it would leave a crack).
  function inside(p, a, b, c) { return cross2(a, b, p) >= -1e-9 && cross2(b, c, p) >= -1e-9 && cross2(c, a, p) >= -1e-9; }
  // Ear clipping for a simple counter-clockwise polygon (concave is fine).
  function earcut(pts) {
    var idx = [], out = [], i, guard = 0;
    for (i = 0; i < pts.length; i++) idx.push(i);
    while (idx.length > 3 && guard++ < 100000) {
      var n = idx.length, found = false;
      for (i = 0; i < n; i++) {
        var a = idx[(i + n - 1) % n], b = idx[i], c = idx[(i + 1) % n];
        if (cross2(pts[a], pts[b], pts[c]) <= 1e-9) continue;
        var ok = true;
        for (var k = 0; k < n; k++) { var q = idx[k]; if (q !== a && q !== b && q !== c && inside(pts[q], pts[a], pts[b], pts[c])) { ok = false; break; } }
        if (ok) { out.push([a, b, c]); idx.splice(i, 1); found = true; break; }
      }
      if (!found) break;
    }
    if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
    return out;
  }
  // A counter-clockwise polygon extruded from z0 to z1.
  function extrude(pts, z0, z1) {
    var s = shell(), n = pts.length, b = [], t = [], i;
    for (i = 0; i < n; i++) b.push(vert(s, pts[i][0], pts[i][1], z0));
    for (i = 0; i < n; i++) t.push(vert(s, pts[i][0], pts[i][1], z1));
    var cap = earcut(pts);
    for (i = 0; i < cap.length; i++) { var c = cap[i]; tri(s, t[c[0]], t[c[1]], t[c[2]]); tri(s, b[c[0]], b[c[2]], b[c[1]]); }
    for (i = 0; i < n; i++) { var j = (i + 1) % n; quad(s, b[i], b[j], t[j], t[i]); }
    return s;
  }
  function box(x0, y0, z0, x1, y1, z1) { return extrude([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1); }
  function cone(cx, cy, z0, r, h, n) {
    var s = shell(), a = [], i, base = ring(n, r, 0, cx, cy);
    for (i = 0; i < n; i++) a.push(vert(s, base[i][0], base[i][1], z0));
    var c = vert(s, cx, cy, z0), top = vert(s, cx, cy, z0 + h);
    for (i = 0; i < n; i++) { var j = (i + 1) % n; tri(s, a[i], a[j], top); tri(s, c, a[j], a[i]); }
    return s;
  }
  // A low-poly ball (an icosahedron split once), stretched to the given radii.
  function ball(cx, cy, cz, rx, ry, rz) {
    var t = (1 + Math.sqrt(5)) / 2, s = shell(), cache = {};
    var V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    var F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    var unit = [];
    function add(p) { var l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]); unit.push([p[0] / l, p[1] / l, p[2] / l]); return unit.length - 1; }
    for (var i = 0; i < V.length; i++) add(V[i]);
    function mid(a, b) { var key = a < b ? a + "_" + b : b + "_" + a; if (cache[key] === undefined) { var p = unit[a], q = unit[b]; cache[key] = add([p[0] + q[0], p[1] + q[1], p[2] + q[2]]); } return cache[key]; }
    var faces = [];
    for (i = 0; i < F.length; i++) { var f = F[i], ab = mid(f[0], f[1]), bc = mid(f[1], f[2]), ca = mid(f[2], f[0]); faces.push([f[0], ab, ca], [f[1], bc, ab], [f[2], ca, bc], [ab, bc, ca]); }
    for (i = 0; i < unit.length; i++) vert(s, cx + unit[i][0] * rx, cy + unit[i][1] * ry, cz + unit[i][2] * rz);
    for (i = 0; i < faces.length; i++) tri(s, faces[i][0], faces[i][1], faces[i][2]);
    return s;
  }
  function roundRect(w, h, r, per) {
    var pts = [], corners = [[w / 2 - r, -h / 2 + r, -PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, PI / 2], [-w / 2 + r, -h / 2 + r, PI]];
    for (var c = 0; c < 4; c++) for (var i = 0; i <= per; i++) { var a = corners[c][2] + (PI / 2) * i / per; pts.push([corners[c][0] + r * Math.cos(a), corners[c][1] + r * Math.sin(a)]); }
    return pts;
  }

  // Raised text: one box for each run of ink in each row of a bitmap. plane "top" lies on z = base
  // (read from above); plane "front" stands on y = base (read from the front, +y).
  // Text shells are marked so the viewer can shade the lettering apart from the body.
  function mark(s) { s.text = true; return s; }
  function textShells(grid, area, plane, base, depth) {
    var out = [];
    if (!grid || !grid.w || !grid.h) return out;
    var size = Math.min(area.w / grid.w, area.h / grid.h), W = grid.w * size, H = grid.h * size, e = 0.02;
    for (var r = 0; r < grid.h; r++) {
      var c = 0;
      while (c < grid.w) {
        if (!grid.cells[r * grid.w + c]) { c++; continue; }
        var start = c;
        while (c < grid.w && grid.cells[r * grid.w + c]) c++;
        if (plane === "front") {
          var xa = area.cx + W / 2 - c * size, xb = area.cx + W / 2 - start * size, zt = area.cy + H / 2 - r * size;
          out.push(mark(box(xa, base - 0.4, zt - size - e, xb, base + depth, zt + e)));
        } else {
          var x0 = area.cx - W / 2 + start * size, x1 = area.cx - W / 2 + c * size, yt = area.cy + H / 2 - r * size;
          out.push(mark(box(x0, yt - size - e, base - 0.4, x1, yt + e, base + depth)));
        }
      }
    }
    return out;
  }

  var SHAPES = {
    keychain: function (p, grid) {
      var W = num(p.width, 55, 30, 90), H = num(p.height, 22, 14, 40), T = num(p.thickness, 3.2, 2, 6);
      var r = Math.min(H / 2 - 0.5, 4), plate = roundRect(W, H, r, 6);
      var shells = [loft([{ z: 0, pts: plate }, { z: T, pts: plate }])];
      var R = 5.2, hr = 2.6, cx = -W / 2 - hr - 0.9;
      var outer = ring(28, R, 0), inner = ring(28, hr, 0);
      shells.push(move(loft([{ z: 0, pts: outer }, { z: T, pts: outer }], [{ z: 0, pts: inner }, { z: T, pts: inner }]), cx, 0, 0));
      return shells.concat(textShells(grid, { cx: 0, cy: 0, w: W - 5, h: H - 5 }, "top", T, 1.0));
    },
    stand: function (p, grid) {
      var W = num(p.width, 70, 50, 100), H = num(p.height, 80, 50, 110), ang = num(p.angle, 68, 55, 80) * PI / 180;
      var run = (H - 4) / Math.tan(ang), D = Math.max(60, run + 30);
      var prof = [[0, 0], [D, 0], [D, 14], [D - 4, 14], [D - 4, 4], [D - 13, 4], [D - 13 - run, H], [D - 19 - run, H], [D - 19, 4], [0, 4]];
      var s = extrude(prof, -W / 2, W / 2);
      // The profile was drawn in (y, z) and pushed along x: (u, v, w) becomes (w, u, v).
      for (var i = 0; i < s.p.length; i += 3) { var u = s.p[i], v = s.p[i + 1], w = s.p[i + 2]; s.p[i] = w; s.p[i + 1] = u - D / 2; s.p[i + 2] = v; }
      return [s].concat(textShells(grid, { cx: 0, cy: 7, w: W - 8, h: 9 }, "front", D / 2, 0.9));
    },
    vase: function (p) {
      var H = num(p.height, 120, 60, 200), R = num(p.radius, 35, 20, 60), N = Math.round(num(p.sides, 8, 5, 16)), tw = num(p.twist, 60, 0, 180) * PI / 180;
      var rings = [], L = 32;
      for (var k = 0; k < L; k++) {
        var t = k / (L - 1), r = R * (0.72 + 0.3 * Math.sin(PI * t * 1.15 + 0.35));
        rings.push({ z: t * H, pts: ring(N, r, tw * t) });
      }
      return [loft(rings)];
    },
    figurine: function (p, grid) {
      var sc = num(p.height, 70, 40, 120) / 70, kind = p.kind === "bear" || p.kind === "bunny" ? p.kind : "cat";
      var base = ring(10, 24 * sc, PI / 10);
      var shells = [loft([{ z: 0, pts: base }, { z: 5 * sc, pts: base }])];
      var bz = 5 * sc, headZ = bz + 33 * sc;
      shells.push(ball(0, 3 * sc, bz + 15 * sc, 14 * sc, 12 * sc, 16 * sc));
      shells.push(ball(0, 1 * sc, headZ, 12 * sc, 11 * sc, 11 * sc));
      for (var side = -1; side <= 1; side += 2) {
        if (kind === "cat") shells.push(cone(side * 6.5 * sc, 1 * sc, headZ + 6 * sc, 4.5 * sc, 9 * sc, 6));
        else if (kind === "bear") shells.push(ball(side * 8 * sc, 1 * sc, headZ + 8 * sc, 4 * sc, 3 * sc, 4 * sc));
        else shells.push(cone(side * 4.5 * sc, 1 * sc, headZ + 7 * sc, 3.2 * sc, 17 * sc, 6));
      }
      return shells.concat(textShells(grid, { cx: 0, cy: -15 * sc, w: 24 * sc, h: 6 * sc }, "top", bz, 0.9));
    },
    gear: function (p, grid) {
      var Z = Math.round(num(p.teeth, 16, 8, 40)), R = num(p.radius, 30, 15, 60), T = num(p.thickness, 6, 3, 15);
      var d = Math.min(R * 0.18, 5), rr = R - d, hole = num(p.hole, 4, 0, rr * 0.45), pitch = 2 * PI / Z;
      var outer = [], inner = [], f = [[0, rr], [0.2, rr], [0.35, R], [0.65, R], [0.8, rr]];
      for (var i = 0; i < Z; i++) for (var k = 0; k < f.length; k++) {
        var a = (i + f[k][0]) * pitch;
        outer.push([f[k][1] * Math.cos(a), f[k][1] * Math.sin(a)]);
        inner.push([hole * Math.cos(a), hole * Math.sin(a)]);
      }
      var bottom = { z: 0, pts: outer }, top = { z: T, pts: outer };
      var g = hole >= 1 ? loft([bottom, top], [{ z: 0, pts: inner }, { z: T, pts: inner }]) : loft([bottom, top]);
      var yc = (Math.max(hole, 1) + rr) / 2, th = (rr - Math.max(hole, 1)) * 0.55, edge = yc + th / 2;
      var tw = 2 * Math.sqrt(Math.max(0, rr * rr - edge * edge)) - 4;
      return [g].concat(tw > 6 ? textShells(grid, { cx: 0, cy: yc, w: tw, h: th }, "top", T, 0.8) : []);
    },
  };

  /** The model for a spec: { shape, params, text } and a text bitmap (or null). */
  function build(spec, grid) {
    var make = SHAPES[spec && spec.shape] || SHAPES.keychain;
    var shells = make((spec && spec.params) || {}, spec && spec.text ? grid : null);
    // Centre on the build plate, standing on z = 0.
    var b = bounds(shells), dx = -(b.min[0] + b.max[0]) / 2, dy = -(b.min[1] + b.max[1]) / 2, dz = -b.min[2];
    for (var i = 0; i < shells.length; i++) move(shells[i], dx, dy, dz);
    return { shells: shells };
  }
  function bounds(shells) {
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (var i = 0; i < shells.length; i++) { var p = shells[i].p; for (var k = 0; k < p.length; k++) { var a = k % 3; if (p[k] < min[a]) min[a] = p[k]; if (p[k] > max[a]) max[a] = p[k]; } }
    return { min: min, max: max };
  }
  function eachTri(model, fn) {
    for (var i = 0; i < model.shells.length; i++) {
      var s = model.shells[i], p = s.p, t = s.t;
      for (var k = 0; k < t.length; k += 3) {
        var a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3;
        fn(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
      }
    }
  }
  function normal(ax, ay, az, bx, by, bz, cx, cy, cz) {
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    return [nx / l, ny / l, nz / l];
  }
  function count(model) { var n = 0; for (var i = 0; i < model.shells.length; i++) n += model.shells[i].t.length / 3; return n; }
  /** Size (mm), solid volume (mm³) and triangle count. */
  function stats(model) {
    var b = bounds(model.shells), vol = 0;
    eachTri(model, function (ax, ay, az, bx, by, bz, cx, cy, cz) { vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6; });
    return { size: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]], volume: vol, triangles: count(model) };
  }
  /** Rough print estimate for PLA at 0.2 mm layers, 15% infill. */
  function estimate(st) {
    var grams = Math.max(1, Math.round((st.volume / 1000) * 1.24 * 0.45));
    return { grams: grams, minutes: Math.round(6 + grams * 2.4) };
  }
  /** Flat-shaded triangles for drawing: positions and normals, 9 numbers per triangle each. */
  /** Flat arrays for drawing: the body's triangles first, then the lettering's (from textFrom). */
  function arrays(model) {
    var n = count(model), pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), o = 0;
    var body = { shells: [] }, text = { shells: [] };
    for (var k = 0; k < model.shells.length; k++) (model.shells[k].text ? text : body).shells.push(model.shells[k]);
    function put(ax, ay, az, bx, by, bz, cx, cy, cz) {
      var m = normal(ax, ay, az, bx, by, bz, cx, cy, cz), v = [ax, ay, az, bx, by, bz, cx, cy, cz];
      for (var i = 0; i < 9; i++) { pos[o + i] = v[i]; nor[o + i] = m[i % 3]; }
      o += 9;
    }
    eachTri(body, put);
    var textFrom = o / 3;
    eachTri(text, put);
    return { positions: pos, normals: nor, count: n * 3, textFrom: textFrom };
  }
  function asciiName(name) { return String(name || "cravio").replace(/[^A-Za-z0-9 _.-]+/g, "").trim().slice(0, 60) || "cravio"; }
  /** Binary STL: an 80-byte header (not starting with "solid"), the triangle count, 50 bytes each. */
  function toBinaryStl(model, name) {
    var n = count(model), buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf), head = "Cravio 3D Print - " + asciiName(name), o = 84;
    for (var i = 0; i < 80; i++) dv.setUint8(i, i < head.length ? head.charCodeAt(i) & 127 : 32);
    dv.setUint32(80, n, true);
    eachTri(model, function (ax, ay, az, bx, by, bz, cx, cy, cz) {
      var m = normal(ax, ay, az, bx, by, bz, cx, cy, cz), v = [m[0], m[1], m[2], ax, ay, az, bx, by, bz, cx, cy, cz];
      for (var k = 0; k < 12; k++) dv.setFloat32(o + k * 4, v[k], true);
      dv.setUint16(o + 48, 0, true);
      o += 50;
    });
    return buf;
  }
  /** ASCII STL, for tools that want text. */
  function toAsciiStl(model, name) {
    var nm = asciiName(name).replace(/ /g, "_"), out = ["solid " + nm];
    function f(x) { return (Math.round(x * 1e5) / 1e5).toString(); }
    eachTri(model, function (ax, ay, az, bx, by, bz, cx, cy, cz) {
      var m = normal(ax, ay, az, bx, by, bz, cx, cy, cz);
      out.push(" facet normal " + f(m[0]) + " " + f(m[1]) + " " + f(m[2]), "  outer loop",
        "   vertex " + f(ax) + " " + f(ay) + " " + f(az), "   vertex " + f(bx) + " " + f(by) + " " + f(bz), "   vertex " + f(cx) + " " + f(cy) + " " + f(cz),
        "  endloop", " endfacet");
    });
    out.push("endsolid " + nm);
    return out.join("\n") + "\n";
  }
  /** Checks a shell is watertight: every edge is shared by exactly two triangles, in opposite directions. */
  function checkShell(s) {
    var seen = {}, k, ok = true, minArea = Infinity;
    for (k = 0; k < s.t.length; k += 3) {
      var a = s.t[k], b = s.t[k + 1], c = s.t[k + 2], e = [[a, b], [b, c], [c, a]];
      for (var i = 0; i < 3; i++) { var key = e[i][0] + ">" + e[i][1]; if (seen[key]) ok = false; seen[key] = 1; }
      var P = s.p, n = normal(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2], P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
      var ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      var cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      minArea = Math.min(minArea, Math.sqrt(cx * cx + cy * cy + cz * cz) / 2);
      if (!n) ok = false;
    }
    for (var key2 in seen) { var parts = key2.split(">"); if (!seen[parts[1] + ">" + parts[0]]) ok = false; }
    var vol = stats({ shells: [s] }).volume;
    return { watertight: ok, outward: vol > 0, minArea: minArea };
  }
  /** A bitmap from rows of text, "#" for ink (for tests and simple fonts). */
  function bitmap(rows) {
    var h = rows.length, w = 0, cells = [];
    for (var r = 0; r < h; r++) w = Math.max(w, rows[r].length);
    for (r = 0; r < h; r++) for (var c = 0; c < w; c++) cells.push(rows[r].charAt(c) === "#" ? 1 : 0);
    return { w: w, h: h, cells: cells };
  }
  return { build: build, stats: stats, estimate: estimate, arrays: arrays, toBinaryStl: toBinaryStl, toAsciiStl: toAsciiStl, checkShell: checkShell, bitmap: bitmap, shapes: ["keychain", "stand", "vase", "figurine", "gear"] };
})();`;
