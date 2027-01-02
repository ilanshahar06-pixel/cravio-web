// The Cravio Reel player: plain ES5 inside the page. No backticks or dollar-brace in here.
export const REEL_RUNTIME = String.raw`
(function () {
  var DATA = JSON.parse(document.getElementById("cravio-reel-data").textContent);
  var spec = DATA.reel, T = DATA.t, RTL = ["he", "ar", "arz", "fa", "ur", "pa-PK"].indexOf(DATA.lang) >= 0;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $("cr-stage"), ctx = cv.getContext("2d");
  var SIZE = spec.aspect === "9:16" ? [1080, 1920] : spec.aspect === "1:1" ? [1080, 1080] : [1920, 1080];
  var W = SIZE[0], H = SIZE[1], M = Math.min(W, H);
  cv.width = W; cv.height = H;
  var FONT = "Rubik, 'Noto Kufi Arabic', 'Helvetica Neue', 'Segoe UI', Arial, sans-serif";
  var ACC = spec.accent || "#a855f7";

  // ---------- Timeline ----------
  var starts = [], total = 0;
  for (var i = 0; i < spec.scenes.length; i++) { starts.push(total); total += spec.scenes[i].duration; }
  var state = { t: 0, playing: false, muted: false };
  function sceneAt(t) { for (var k = spec.scenes.length - 1; k >= 0; k--) if (t >= starts[k]) return k; return 0; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function clock(s) { s = Math.max(0, Math.floor(s + 0.0001)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }

  // ---------- Media ----------
  var media = [], tainted = false, ready = 0;
  function markReady(m) { if (!m.ready) { m.ready = true; ready++; progress(); dirty = true; } }
  function markFailed(m) { if (!m.failed && !m.ready) { m.failed = true; ready++; progress(); dirty = true; } }
  function load(scene, idx) {
    var m = { el: null, ready: false, failed: false, video: false };
    media[idx] = m;
    if (!scene.media) { markFailed(m); return; }
    function make(cors) {
      var el;
      if (scene.media.type === "video") {
        el = document.createElement("video");
        el.muted = true; el.loop = true; el.playsInline = true; el.setAttribute("playsinline", ""); el.preload = "auto";
        if (cors) el.crossOrigin = "anonymous";
        el.addEventListener("loadeddata", function () { markReady(m); }, { once: true });
        el.addEventListener("seeked", function () { dirty = true; });
        m.video = true;
      } else {
        el = new Image();
        if (cors) el.crossOrigin = "anonymous";
        el.onload = function () { markReady(m); };
      }
      el.onerror = function () {
        // Without CORS the picture still shows, but the video can no longer be recorded.
        if (cors) { tainted = true; make(false); } else markFailed(m);
      };
      el.src = scene.media.url;
      if (m.video) el.load();
      m.el = el;
    }
    make(true);
    // Stills are made on request and can take a while; after 45 s the scene uses a backdrop.
    setTimeout(function () { markFailed(m); }, 45000);
  }
  for (var s = 0; s < spec.scenes.length; s++) load(spec.scenes[s], s);
  function progress() {
    var box = $("cr-loading");
    if (!box) return;
    if (ready >= spec.scenes.length || (media[0] && (media[0].ready || media[0].failed) && ready >= Math.min(2, spec.scenes.length))) box.hidden = true;
    $("cr-loading-t").textContent = T.loading.replace("{n}", String(ready)).replace("{m}", String(spec.scenes.length));
  }
  progress();

  // Film grain: a small noise tile drawn over the frame.
  var grain = document.createElement("canvas"); grain.width = grain.height = 192;
  (function () { var g = grain.getContext("2d"), d = g.createImageData(192, 192); for (var p = 0; p < d.data.length; p += 4) { var v = Math.random() * 255 | 0; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; } g.putImageData(d, 0, 0); })();
  var grainPat = ctx.createPattern(grain, "repeat");

  // ---------- Drawing ----------
  var GRADE = {
    "teal-orange": { filter: "contrast(1.12) saturate(1.12)", shadow: "rgba(0,90,110,0.32)", light: "rgba(255,140,40,0.16)" },
    noir: { filter: "grayscale(1) contrast(1.3) brightness(0.92)", shadow: "rgba(0,0,0,0.25)", light: "rgba(255,255,255,0.04)" },
    warm: { filter: "sepia(0.22) saturate(1.15) contrast(1.06)", shadow: "rgba(60,20,0,0.22)", light: "rgba(255,170,80,0.16)" },
    cool: { filter: "saturate(0.92) contrast(1.1) brightness(0.98)", shadow: "rgba(0,40,90,0.3)", light: "rgba(150,200,255,0.1)" },
    neon: { filter: "saturate(1.4) contrast(1.14)", shadow: "rgba(70,0,110,0.3)", light: "rgba(0,220,255,0.12)" },
    natural: { filter: "contrast(1.05) saturate(1.04)", shadow: "rgba(0,0,0,0.12)", light: "rgba(255,255,255,0.04)" }
  }[spec.grade] || null;
  var canFilter = "filter" in ctx;

  function cover(el) {
    var w = el.videoWidth || el.naturalWidth || W, h = el.videoHeight || el.naturalHeight || H;
    var k = Math.max(W / w, H / h);
    return [w * k, h * k];
  }
  // A camera move over the shot: p is 0..1 through the scene.
  function camera(motion, p) {
    var e = ease(p), z = 1.08, x = 0, y = 0;
    if (motion === "push-in") z = 1.06 + 0.16 * e;
    else if (motion === "pull-out") z = 1.24 - 0.16 * e;
    else if (motion === "pan-left") { z = 1.16; x = (0.5 - e) * 0.1; }
    else if (motion === "pan-right") { z = 1.16; x = (e - 0.5) * 0.1; }
    else if (motion === "rise") { z = 1.16; y = (0.5 - e) * 0.08; }
    else { z = 1.1 + 0.05 * Math.sin(p * 3.1); x = Math.sin(p * 2.3) * 0.02; y = Math.cos(p * 1.7) * 0.015; }
    return { z: z, x: x * W, y: y * H };
  }
  function backdrop(idx, local) {
    // Shots that could not load get a soft lens-light backdrop instead (never a drawing).
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#07040d"); g.addColorStop(1, "#140a24");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (var b = 0; b < 9; b++) {
      var a = (b * 137.5 + idx * 40) * Math.PI / 180, r = M * (0.08 + (b % 4) * 0.05);
      var cx = W * (0.5 + 0.42 * Math.cos(a + local * 0.05)), cy = H * (0.5 + 0.38 * Math.sin(a * 1.3 + local * 0.04));
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, b % 3 === 0 ? ACC + "55" : "rgba(80,200,255,0.16)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  function drawShot(idx, local) {
    var sc = spec.scenes[idx], m = media[idx], p = local / sc.duration;
    if (!m || !m.ready) { backdrop(idx, local); return; }
    var el = m.el, sz = cover(el), cam = camera(sc.motion, p);
    if (m.video && el.readyState < 2) { backdrop(idx, local); return; }
    var w = sz[0] * cam.z, h = sz[1] * cam.z;
    if (canFilter && GRADE) ctx.filter = GRADE.filter;
    try { ctx.drawImage(el, (W - w) / 2 + cam.x, (H - h) / 2 + cam.y, w, h); } catch (e) { backdrop(idx, local); }
    if (canFilter) ctx.filter = "none";
  }
  function grade() {
    if (!GRADE) return;
    ctx.globalCompositeOperation = "soft-light"; ctx.fillStyle = GRADE.shadow; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "overlay";
    var lg = ctx.createLinearGradient(0, 0, W, H); lg.addColorStop(0, GRADE.light); lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  function vignette() {
    var rg = ctx.createRadialGradient(W / 2, H / 2, M * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, "rgba(0,0,0,0.62)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    // A darker floor so titles and subtitles always read.
    var fg = ctx.createLinearGradient(0, H * 0.5, 0, H);
    fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = fg; ctx.fillRect(0, H * 0.5, W, H * 0.5);
  }
  function filmGrain(t) {
    ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = "overlay";
    ctx.translate(((t * 997) % 192) | 0, ((t * 613) % 192) | 0);
    ctx.fillStyle = grainPat; ctx.fillRect(-192, -192, W + 384, H + 384);
    ctx.restore();
  }
  var BAR = spec.aspect === "16:9" ? H * 0.085 : 0;
  function letterbox(t) {
    if (!BAR) return;
    var k = easeOut(t / 1.2), b = BAR * k;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b);
  }

  // ---------- Words ----------
  function font(weight, size) { return weight + " " + Math.round(size) + "px " + FONT; }
  function isLatin(s) { return !/[\u0590-\u06ff\u0400-\u04ff]/.test(s); }
  function wrap(words, max) {
    var lines = [], line = [], w = 0, sp = ctx.measureText(" ").width;
    for (var k = 0; k < words.length; k++) {
      var ww = ctx.measureText(words[k]).width;
      if (line.length && w + sp + ww > max) { lines.push(line); line = []; w = 0; }
      line.push({ text: words[k], w: ww, index: k }); w += (line.length > 1 ? sp : 0) + ww;
    }
    if (line.length) lines.push(line);
    return lines;
  }
  function lineWidth(line) { var sp = ctx.measureText(" ").width, w = 0; for (var k = 0; k < line.length; k++) w += line[k].w + (k ? sp : 0); return w; }
  // Lays words out in reading order (right to left for Hebrew and Arabic) and calls draw for each.
  function layout(lines, align, x, y, lh, draw) {
    var sp = ctx.measureText(" ").width;
    for (var l = 0; l < lines.length; l++) {
      var lw = lineWidth(lines[l]), cx;
      if (align === "center") cx = RTL ? x + lw / 2 : x - lw / 2;
      else cx = x;
      for (var k = 0; k < lines[l].length; k++) {
        var wd = lines[l][k];
        var wx = RTL ? cx - wd.w : cx;
        draw(wd, wx, y + l * lh);
        cx += RTL ? -(wd.w + sp) : wd.w + sp;
      }
    }
  }
  function startX(pad) { return RTL ? W - pad : pad; }

  function titles(idx, local) {
    var sc = spec.scenes[idx], d = sc.duration, out = clamp((d - local) / 0.5, 0, 1);
    var head = sc.headline, kick = sc.kicker, style = sc.titleStyle;
    if (style === "lower-third" && sc.lowerThird) { lowerThird(sc.lowerThird, local, d); if (!head) return; }
    if (!head && !kick) return;
    ctx.save(); ctx.textBaseline = "alphabetic"; ctx.globalAlpha = out; ctx.direction = RTL ? "rtl" : "ltr"; ctx.textAlign = "left";
    var words, size, lines, lh, y0;
    if (style === "cinema") {
      size = M * (spec.aspect === "9:16" ? 0.085 : 0.075);
      var txt = isLatin(head) ? head.toUpperCase() : head;
      ctx.font = font(300, size);
      if ("letterSpacing" in ctx) ctx.letterSpacing = isLatin(head) ? Math.round(size * 0.22) + "px" : "0px";
      words = txt.split(/\s+/).filter(Boolean);
      lines = wrap(words, W * 0.84); lh = size * 1.25; y0 = H / 2 - (lines.length - 1) * lh / 2 + size * 0.35;
      layout(lines, "center", W / 2, y0, lh, function (wd, x, y) {
        var a = easeOut((local - 0.25 - wd.index * 0.12) / 0.9);
        ctx.globalAlpha = out * a; ctx.fillStyle = "#fff";
        ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = size * 0.4;
        ctx.fillText(wd.text, x, y + (1 - a) * size * 0.25);
      });
      // A thin accent rule that draws out from the centre.
      var rw = W * 0.18 * easeOut((local - 0.6) / 1.1);
      ctx.shadowBlur = 0; ctx.globalAlpha = out; ctx.fillStyle = ACC;
      ctx.fillRect(W / 2 - rw / 2, y0 + (lines.length - 1) * lh + size * 0.55, rw, Math.max(2, size * 0.04));
      if (kick) {
        if ("letterSpacing" in ctx) ctx.letterSpacing = isLatin(kick) ? Math.round(size * 0.12) + "px" : "0px";
        ctx.font = font(500, size * 0.32); ctx.fillStyle = "rgba(255,255,255,0.78)";
        ctx.globalAlpha = out * easeOut((local - 0.1) / 0.8);
        var kw = ctx.measureText(isLatin(kick) ? kick.toUpperCase() : kick).width;
        ctx.fillText(isLatin(kick) ? kick.toUpperCase() : kick, RTL ? W / 2 + kw / 2 : W / 2 - kw / 2, y0 - size * 1.05);
      }
    } else if (style === "minimal") {
      size = M * 0.055; ctx.font = font(400, size);
      words = head.split(/\s+/).filter(Boolean); lines = wrap(words, W * 0.8); lh = size * 1.3;
      y0 = H * 0.5;
      layout(lines, "center", W / 2, y0, lh, function (wd, x, y) {
        var a = easeOut((local - 0.2 - wd.index * 0.07) / 0.7);
        ctx.globalAlpha = out * a; ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = size * 0.5;
        ctx.fillText(wd.text, x, y);
      });
    } else {
      // Bold: a heavy statement on the start side, words slamming in one after another.
      size = M * (spec.aspect === "9:16" ? 0.11 : 0.1); ctx.font = font(900, size);
      if ("letterSpacing" in ctx) ctx.letterSpacing = "-" + Math.round(size * 0.02) + "px";
      words = head.split(/\s+/).filter(Boolean); lines = wrap(words, W * 0.78); lh = size * 1.02;
      var pad = W * 0.07, bottom = spec.aspect === "9:16" ? H * 0.66 : H * 0.7;
      y0 = bottom - (lines.length - 1) * lh;
      var barH = lines.length * lh + size * 0.2, bx = RTL ? W - pad + size * 0.3 : pad - size * 0.3 - size * 0.09;
      ctx.fillStyle = ACC; ctx.globalAlpha = out;
      ctx.fillRect(bx, y0 - size * 0.95, size * 0.09, barH * easeOut(local / 0.5));
      if (kick) {
        ctx.font = font(700, size * 0.3); ctx.fillStyle = ACC;
        if ("letterSpacing" in ctx) ctx.letterSpacing = isLatin(kick) ? Math.round(size * 0.06) + "px" : "0px";
        var kt = isLatin(kick) ? kick.toUpperCase() : kick;
        ctx.globalAlpha = out * easeOut((local - 0.05) / 0.5);
        ctx.fillText(kt, RTL ? startX(pad) - ctx.measureText(kt).width : startX(pad), y0 - size * 1.15);
        ctx.font = font(900, size);
        if ("letterSpacing" in ctx) ctx.letterSpacing = "-" + Math.round(size * 0.02) + "px";
      }
      layout(lines, "start", startX(pad), y0, lh, function (wd, x, y) {
        var a = easeOut((local - 0.12 - wd.index * 0.09) / 0.45), sc2 = 1 + (1 - a) * 0.25;
        ctx.save(); ctx.globalAlpha = out * a; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = size * 0.3;
        ctx.translate(x + wd.w / 2, y - size * 0.35); ctx.scale(sc2, sc2); ctx.fillText(wd.text, -wd.w / 2, size * 0.35);
        ctx.restore();
      });
    }
    ctx.restore();
  }
  function lowerThird(lt, local, d) {
    var a = easeOut((local - 0.3) / 0.7) * clamp((d - local) / 0.5, 0, 1);
    if (a <= 0) return;
    var size = M * 0.045, pad = W * 0.06, y = H - BAR - M * (spec.aspect === "9:16" ? 0.42 : 0.2);
    ctx.save(); ctx.direction = RTL ? "rtl" : "ltr"; ctx.textAlign = "left";
    ctx.font = font(800, size); var nw = ctx.measureText(lt.name).width;
    ctx.font = font(400, size * 0.62); var rw = ctx.measureText(lt.role).width;
    var bw = Math.max(nw, rw) + size * 1.4, bh = size * 2.3, slide = (1 - a) * bw * 0.4;
    var x = RTL ? W - pad - bw + slide : pad - slide;
    ctx.globalAlpha = a; ctx.fillStyle = "rgba(12,7,20,0.72)"; ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = ACC; ctx.fillRect(RTL ? x + bw - size * 0.14 : x, y, size * 0.14, bh);
    ctx.fillStyle = "#fff"; ctx.font = font(800, size);
    ctx.fillText(lt.name, RTL ? x + bw - size * 0.6 - nw : x + size * 0.6, y + size * 1.15);
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = font(400, size * 0.62);
    ctx.fillText(lt.role, RTL ? x + bw - size * 0.6 - rw : x + size * 0.6, y + size * 1.9);
    ctx.restore();
  }
  // Subtitles: the whole line in a glass pill, lighting up word by word.
  function caption(idx, local) {
    var sc = spec.scenes[idx];
    if (!sc.caption) return;
    var d = sc.duration, words = sc.caption.split(/\s+/).filter(Boolean);
    var inA = easeOut(local / 0.35), outA = clamp((d - local) / 0.35, 0, 1);
    var size = M * (spec.aspect === "9:16" ? 0.05 : 0.042);
    ctx.save(); ctx.direction = RTL ? "rtl" : "ltr"; ctx.textAlign = "left"; ctx.font = font(700, size);
    var lines = wrap(words, W * 0.8), lh = size * 1.32;
    var bottom = H - BAR - M * (spec.aspect === "9:16" ? 0.26 : 0.075), y0 = bottom - (lines.length - 1) * lh;
    var maxW = 0; for (var l = 0; l < lines.length; l++) maxW = Math.max(maxW, lineWidth(lines[l]));
    ctx.globalAlpha = inA * outA;
    ctx.fillStyle = "rgba(12,7,20,0.55)";
    var px = size * 0.7, bx = W / 2 - maxW / 2 - px, by = y0 - size * 1.05, bw = maxW + px * 2, bh = (lines.length - 1) * lh + size * 1.6, r = size * 0.5;
    ctx.beginPath(); ctx.moveTo(bx + r, by); ctx.arcTo(bx + bw, by, bx + bw, by + bh, r); ctx.arcTo(bx + bw, by + bh, bx, by + bh, r); ctx.arcTo(bx, by + bh, bx, by, r); ctx.arcTo(bx, by, bx + bw, by, r); ctx.closePath(); ctx.fill();
    var spoken = clamp((local - 0.15) / Math.max(0.6, d * 0.85 - 0.15), 0, 1) * words.length;
    layout(lines, "center", W / 2, y0, lh, function (wd, x, y) {
      var on = wd.index < spoken, now = wd.index < spoken && wd.index >= spoken - 1;
      ctx.fillStyle = now ? ACC : on ? "#fff" : "rgba(255,255,255,0.38)";
      if (now) { ctx.shadowColor = ACC; ctx.shadowBlur = size * 0.6; } else ctx.shadowBlur = 0;
      ctx.fillText(wd.text, x, y);
    });
    ctx.restore();
  }

  function sceneFrame(idx, local) {
    drawShot(idx, local);
  }
  // Seamless cross-dissolves for calm cuts; quicker for flashes and slides.
  function trLen(tr) { return tr === "fade" || tr === "blur" ? 1.1 : 0.6; }
  function render(t) {
    t = clamp(t, 0, total);
    var idx = sceneAt(Math.min(t, total - 0.0001)), local = t - starts[idx], sc = spec.scenes[idx];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    var tr = sc.transition, k = idx > 0 && tr !== "cut" ? local / trLen(tr) : 1;
    if (k < 1) {
      var prev = idx - 1;
      sceneFrame(prev, spec.scenes[prev].duration + local);
      ctx.save();
      if (tr === "slide") { ctx.translate((RTL ? -1 : 1) * W * (1 - ease(k)), 0); }
      else ctx.globalAlpha = tr === "flash" ? 1 : ease(k);
      if (tr === "blur" && canFilter) { ctx.filter = "blur(" + Math.round((1 - k) * 18) + "px)"; }
      sceneFrame(idx, local);
      ctx.restore();
      if (canFilter) ctx.filter = "none";
      if (tr === "flash") { ctx.fillStyle = "rgba(255,255,255," + (Math.max(0, 1 - k * 2.2) * 0.9).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
    } else sceneFrame(idx, local);
    grade();
    vignette();
    filmGrain(t);
    titles(idx, local);
    caption(idx, local);
    letterbox(t);
    // Fade in from black, and to black at the end.
    var f = Math.max(1 - t / 0.6, 1 - (total - t) / 0.8, 0);
    if (f > 0) { ctx.fillStyle = "rgba(0,0,0," + Math.min(1, f).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
    syncVideos(idx, local, k < 1 ? idx - 1 : -1);
  }
  function syncVideos(idx, local, prev) {
    for (var v = 0; v < media.length; v++) {
      var m = media[v];
      if (!m || !m.video || !m.ready) continue;
      var el = m.el;
      if (v === idx || v === prev) {
        var lt = v === idx ? local : spec.scenes[v].duration + local, dur = el.duration || 0;
        var want = dur ? lt % dur : lt;
        if (!state.playing || Math.abs(el.currentTime - want) > 0.45) { try { el.currentTime = want; } catch (e) {} }
        if (state.playing && el.paused) { var pr = el.play(); if (pr && pr.catch) pr.catch(function () {}); }
        if (!state.playing && !el.paused) el.pause();
      } else if (!el.paused) el.pause();
    }
  }

  // ---------- Music bed ----------
  var AC = null, bus = null, recDest = null;
  var MOODS = {
    epic: { bpm: 84, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], drums: "big", arp: false, cut: 1400 },
    calm: { bpm: 72, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], drums: "none", arp: true, cut: 1100 },
    dark: { bpm: 76, chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], drums: "big", arp: false, cut: 800 },
    uplifting: { bpm: 112, chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], drums: "pop", arp: true, cut: 2200 },
    luxury: { bpm: 90, chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]], drums: "soft", arp: true, cut: 1500 },
    tech: { bpm: 120, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], drums: "pulse", arp: true, cut: 1900 }
  };
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function impulse(ac, secs) {
    var len = ac.sampleRate * secs, b = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var q = 0; q < len; q++) d[q] = (Math.random() * 2 - 1) * Math.pow(1 - q / len, 2.6); }
    return b;
  }
  var noiseBuf = null;
  function startMusic(from) {
    if (!spec.music) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); var nd = noiseBuf.getChannelData(0); for (var q = 0; q < nd.length; q++) nd[q] = Math.random() * 2 - 1; }
      if (AC.state === "suspended") AC.resume();
      stopMusic();
      var mood = MOODS[spec.mood] || MOODS.epic, now = AC.currentTime + 0.05, beat = 60 / mood.bpm, bar = beat * 4;
      var master = AC.createGain(); master.gain.value = state.muted ? 0 : 0.85;
      var comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
      var verb = AC.createConvolver(); verb.buffer = impulse(AC, 3.2);
      var wet = AC.createGain(); wet.gain.value = 0.32;
      verb.connect(wet); wet.connect(comp); comp.connect(master); master.connect(AC.destination);
      if (recDest) master.connect(recDest);
      bus = { master: master, comp: comp, verb: verb, nodes: [] };
      function out(node, send) { node.connect(comp); if (send) { var sg = AC.createGain(); sg.gain.value = send; node.connect(sg); sg.connect(verb); } }
      function pad(notes, t0, dur) {
        var g = AC.createGain(), f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = mood.cut; f.Q.value = 0.4;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.07, t0 + Math.min(1.4, dur * 0.4)); g.gain.setValueAtTime(0.07, t0 + dur - 0.3); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.6);
        f.connect(g); out(g, 0.9);
        for (var n = 0; n < notes.length; n++) for (var dt = -1; dt <= 1; dt += 2) {
          var o = AC.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(notes[n]); o.detune.value = dt * 9;
          o.connect(f); o.start(t0); o.stop(t0 + dur + 0.7); bus.nodes.push(o);
        }
      }
      function sub(n, t0, dur, lvl) {
        var o = AC.createOscillator(), g = AC.createGain(); o.type = "sine"; o.frequency.value = hz(n - 24);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(lvl, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g); out(g, 0); o.start(t0); o.stop(t0 + dur + 0.05); bus.nodes.push(o);
      }
      function kick(t0, lvl) {
        var o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.16);
        g.gain.setValueAtTime(lvl, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
        o.connect(g); out(g, 0.08); o.start(t0); o.stop(t0 + 0.5); bus.nodes.push(o);
      }
      function noise(t0, dur, lvl, freq, type, send) {
        var sN = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); sN.buffer = noiseBuf;
        f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(lvl, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        sN.connect(f); f.connect(g); out(g, send); sN.start(t0); sN.stop(t0 + dur + 0.05); bus.nodes.push(sN);
      }
      function pluck(n, t0) {
        var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = "triangle"; o.frequency.value = hz(n + 12);
        f.type = "lowpass"; f.frequency.setValueAtTime(3800, t0); f.frequency.exponentialRampToValueAtTime(700, t0 + 0.4);
        g.gain.setValueAtTime(0.05, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
        o.connect(f); f.connect(g); out(g, 0.6); o.start(t0); o.stop(t0 + 1); bus.nodes.push(o);
      }
      function whoosh(t0) {
        var sN = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); sN.buffer = noiseBuf;
        f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t0 - 0.6); f.frequency.exponentialRampToValueAtTime(5000, t0);
        g.gain.setValueAtTime(0.001, t0 - 0.6); g.gain.exponentialRampToValueAtTime(0.18, t0 - 0.05); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
        sN.connect(f); f.connect(g); out(g, 0.5); sN.start(Math.max(AC.currentTime, t0 - 0.6)); sN.stop(t0 + 0.3); bus.nodes.push(sN);
      }
      // Schedule everything from "from" to the end, two bars per chord.
      var nBars = Math.ceil(total / bar) + 1;
      for (var b = 0; b < nBars; b++) {
        var tb = b * bar - from;
        if (tb + bar < 0) continue;
        var chord = mood.chords[Math.floor(b / 2) % mood.chords.length], at = now + Math.max(0, tb);
        if (b % 2 === 0 || tb < 0) pad(chord, now + Math.max(0, tb), tb < 0 ? bar * 2 + tb : bar * 2);
        for (var bt = 0; bt < 4; bt++) {
          var tt = tb + bt * beat;
          if (tt < 0 || tt > total - from) continue;
          var ta = now + tt;
          if (mood.drums === "big" && bt % 2 === 0) { kick(ta, 0.55); sub(chord[0], ta, beat * 1.8, 0.16); }
          if (mood.drums === "pulse") { kick(ta, 0.5); noise(ta + beat / 2, 0.05, 0.05, 8000, "highpass", 0); sub(chord[0], ta + beat / 2, beat / 2, 0.14); }
          if (mood.drums === "pop") { if (bt % 2 === 0) kick(ta, 0.5); else noise(ta, 0.18, 0.16, 1800, "bandpass", 0.25); noise(ta + beat / 2, 0.04, 0.04, 9000, "highpass", 0); }
          if (mood.drums === "soft" && bt === 0) { kick(ta, 0.3); sub(chord[0], ta, bar * 0.9, 0.12); }
          if (mood.drums === "none" && bt === 0) sub(chord[0], ta, bar, 0.08);
          if (mood.arp) { pluck(chord[(b * 4 + bt) % chord.length], ta); if (mood.bpm < 100) pluck(chord[(b * 4 + bt + 2) % chord.length], ta + beat / 2); }
        }
        void at;
      }
      // Whooshes into energetic cuts.
      for (var sI = 1; sI < spec.scenes.length; sI++) { var ts = starts[sI] - from; if (ts > 0.3 && (spec.scenes[sI].transition === "flash" || spec.scenes[sI].transition === "slide")) whoosh(now + ts); }
      // Fade out over the last two seconds.
      var end = now + (total - from);
      master.gain.setValueAtTime(state.muted ? 0 : 0.85, Math.max(now, end - 2)); master.gain.linearRampToValueAtTime(0, end + 0.3);
    } catch (e) { bus = null; }
  }
  function stopMusic() {
    if (!bus) return;
    try { bus.master.gain.cancelScheduledValues(0); bus.master.disconnect(); } catch (e) {}
    for (var n = 0; n < bus.nodes.length; n++) { try { bus.nodes[n].stop(); } catch (e) {} }
    bus = null;
  }

  // ---------- Transport ----------
  var dirty = true, last = 0;
  function play() {
    if (state.t >= total - 0.05) state.t = 0;
    state.playing = true; startMusic(state.t); paint(); post();
  }
  function pause() { state.playing = false; stopMusic(); paint(); post(); dirty = true; }
  function seek(t) { state.t = clamp(Number(t) || 0, 0, total); if (state.playing) startMusic(state.t); dirty = true; paint(); post(); }
  function toggle() { if (state.playing) pause(); else play(); }
  function frame(ts) {
    var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
    if (state.playing) {
      state.t += dt;
      if (state.t >= total) { state.t = total; state.playing = false; stopMusic(); paint(); if (rec) finishRecording(); }
      dirty = true;
    }
    if (dirty) { render(state.t); paintTime(); dirty = false; }
    if (state.playing && ts - lastPost > 100) post();
    requestAnimationFrame(frame);
  }
  var lastPost = 0;
  function post() {
    lastPost = performance.now();
    try { parent.postMessage({ __cravioVideo: { t: state.t, duration: total, playing: state.playing, hasAudio: !!spec.music, scenes: spec.scenes.map(function (s, k) { return { name: s.name, start: starts[k], end: starts[k] + s.duration }; }) } }, "*"); } catch (e) {}
  }
  var parentOrigin = "";
  try { parentOrigin = new URL(document.referrer).origin; } catch (_) {}
  window.addEventListener("message", function (e) {
    if (parent === window || !parentOrigin || e.source !== parent || e.origin !== parentOrigin) return;
    var c = e.data && e.data.__cravioCmd; if (!c) return;
    if (c.type === "play") play(); else if (c.type === "pause") pause(); else if (c.type === "seek" && typeof c.t === "number" && isFinite(c.t)) seek(c.t); else if (c.type === "report") post();
  });

  // ---------- Controls ----------
  var played = false, playBtn = $("cr-play"), big = $("cr-bigplay"), track = $("cr-track"), fill = $("cr-fill"), knob = $("cr-knob");
  function paint() {
    playBtn.textContent = state.playing ? "❚❚" : "▶"; playBtn.setAttribute("aria-label", state.playing ? T.pause : T.play);
    if (state.playing) played = true;
    big.hidden = played;
  }
  function paintTime() {
    $("cr-time").textContent = clock(state.t) + " / " + clock(total);
    var p = total ? state.t / total * 100 : 0;
    fill.style.width = p + "%"; knob.style.insetInlineStart = p + "%";
    track.setAttribute("aria-valuenow", String(Math.round(state.t)));
    var idx = sceneAt(Math.min(state.t, total - 0.0001)), chips = document.querySelectorAll(".cr-scene");
    for (var c = 0; c < chips.length; c++) chips[c].classList.toggle("on", c === idx);
  }
  playBtn.onclick = toggle; big.onclick = play;
  cv.addEventListener("click", toggle);
  // The scrubber, with the scenes marked on it.
  (function () {
    for (var k = 1; k < spec.scenes.length; k++) { var tick = document.createElement("i"); tick.className = "cr-tick"; tick.style.insetInlineStart = (starts[k] / total * 100) + "%"; track.appendChild(tick); }
    track.setAttribute("aria-valuemax", String(Math.round(total)));
    var drag = false;
    function at(e) { var r = track.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; if (getComputedStyle(track).direction === "rtl") x = 1 - x; seek(clamp(x, 0, 1) * total); }
    track.addEventListener("pointerdown", function (e) { drag = true; track.setPointerCapture(e.pointerId); at(e); });
    track.addEventListener("pointermove", function (e) { if (drag) at(e); });
    track.addEventListener("pointerup", function () { drag = false; });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var dir = (e.key === "ArrowRight") !== RTL ? 1 : -1; seek(state.t + dir * 2); }
    });
  })();
  var list = $("cr-scenes");
  spec.scenes.forEach(function (sc, k) {
    var b = document.createElement("button"); b.type = "button"; b.className = "cr-scene";
    var n = document.createElement("b"); n.textContent = sc.name;
    var tm = document.createElement("span"); tm.textContent = clock(starts[k]) + " · " + sc.duration + "s";
    b.appendChild(n); b.appendChild(tm);
    b.onclick = function () { seek(starts[k] + 0.01); };
    list.appendChild(b);
  });
  var muteBtn = $("cr-mute");
  if (!spec.music) muteBtn.hidden = true;
  muteBtn.onclick = function () {
    state.muted = !state.muted; muteBtn.textContent = state.muted ? "🔇" : "🔊"; muteBtn.setAttribute("aria-label", state.muted ? T.unmute : T.mute);
    if (bus) { try { bus.master.gain.cancelScheduledValues(0); bus.master.gain.value = state.muted ? 0 : 0.85; } catch (e) {} }
  };
  $("cr-full").onclick = function () {
    var w = $("cr-stagewrap");
    if (document.fullscreenElement) document.exitFullscreen(); else if (w.requestFullscreen) w.requestFullscreen().catch(function () {});
  };
  document.addEventListener("keydown", function (e) {
    if (e.target && /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
    if (e.key === " ") { e.preventDefault(); toggle(); }
  });
  var credits = [], seen = {};
  spec.scenes.forEach(function (sc) { if (sc.media && sc.media.credit && !seen[sc.media.credit]) { seen[sc.media.credit] = 1; credits.push(sc.media.credit); } });
  if (credits.length) { $("cr-credits").textContent = T.credits + ": " + credits.join(" · "); $("cr-credits").hidden = false; }

  // ---------- Export ----------
  var rec = null, chunks = [], dl = $("cr-dl");
  function fileName(ext) { return (String(spec.title || "cravio-reel").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "cravio-reel") + ext; }
  dl.onclick = function () {
    if (rec) return;
    if (tainted || !cv.captureStream || !window.MediaRecorder) { flash(T.noExport); return; }
    var types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"], type = "";
    for (var k = 0; k < types.length; k++) if (MediaRecorder.isTypeSupported(types[k])) { type = types[k]; break; }
    try {
      var stream = cv.captureStream(30);
      if (spec.music) {
        if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
        recDest = AC.createMediaStreamDestination();
        var tr = recDest.stream.getAudioTracks()[0]; if (tr) stream.addTrack(tr);
      }
      chunks = [];
      rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 12000000 } : undefined);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        var mime = rec.mimeType || type || "video/webm", blob = new Blob(chunks, { type: mime });
        var a = document.createElement("a"), url = URL.createObjectURL(blob);
        a.href = url; a.download = fileName(/mp4/.test(mime) ? ".mp4" : ".webm"); document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        rec = null; recDest = null; dl.disabled = false; dl.textContent = T.download;
      };
      pause(); state.t = 0; dirty = true;
      rec.start(500); dl.disabled = true;
      play();
    } catch (e) { rec = null; recDest = null; flash(T.noExport); }
  };
  function finishRecording() { try { rec.stop(); } catch (e) { rec = null; } }
  // Free plan: the download stops at the cap (Pro has none).
  var CAP = typeof DATA.cap === "number" && DATA.cap > 0 ? DATA.cap : Infinity;
  setInterval(function () { if (rec && state.t >= CAP) { pause(); finishRecording(); if (DATA.capNote) flash(DATA.capNote); } }, 200);
  setInterval(function () { if (rec) dl.textContent = T.exporting.replace("{p}", String(Math.round(state.t / total * 100))); }, 250);
  function flash(msg) { var n = $("cr-note"); n.textContent = msg; n.hidden = false; setTimeout(function () { n.hidden = true; }, 6000); }

  function begin() { paint(); paintTime(); post(); requestAnimationFrame(frame); }
  if (document.fonts && document.fonts.ready) { var done = false; document.fonts.ready.then(function () { if (!done) { done = true; dirty = true; } }); }
  begin();
})();
`;
