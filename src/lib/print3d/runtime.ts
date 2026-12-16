// The Cravio 3D Print studio inside the creation: a WebGL orbit viewer over a neon build plate,
// materials, raised text, print specs and STL downloads. ES5, no backticks or dollar-brace.

export const PRINT_RUNTIME = String.raw`(function () {
  var DATA = JSON.parse(document.getElementById("cravio-print-data").textContent);
  var spec = DATA.model, T = DATA.t, $ = function (id) { return document.getElementById(id); };
  var MATERIALS = {
    purple: { color: [0.66, 0.33, 0.97], text: [0.86, 0.72, 1.0], spec: 0.55, shine: 40, emis: 0.05, rim: 0.55 },
    black: { color: [0.13, 0.13, 0.15], text: [0.36, 0.36, 0.4], spec: 0.12, shine: 8, emis: 0, rim: 0.35 },
    glow: { color: [0.72, 0.96, 0.78], text: [0.9, 1.0, 0.92], spec: 0.25, shine: 20, emis: 0.42, rim: 0.4 },
    gold: { color: [0.86, 0.66, 0.24], text: [1.0, 0.86, 0.5], spec: 1.1, shine: 70, emis: 0.02, rim: 0.3 }
  };
  var state = { text: spec.text || "", material: MATERIALS[spec.material] ? spec.material : "purple", auto: true };
  var saved = { text: state.text, material: state.material };
  var canText = DATA.textShapes.indexOf(spec.shape) >= 0;

  // ---------- Text as a bitmap, drawn by the browser (any language and direction) ----------
  function textGrid(text) {
    if (!text) return null;
    var c = document.createElement("canvas"), x = c.getContext("2d"), font = "900 48px Rubik, 'Arial Black', 'Segoe UI', Arial, sans-serif";
    x.font = font;
    var w = Math.ceil(x.measureText(text).width) + 16;
    c.width = Math.max(16, w); c.height = 72;
    x.font = font; x.fillStyle = "#000"; x.textBaseline = "middle"; x.textAlign = "center";
    x.direction = /[֐-׿؀-ۿ]/.test(text) ? "rtl" : "ltr";
    x.fillText(text, c.width / 2, 36);
    var img = x.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, i, j;
    for (j = 0; j < c.height; j++) for (i = 0; i < c.width; i++) if (img[(j * c.width + i) * 4 + 3] > 110) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 < 0) return null;
    var rows = 24, step = (y1 - y0 + 1) / rows, cols = Math.max(1, Math.round((x1 - x0 + 1) / step)), cells = [];
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var px = Math.min(x1, Math.floor(x0 + (i + 0.5) * step)), py = Math.min(y1, Math.floor(y0 + (j + 0.5) * step));
      cells.push(img[(py * c.width + px) * 4 + 3] > 110 ? 1 : 0);
    }
    return { w: cols, h: rows, cells: cells };
  }

  // ---------- Model ----------
  var model, stats, center = [0, 0, 0], radius = 50;
  function rebuild() {
    model = CravioMesh.build({ shape: spec.shape, params: spec.params, text: canText ? state.text : "" }, canText ? textGrid(state.text) : null);
    stats = CravioMesh.stats(model);
    center = [0, 0, stats.size[2] / 2];
    // The model's bounding sphere, so the camera can fit all of it.
    radius = Math.sqrt(stats.size[0] * stats.size[0] + stats.size[1] * stats.size[1] + stats.size[2] * stats.size[2]) / 2 + 2;
    var est = CravioMesh.estimate(stats), s = stats.size, f = function (n) { return (Math.round(n * 10) / 10).toString(); };
    var time = est.minutes >= 60 ? Math.floor(est.minutes / 60) + "h " + (est.minutes % 60) + "m" : est.minutes + "m";
    $("cp-dims").textContent = f(s[0]) + " × " + f(s[1]) + " × " + f(s[2]) + " mm";
    $("cp-est").textContent = T.est.replace("{time}", time);
    $("cp-grams").textContent = T.grams.replace("{g}", est.grams);
    upload();
    dirty = true;
  }

  // ---------- WebGL ----------
  var cv = $("cp-canvas"), gl = null;
  try { gl = cv.getContext("webgl", { antialias: true, alpha: true }) || cv.getContext("experimental-webgl"); } catch (e) { gl = null; }
  var prog, lineProg, buf = {}, gridCount = 0;
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function program(vs, fs) { var p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; }
  if (gl) {
    prog = program(
      "attribute vec3 p;attribute vec3 n;uniform mat4 mvp;varying vec3 vN;varying vec3 vP;void main(){vN=n;vP=p;gl_Position=mvp*vec4(p,1.0);}",
      "precision mediump float;varying vec3 vN;varying vec3 vP;uniform vec3 col;uniform vec3 eye;uniform float sp;uniform float sh;uniform float em;uniform float rim;" +
      "void main(){vec3 N=normalize(vN);vec3 V=normalize(eye-vP);if(dot(N,V)<0.0)N=-N;" +
      "vec3 L1=normalize(vec3(0.5,-0.6,0.9));vec3 L2=normalize(vec3(-0.7,0.5,0.4));" +
      "float d=max(dot(N,L1),0.0)*0.85+max(dot(N,L2),0.0)*0.35;vec3 H=normalize(L1+V);float s=pow(max(dot(N,H),0.0),sh)*sp;" +
      "float r=pow(1.0-max(dot(N,V),0.0),2.5)*rim;vec3 c=col*(0.22+d)+vec3(s)+vec3(0.55,0.35,1.0)*r*0.6+vec3(0.13,0.83,0.93)*r*0.35+col*em*1.6;" +
      "gl_FragColor=vec4(c,1.0);}");
    lineProg = program(
      "attribute vec3 p;attribute float a;uniform mat4 mvp;varying float vA;void main(){vA=a;gl_Position=mvp*vec4(p,1.0);}",
      "precision mediump float;varying float vA;uniform vec3 col;void main(){gl_FragColor=vec4(col*vA,vA);}");
    buf.pos = gl.createBuffer(); buf.nor = gl.createBuffer(); buf.grid = gl.createBuffer();
  } else {
    $("cp-nogl").hidden = false;
  }
  function upload() {
    if (!gl) return;
    var a = CravioMesh.arrays(model);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.pos); gl.bufferData(gl.ARRAY_BUFFER, a.positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.nor); gl.bufferData(gl.ARRAY_BUFFER, a.normals, gl.STATIC_DRAW);
    buf.count = a.count; buf.textFrom = a.textFrom;
    // The build plate: a grid of 10 mm cells around the model, fading out at the edges.
    var half = Math.max(60, Math.ceil(radius * 2.2 / 10) * 10), pts = [];
    for (var v = -half; v <= half; v += 10) {
      var main = v === 0 ? 1 : 0.55;
      for (var k = 0; k < 2; k++) {
        var x0 = k ? v : -half, y0 = k ? -half : v, x1 = k ? v : half, y1 = k ? half : v, steps = 12;
        for (var s = 0; s < steps; s++) {
          var t0 = s / steps, t1 = (s + 1) / steps;
          var ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0, bx = x0 + (x1 - x0) * t1, by = y0 + (y1 - y0) * t1;
          var fa = Math.max(0, 1 - Math.sqrt(ax * ax + ay * ay) / half), fb = Math.max(0, 1 - Math.sqrt(bx * bx + by * by) / half);
          pts.push(ax, ay, 0, fa * main, bx, by, 0, fb * main);
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.grid); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    gridCount = pts.length / 4;
  }

  // ---------- Camera ----------
  // zoom is relative to the distance that fits the whole model in view (1 = fit).
  var cam = { theta: -0.9, phi: 0.5, zoom: 1 }, dirty = true, FOV = 0.75;
  function fitDist() {
    var asp = cv.width / cv.height, half = Math.min(FOV / 2, Math.atan(Math.tan(FOV / 2) * asp));
    // The tool bars cover part of the view, so leave some room around the model.
    return radius / Math.sin(half) * 1.12;
  }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function look(e, c, u) {
    var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(crs(u, z)), y = crs(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  }
  function norm(v) { var l = Math.sqrt(dot(v, v)) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function resize() {
    var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; }
  }
  function draw() {
    if (!gl) return;
    resize();
    var dist = fitDist() * cam.zoom;
    var eye = [center[0] + dist * Math.cos(cam.phi) * Math.cos(cam.theta), center[1] + dist * Math.cos(cam.phi) * Math.sin(cam.theta), center[2] + dist * Math.sin(cam.phi)];
    var mvp = mul(persp(FOV, cv.width / cv.height, Math.max(0.5, dist / 50), dist * 8), look(eye, center, [0, 0, 1]));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    // Grid first, blended, without writing depth so it never hides the model.
    gl.useProgram(lineProg); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
    gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, "mvp"), false, mvp);
    gl.uniform3fv(gl.getUniformLocation(lineProg, "col"), [0.66, 0.42, 1.0]);
    var lp = gl.getAttribLocation(lineProg, "p"), la = gl.getAttribLocation(lineProg, "a");
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.grid);
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 1, gl.FLOAT, false, 16, 12);
    gl.drawArrays(gl.LINES, 0, gridCount);
    gl.disableVertexAttribArray(la);
    gl.depthMask(true); gl.disable(gl.BLEND);
    // The model.
    var m = MATERIALS[state.material];
    gl.useProgram(prog);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, "mvp"), false, mvp);
    gl.uniform3fv(gl.getUniformLocation(prog, "col"), m.color);
    gl.uniform3fv(gl.getUniformLocation(prog, "eye"), eye);
    gl.uniform1f(gl.getUniformLocation(prog, "sp"), m.spec);
    gl.uniform1f(gl.getUniformLocation(prog, "sh"), m.shine);
    gl.uniform1f(gl.getUniformLocation(prog, "em"), m.emis);
    gl.uniform1f(gl.getUniformLocation(prog, "rim"), m.rim);
    var pp = gl.getAttribLocation(prog, "p"), pn = gl.getAttribLocation(prog, "n");
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.pos); gl.enableVertexAttribArray(pp); gl.vertexAttribPointer(pp, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.nor); gl.enableVertexAttribArray(pn); gl.vertexAttribPointer(pn, 3, gl.FLOAT, false, 0, 0);
    var colLoc = gl.getUniformLocation(prog, "col");
    gl.drawArrays(gl.TRIANGLES, 0, buf.textFrom);
    if (buf.count > buf.textFrom) {
      // Raised lettering is drawn a shade lighter, so it reads like a print's highlights.
      gl.uniform3fv(colLoc, m.text);
      gl.drawArrays(gl.TRIANGLES, buf.textFrom, buf.count - buf.textFrom);
    }
  }
  var last = 0, held = false;
  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    if (state.auto && !held) { cam.theta += dt * 0.45; dirty = true; }
    if (dirty && !document.hidden) { dirty = false; draw(); }
    requestAnimationFrame(frame);
  }

  // ---------- Orbit: drag to turn, pinch or wheel to zoom ----------
  var ptrs = {}, pinch = 0;
  function count() { var n = 0; for (var k in ptrs) n++; return n; }
  function pair() { var a = []; for (var k in ptrs) a.push(ptrs[k]); return a; }
  cv.addEventListener("pointerdown", function (e) { cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; held = true; if (count() === 2) { var p = pair(); pinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); } });
  cv.addEventListener("pointermove", function (e) {
    var p = ptrs[e.pointerId]; if (!p) return;
    var n = count();
    if (n === 1) {
      cam.theta -= (e.clientX - p.x) * 0.009;
      cam.phi = Math.max(0.05, Math.min(1.45, cam.phi + (e.clientY - p.y) * 0.007));
    }
    p.x = e.clientX; p.y = e.clientY;
    if (n === 2) { var q = pair(), d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y); if (pinch) zoom(pinch / d); pinch = d; }
    dirty = true;
  });
  function up(e) { delete ptrs[e.pointerId]; pinch = 0; if (!count()) held = false; }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", function (e) { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  cv.addEventListener("dblclick", function () { cam.zoom = 1; cam.phi = 0.5; dirty = true; });
  function zoom(k) { cam.zoom = Math.max(0.35, Math.min(3, cam.zoom * k)); dirty = true; }
  window.addEventListener("resize", function () { dirty = true; });

  // ---------- Tools ----------
  var autoBtn = $("cp-auto");
  function paintAuto() { autoBtn.setAttribute("aria-pressed", state.auto ? "true" : "false"); }
  autoBtn.onclick = function () { state.auto = !state.auto; paintAuto(); };
  var mats = document.querySelectorAll("[data-mat]");
  function paintMats() { for (var i = 0; i < mats.length; i++) mats[i].setAttribute("aria-checked", mats[i].getAttribute("data-mat") === state.material ? "true" : "false"); $("cp-mat-name").textContent = T.materials[state.material]; }
  for (var i = 0; i < mats.length; i++) mats[i].onclick = function () { state.material = this.getAttribute("data-mat"); paintMats(); dirty = true; changed(); };

  var embossBtn = $("cp-emboss"), form = $("cp-text-form"), input = $("cp-text");
  if (!canText) { embossBtn.disabled = true; embossBtn.title = T.noText; }
  embossBtn.onclick = function () { form.hidden = !form.hidden; embossBtn.setAttribute("aria-expanded", form.hidden ? "false" : "true"); if (!form.hidden) { input.value = state.text; input.focus(); } };
  form.onsubmit = function (e) { e.preventDefault(); state.text = input.value.replace(/\s+/g, " ").trim().slice(0, DATA.maxText); form.hidden = true; embossBtn.setAttribute("aria-expanded", "false"); rebuild(); changed(); };
  input.maxLength = DATA.maxText;

  // In the builder, a change can be kept on the creation (free, no AI needed).
  var saveBtn = $("cp-save");
  function changed() { if (window.__CRAVIO_BUILDER) saveBtn.hidden = state.text === saved.text && state.material === saved.material; }
  saveBtn.onclick = function () {
    try { parent.postMessage({ __cravioPrintSave: { text: state.text, material: state.material } }, "*"); } catch (e) {}
    saveBtn.textContent = T.saving; saveBtn.disabled = true;
  };
  // If the builder could not save, it says so and the button comes back.
  window.addEventListener("message", function (e) {
    if (e.source !== parent || !e.data || e.data.__cravioPrintSaved !== false) return;
    saveBtn.textContent = T.save; saveBtn.disabled = false;
  });

  function fileName(ext) {
    var base = String(DATA.name || spec.title || "cravio-3d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    return (base || "cravio-" + spec.shape) + ext;
  }
  function save(blob, name) {
    var a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  $("cp-stl").onclick = function () { save(new Blob([CravioMesh.toBinaryStl(model, spec.title)], { type: "model/stl" }), fileName(".stl")); };
  $("cp-stl-ascii").onclick = function () { save(new Blob([CravioMesh.toAsciiStl(model, spec.title)], { type: "model/stl" }), fileName("-ascii.stl")); };

  paintAuto(); paintMats(); rebuild();
  setTimeout(function () { $("cp-hint").classList.add("gone"); }, 4500);
  requestAnimationFrame(frame);
})();`;
