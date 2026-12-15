/**
 * The Cravio Beat player script. It runs inside the creation (an iframe or a published page),
 * reads the song versions from #cravio-beat-data and plays them with the Web Audio API.
 * Audio starts only after a click, so nothing runs while the page is rendered on the server.
 * Kept as plain ES5-style text (no backticks, no template placeholders) so it can be embedded as-is.
 */
export const BEAT_RUNTIME = String.raw`
(function () {
  'use strict';
  var DICT = {
    he: { play: 'נגן', pause: 'השהה', loop: 'לופ', tempo: 'קצב', stems: 'ערוצים', full: 'מלא', instrumental: 'אינסטרומנטלי', chordsOnly: 'אקורדים', exportWav: 'ייצוא WAV', rendering: 'מייצא…', download: '⬇ הורד את ה-WAV', structure: 'מבנה השיר', lyrics: 'מילים', noLyrics: 'קטע אינסטרומנטלי, בלי מילים', version: 'גרסה', plan: 'Free: עד 5 דקות · Pro: עד 12 דקות ואיכות סטודיו', refine: 'דייק ושפר את המדיה...', send: 'שלח', sent: 'הבקשה בשורת הכתיבה, לחץ שלח ליצירת גרסה חדשה', key: 'סולם', p1: '⚡ הגבר קצב (BPM)', p2: '🎸 הוסף סולו גיטרה', p3: '🌙 סגנון Lo-Fi רגוע', p4: '🔥 דרופ עוצמתי', q1: 'הגבר את הקצב (BPM) ותן לשיר יותר אנרגיה', q2: 'הוסף סולו גיטרה חשמלית', q3: 'שנה לסגנון Lo-Fi רגוע', q4: 'הוסף דרופ עוצמתי', audioErr: 'הדפדפן לא הצליח להפעיל סאונד', quality: 'איכות', exportErr: 'הייצוא נכשל, נסה שוב' },
    en: { play: 'Play', pause: 'Pause', loop: 'Loop', tempo: 'Tempo', stems: 'Stems', full: 'Full', instrumental: 'Instrumental', chordsOnly: 'Chords', exportWav: 'Export WAV', rendering: 'Rendering…', download: '⬇ Download the WAV', structure: 'Structure', lyrics: 'Lyrics', noLyrics: 'Instrumental part, no lyrics', version: 'Version', plan: 'Free: up to 5 min · Pro: up to 12 min and studio quality', refine: 'Refine and improve the media...', send: 'Send', sent: 'Your request is in the prompt bar, press send for a new version', key: 'Key', p1: '⚡ Boost tempo (BPM)', p2: '🎸 Add a guitar solo', p3: '🌙 Calm Lo-Fi style', p4: '🔥 Powerful drop', q1: 'Raise the tempo (BPM) and give the song more energy', q2: 'Add an electric guitar solo', q3: 'Change the style to calm Lo-Fi', q4: 'Add a powerful drop', audioErr: 'Your browser could not start audio', quality: 'Quality', exportErr: 'Export failed, try again' },
    ar: { play: 'تشغيل', pause: 'إيقاف مؤقت', loop: 'تكرار', tempo: 'الإيقاع', stems: 'المسارات', full: 'كامل', instrumental: 'موسيقى فقط', chordsOnly: 'الأكوردات', exportWav: 'تصدير WAV', rendering: 'جارٍ التصدير…', download: '⬇ تنزيل ملف WAV', structure: 'بنية الأغنية', lyrics: 'الكلمات', noLyrics: 'مقطع موسيقي بلا كلمات', version: 'نسخة', plan: 'Free: حتى 5 دقائق · Pro: حتى 12 دقيقة وجودة استوديو', refine: 'حسّن الوسائط ودقّقها...', send: 'إرسال', sent: 'طلبك في شريط الكتابة، اضغط إرسال لنسخة جديدة', key: 'المقام', p1: '⚡ ارفع الإيقاع (BPM)', p2: '🎸 أضف صولو غيتار', p3: '🌙 أسلوب Lo-Fi هادئ', p4: '🔥 دروب قوي', q1: 'ارفع الإيقاع (BPM) وامنح الأغنية طاقة أكبر', q2: 'أضف صولو غيتار كهربائي', q3: 'غيّر الأسلوب إلى Lo-Fi هادئ', q4: 'أضف دروب قوي', audioErr: 'تعذّر على المتصفح تشغيل الصوت', quality: 'الجودة', exportErr: 'فشل التصدير، حاول مجددًا' },
    ru: { play: 'Играть', pause: 'Пауза', loop: 'Повтор', tempo: 'Темп', stems: 'Дорожки', full: 'Полный', instrumental: 'Инструментал', chordsOnly: 'Аккорды', exportWav: 'Экспорт WAV', rendering: 'Рендер…', download: '⬇ Скачать WAV', structure: 'Структура', lyrics: 'Текст', noLyrics: 'Инструментальная часть, без слов', version: 'Версия', plan: 'Free: до 5 мин · Pro: до 12 мин и студийное качество', refine: 'Уточни и улучши медиа...', send: 'Отправить', sent: 'Запрос в строке ввода, нажми «Отправить» для новой версии', key: 'Тональность', p1: '⚡ Ускорить темп (BPM)', p2: '🎸 Добавить гитарное соло', p3: '🌙 Спокойный Lo-Fi', p4: '🔥 Мощный дроп', q1: 'Ускорь темп (BPM) и добавь песне энергии', q2: 'Добавь соло на электрогитаре', q3: 'Сделай стиль спокойным Lo-Fi', q4: 'Добавь мощный дроп', audioErr: 'Браузер не смог включить звук', quality: 'Качество', exportErr: 'Экспорт не удался, попробуй ещё раз' },
    es: { play: 'Reproducir', pause: 'Pausa', loop: 'Bucle', tempo: 'Tempo', stems: 'Pistas', full: 'Completa', instrumental: 'Instrumental', chordsOnly: 'Acordes', exportWav: 'Exportar WAV', rendering: 'Renderizando…', download: '⬇ Descargar el WAV', structure: 'Estructura', lyrics: 'Letra', noLyrics: 'Parte instrumental, sin letra', version: 'Versión', plan: 'Free: hasta 5 min · Pro: hasta 12 min y calidad de estudio', refine: 'Ajusta y mejora el contenido...', send: 'Enviar', sent: 'Tu petición está en la barra de texto, pulsa enviar para una nueva versión', key: 'Tonalidad', p1: '⚡ Subir tempo (BPM)', p2: '🎸 Añadir solo de guitarra', p3: '🌙 Estilo Lo-Fi tranquilo', p4: '🔥 Drop potente', q1: 'Sube el tempo (BPM) y dale más energía a la canción', q2: 'Añade un solo de guitarra eléctrica', q3: 'Cambia el estilo a Lo-Fi tranquilo', q4: 'Añade un drop potente', audioErr: 'El navegador no pudo iniciar el audio', quality: 'Calidad', exportErr: 'La exportación falló, inténtalo de nuevo' }
  };

  var DATA;
  try { DATA = JSON.parse(document.getElementById('cravio-beat-data').textContent); } catch (e) { return; }
  var versions = DATA && DATA.versions && DATA.versions.length ? DATA.versions : null;
  if (!versions) return;
  var T = DICT[DATA.lang] || DICT.en;
  var PRO = !!DATA.pro;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Music theory ----------
  var ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], add9: [0, 4, 7, 14], '5': [0, 7, 12] };
  function noteRoot(letter, acc) { var r = letter in ROOT ? ROOT[letter] : 9; return (r + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12; }
  function parseChord(sym) {
    var m = /^([A-G])([#b]?)(.*)$/.exec(sym || '') || ['', 'A', '', 'm'];
    return { root: noteRoot(m[1], m[2]), iv: QUAL[m[3]] || QUAL[''], sym: sym };
  }
  function parseKey(k) {
    var m = /^([A-G])([#b]?)\s*(minor|major)?/.exec(k || '') || ['', 'A', '', 'minor'];
    return { root: noteRoot(m[1], m[2]), minor: m[3] !== 'major' };
  }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function voicing(ch) {
    var base = 48 + ch.root; if (base < 53) base += 12;
    return ch.iv.map(function (i) { return base + i; });
  }

  var RHYTHMS = [
    [[0, 4], [6, 2], [8, 4], [14, 2]],
    [[0, 3], [3, 3], [6, 2], [8, 2], [10, 2], [12, 4]],
    [[0, 2], [2, 1], [3, 3], [6, 2], [8, 2], [10, 1], [11, 3], [14, 2]]
  ];
  function makeMotif(rand, energy, solo) {
    var out = [], deg = 2 + Math.floor(rand() * 3);
    for (var half = 0; half < 2; half++) {
      var r = RHYTHMS[solo ? 2 : energy > 0.75 ? 2 : energy > 0.5 ? 1 : 0];
      for (var i = 0; i < r.length; i++) {
        if (half === 1 && i === r.length - 1 && rand() < 0.5) continue;
        var move = [-2, -1, -1, 1, 1, 2, 0][Math.floor(rand() * 7)];
        deg = Math.max(0, Math.min(9, deg + move));
        out.push({ step: half * 16 + r[i][0], deg: deg, len: r[i][1] });
        if (solo && rand() < 0.35) out.push({ step: half * 16 + r[i][0] + 1, deg: Math.min(9, deg + 1), len: 1 });
      }
    }
    return out;
  }

  function buildSong(sp) {
    var key = parseKey(sp.key), rand = rng(sp.seed);
    var scale = key.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    var melBase = 60 + key.root; if (melBase > 66) melBase -= 12;
    var bars = [], lines = [], starts = [];
    sp.sections.forEach(function (sec, si) {
      var start = bars.length; starts.push(start);
      var solo = sp.lead === 'guitar' && sec.energy >= 0.7;
      var motif = makeMotif(rand, sec.energy, solo);
      var next = sp.sections[si + 1];
      for (var b = 0; b < sec.bars; b++) {
        var ch = parseChord(sec.chords[b % sec.chords.length]);
        var mel = [];
        motif.forEach(function (n) {
          var inBar = n.step - (b % 2) * 16;
          if (inBar < 0 || inBar > 15) return;
          var midi = melBase + scale[n.deg % 5] + 12 * Math.floor(n.deg / 5);
          if (inBar === 0) {
            var best = midi, bestD = 99;
            ch.iv.forEach(function (iv) {
              for (var o = -1; o <= 2; o++) { var c = 48 + ch.root + iv + o * 12, d = Math.abs(c - midi); if (d < bestD) { bestD = d; best = c; } }
            });
            midi = best;
          }
          mel.push({ step: inBar, midi: midi, len: n.len });
        });
        bars.push({ si: si, ch: ch, voice: voicing(ch), energy: sec.energy, drop: !!sec.drop, preDrop: !!(next && next.drop && b === sec.bars - 1), mel: mel });
      }
      // Each line starts at its own time (in bars, quarter-bar steps): given by the song, or evenly spread.
      var ly = sec.lyrics || [], at = sec.lyricBars && sec.lyricBars.length === ly.length ? sec.lyricBars : null;
      for (var li = 0; li < ly.length; li++) {
        var off = at ? at[li] : Math.round(li * sec.bars / ly.length * 4) / 4;
        lines.push({ si: si, bar: start + Math.min(sec.bars - 0.25, Math.max(0, off)), text: ly[li] });
      }
    });
    return { bars: bars, lines: lines, starts: starts, totalSteps: bars.length * 16 };
  }

  // ---------- Sound ----------
  // Every channel shares one filter (with timed sweeps) so long songs render quickly.
  function impulse(ctx, seconds) {
    var len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }
  /** Noise, shaped once: 'hat' keeps the highs, 'snare' the middle, 'white' everything. */
  function noiseBuffer(ctx, kind, seconds) {
    var len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    var prev = 0, low = 0, peak = 0.0001, i;
    for (i = 0; i < len; i++) {
      var x = Math.random() * 2 - 1;
      if (kind === 'hat') { var hp = x - prev; prev = x; d[i] = hp - low; low = hp; }
      else if (kind === 'snare') { low += 0.35 * (x - low); d[i] = low - prev; prev = low * 0.6; }
      else d[i] = x;
      if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
    }
    for (i = 0; i < len; i++) d[i] /= peak;
    return buf;
  }
  function distCurve(amount) {
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (1 + amount) * x / (1 + amount * Math.abs(x)); }
    return c;
  }
  var softClip = null, shaper = null;
  function softClipCurve() {
    var n = 2048, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = (i * 2 / n - 1) * 1.5; c[i] = Math.tanh(x) * 0.95; }
    return c;
  }
  function lowpass(ctx, freq, q) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7; return f; }

  function makeGraph(ctx, dest, sp, bpm, stems) {
    var g = { ctx: ctx, sp: sp, white: noiseBuffer(ctx, 'white', 1), hatN: noiseBuffer(ctx, 'hat', 0.5), snareN: noiseBuffer(ctx, 'snare', 0.5) };
    g.out = ctx.createGain(); g.out.gain.value = 0.55;
    var bus = ctx.createGain();
    g.tone = lowpass(ctx, sp.style === 'lofi' ? 3600 : 15000, 0.5);
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.2;
    // A soft limiter at the very end keeps every peak under full scale.
    var limit = ctx.createWaveShaper(); limit.curve = softClip || (softClip = softClipCurve());
    bus.connect(g.tone); g.tone.connect(comp); comp.connect(g.out); g.out.connect(limit); limit.connect(dest);
    var rev = ctx.createConvolver(); rev.buffer = impulse(ctx, sp.style === 'lofi' ? 1.6 : 2.6);
    var revOut = ctx.createGain(); revOut.gain.value = sp.style === 'synthwave' ? 0.42 : 0.3;
    rev.connect(revOut); revOut.connect(bus);
    g.delay = ctx.createDelay(2); g.delay.delayTime.value = (60 / bpm) * 0.75;
    var fb = ctx.createGain(); fb.gain.value = 0.33;
    var dlf = lowpass(ctx, 2600);
    var dOut = ctx.createGain(); dOut.gain.value = 0.3;
    g.delay.connect(dlf); dlf.connect(fb); fb.connect(g.delay); dlf.connect(dOut); dOut.connect(bus);
    g.stems = {};
    var sends = { drums: [0.12, 0], bass: [0, 0], chords: [0.5, 0.1], lead: [0.38, 0.55] };
    ['drums', 'bass', 'chords', 'lead'].forEach(function (n) {
      var gn = ctx.createGain(); gn.gain.value = stems[n]; gn.connect(bus);
      if (sends[n][0]) { var s = ctx.createGain(); s.gain.value = sends[n][0]; gn.connect(s); s.connect(rev); }
      if (sends[n][1]) { var s2 = ctx.createGain(); s2.gain.value = sends[n][1]; gn.connect(s2); s2.connect(g.delay); }
      g.stems[n] = gn;
    });
    // Shared channel filters.
    g.bassF = lowpass(ctx, sp.style === 'lofi' ? 500 : 700, sp.style === 'cyberpunk' ? 6 : 1); g.bassF.connect(g.stems.bass);
    g.chordF = lowpass(ctx, sp.style === 'lofi' ? 1500 : 1800, sp.style === 'cyberpunk' ? 3 : 0.7); g.chordF.connect(g.stems.chords);
    g.leadF = lowpass(ctx, sp.lead === 'guitar' ? 2900 : sp.lead === 'piano' ? 4200 : 3600); g.leadF.connect(g.stems.lead);
    g.leadIn = g.leadF;
    if (sp.lead === 'guitar') {
      var ws = ctx.createWaveShaper(); ws.curve = shaper || (shaper = distCurve(18)); ws.oversample = '2x';
      ws.connect(g.leadF); g.leadIn = ws;
    }
    return g;
  }

  function env(param, t, a, peak, hold, rel) {
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(peak, t + a);
    param.setValueAtTime(peak, t + a + hold);
    param.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
    return t + a + hold + rel + 0.02;
  }
  function oscVoice(g, type, freq, t, end, dest, detune) {
    var o = g.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end);
    return o;
  }
  function sweep(param, t, from, to, dur) { param.setValueAtTime(from, t); param.exponentialRampToValueAtTime(to, t + dur); }
  function noiseHit(g, t, buf, dur, amp, rate) {
    var s = g.ctx.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate;
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.002, amp, 0, dur);
    s.connect(e); e.connect(g.stems.drums); s.start(t, Math.random() * 0.2); s.stop(end);
  }
  function kick(g, t, amp, heavy) {
    var c = g.ctx, o = c.createOscillator(), e = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(heavy ? 170 : 140, t); o.frequency.exponentialRampToValueAtTime(heavy ? 38 : 45, t + 0.13);
    var end = env(e.gain, t, 0.004, amp, 0.02, heavy ? 0.6 : 0.4);
    o.connect(e); e.connect(g.stems.drums); o.start(t); o.stop(end);
  }
  function snare(g, t, amp) {
    noiseHit(g, t, g.snareN, 0.17, amp);
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.002, amp * 0.5, 0, 0.09);
    var o = oscVoice(g, 'triangle', 185, t, end, e); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    e.connect(g.stems.drums);
  }
  function clap(g, t, amp) { for (var i = 0; i < 3; i++) noiseHit(g, t + i * 0.011, g.snareN, i === 2 ? 0.15 : 0.025, amp, 0.8); }
  function hat(g, t, amp, open) { noiseHit(g, t, g.hatN, open ? 0.2 : 0.04, amp); }
  function riser(g, t, dur) {
    var s = g.ctx.createBufferSource(); s.buffer = g.white; s.loop = true;
    var f = g.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    var e = g.ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.22, t + dur); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    s.connect(f); f.connect(e); e.connect(g.stems.drums); s.start(t); s.stop(t + dur + 0.1);
  }
  function bassNote(g, t, midi, dur, style, amp) {
    var e = g.ctx.createGain(), freq = mtof(midi), end;
    if (style === 'lofi') {
      end = env(e.gain, t, 0.01, amp, dur * 0.6, 0.25);
      oscVoice(g, 'triangle', freq, t, end, e); oscVoice(g, 'sine', freq / 2, t, end, e);
    } else if (style === 'cyberpunk') {
      sweep(g.bassF.frequency, t, 2400, 260, dur * 0.9);
      end = env(e.gain, t, 0.004, amp, dur * 0.5, 0.06);
      oscVoice(g, 'square', freq, t, end, e);
    } else {
      sweep(g.bassF.frequency, t, 900, 320, dur);
      end = env(e.gain, t, 0.005, amp, dur * 0.55, 0.08);
      oscVoice(g, 'sawtooth', freq, t, end, e); oscVoice(g, 'sine', freq / 2, t, end, e);
    }
    e.connect(g.bassF);
  }
  function subBoom(g, t, midi) {
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.01, 0.5, 0.2, 1.1);
    var o = oscVoice(g, 'sine', mtof(midi), t, end, e); o.frequency.exponentialRampToValueAtTime(mtof(midi) * 0.7, end);
    e.connect(g.stems.bass);
  }
  function chordNotes(g, t, notes, dur, style, amp) {
    var e = g.ctx.createGain(), per = amp / notes.length, end;
    if (style === 'lofi') {
      end = env(e.gain, t, 0.012, per * 1.6, 0.05, dur * 0.9);
      notes.forEach(function (n) { oscVoice(g, 'triangle', mtof(n), t, end, e, (Math.random() - 0.5) * 8); });
    } else if (style === 'cyberpunk') {
      sweep(g.chordF.frequency, t, 3200, 700, dur);
      end = env(e.gain, t, 0.004, per * 1.2, dur * 0.4, 0.08);
      notes.forEach(function (n) { oscVoice(g, 'square', mtof(n), t, end, e); });
    } else {
      g.chordF.frequency.setValueAtTime(900, t); g.chordF.frequency.linearRampToValueAtTime(2200, t + dur * 0.5);
      end = env(e.gain, t, 0.09, per, dur * 0.8, 0.5);
      notes.forEach(function (n) { oscVoice(g, 'sawtooth', mtof(n), t, end, e, -8); oscVoice(g, 'sawtooth', mtof(n), t, end, e, 8); });
    }
    e.connect(g.chordF);
  }
  function leadNote(g, t, midi, dur, kind) {
    var c = g.ctx, e = c.createGain(), freq = mtof(midi), end;
    if (kind === 'guitar') {
      end = env(e.gain, t, 0.006, 0.16, dur * 0.7, 0.18);
      var o = oscVoice(g, 'sawtooth', freq, t, end, e);
      if (dur > 0.25) {
        var lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 5.5; depth.gain.value = 18;
        lfo.connect(depth); depth.connect(o.detune); lfo.start(t + 0.08); lfo.stop(end);
      }
    } else if (kind === 'piano') {
      end = env(e.gain, t, 0.004, 0.2, 0.02, Math.max(0.35, dur * 1.4));
      oscVoice(g, 'triangle', freq, t, end, e); oscVoice(g, 'sine', freq * 2, t, end, e);
    } else {
      end = env(e.gain, t, 0.01, 0.13, dur * 0.75, 0.12);
      oscVoice(g, 'square', freq, t, end, e, -5); oscVoice(g, 'sawtooth', freq, t, end, e, 5);
    }
    e.connect(g.leadIn);
  }

  /** Plays one 16th-note step of the song at time t. */
  function playStep(g, song, s, t, sd) {
    var bar = song.bars[Math.floor(s / 16)]; if (!bar) return;
    var sp = g.sp, st = sp.style, i = s % 16, e = bar.energy, root = bar.ch.root;
    if (st === 'lofi' && i % 2 === 1) t += sd * 0.18;
    var bassMidi = 36 + root; if (bassMidi > 41) bassMidi -= 12;
    // Chords
    if (st === 'synthwave' && i === 0) chordNotes(g, t, bar.voice, sd * 16, st, 0.32);
    if (st === 'lofi' && (i === 0 || i === 10)) chordNotes(g, t, bar.voice, sd * (i === 0 ? 10 : 6), st, 0.3);
    if (st === 'cyberpunk') {
      if (e < 0.45 && i === 0) chordNotes(g, t, bar.voice, sd * 14, 'synthwave', 0.26);
      else if (e >= 0.45 && [0, 3, 6, 10, 12].indexOf(i) >= 0) chordNotes(g, t, bar.voice, sd * 2, st, 0.12);
    }
    // Bass
    if (e >= 0.3) {
      if (st === 'synthwave' && i % 2 === 0) bassNote(g, t, bassMidi + (i % 8 === 6 && e > 0.7 ? 12 : 0), sd * 1.6, st, 0.34);
      if (st === 'lofi' && (i === 0 || i === 7 || i === 10)) bassNote(g, t, bassMidi + (i === 7 ? 7 : 0), sd * (i === 0 ? 6 : 3), st, 0.4);
      if (st === 'cyberpunk') bassNote(g, t, bassMidi + (i % 4 === 2 ? 12 : 0), sd * 0.9, st, 0.13);
    }
    if (bar.drop && s % 16 === 0 && s % 64 === 0) subBoom(g, t, bassMidi);
    // Drums
    var drums = e >= 0.25 || bar.drop;
    if (drums) {
      var four = st !== 'lofi' || bar.drop;
      if (bar.drop) { if (i % 4 === 0) kick(g, t, 0.95, true); }
      else if (four) { if (i % 4 === 0 && (e >= 0.45 || i % 8 === 0)) kick(g, t, 0.85); if (st === 'cyberpunk' && i === 14 && e > 0.6) kick(g, t, 0.45); }
      else if (i === 0 || i === 7 || i === 10) kick(g, t, i === 0 ? 0.85 : 0.6);
      if (e >= 0.45 && (i === 4 || i === 12)) {
        if (st === 'lofi') snare(g, t, 0.32); else if (st === 'cyberpunk' || bar.drop) { clap(g, t, 0.5); snare(g, t, 0.25); } else snare(g, t, 0.45);
      }
      var hatEvery = e > 0.75 || st === 'cyberpunk' ? 1 : 2;
      if (e >= 0.35 && i % hatEvery === 0) hat(g, t, (i % 4 === 2 ? 0.16 : 0.09) * (st === 'lofi' ? 0.7 : 1), st === 'synthwave' && i % 4 === 2);
    }
    if (bar.preDrop) {
      if (i === 0) riser(g, t, sd * 16);
      if (i >= 8) snare(g, t, 0.12 + (i - 8) * 0.04);
    }
    // Lead (the melody line, sung parts in a real song)
    if (sp.lead !== 'none' && e >= 0.4) {
      bar.mel.forEach(function (n) { if (n.step === i) leadNote(g, t, n.midi, n.len * sd, sp.lead); });
    }
  }

  // ---------- Player state ----------
  var vi = versions.length - 1, spec, song, bpm;
  var ac = null, analyser = null, g = null, timer = null, endTimer = null;
  var playing = false, pos = 0, nextT = 0, queue = [], loopOn = true, stemMode = 'full', dragging = false;
  function stemGains() {
    return {
      drums: stemMode === 'chords' ? 0 : 1,
      bass: stemMode === 'chords' ? 0 : 1,
      chords: 1,
      lead: stemMode === 'full' ? 1 : 0
    };
  }
  function stepDur() { return 60 / bpm / 4; }
  function fmt(sec) { sec = Math.max(0, Math.floor(sec)); var s = sec % 60; return Math.floor(sec / 60) + ':' + (s < 10 ? '0' : '') + s; }

  function ensureCtx() {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      ac = new C();
      analyser = ac.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.82;
      analyser.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tick() {
    var sd = stepDur();
    while (nextT < ac.currentTime + 0.14) {
      if (pos >= song.totalSteps) {
        if (loopOn) pos = 0;
        else {
          clearInterval(timer); timer = null;
          endTimer = setTimeout(function () { stop(); pos = 0; paint(); }, Math.max(0, (nextT - ac.currentTime) * 1000) + 400);
          return;
        }
      }
      playStep(g, song, pos, nextT, sd);
      queue.push({ s: pos, t: nextT });
      pos++; nextT += sd;
    }
  }
  function play() {
    try { ensureCtx(); } catch (e) { flash(T.audioErr); return; }
    if (pos >= song.totalSteps) pos = 0;
    g = makeGraph(ac, analyser, spec, bpm, stemGains());
    playing = true; queue = []; nextT = ac.currentTime + 0.06;
    tick(); timer = setInterval(tick, 25);
    paint();
  }
  function currentStep() {
    if (!playing || !ac) return pos;
    var now = ac.currentTime;
    while (queue.length > 1 && queue[1].t <= now) queue.shift();
    if (!queue.length) return pos;
    var q = queue[0];
    if (q.t > now) return q.s;
    return q.s + Math.min(1, (now - q.t) / stepDur());
  }
  function stop() {
    var at = currentStep();
    clearInterval(timer); timer = null; clearTimeout(endTimer);
    playing = false;
    var old = g; g = null; queue = [];
    if (old && ac) {
      var now = ac.currentTime;
      old.out.gain.cancelScheduledValues(now); old.out.gain.setValueAtTime(old.out.gain.value, now); old.out.gain.linearRampToValueAtTime(0, now + 0.08);
      setTimeout(function () { try { old.out.disconnect(); } catch (e) { /* already gone */ } }, 250);
    }
    pos = Math.floor(at);
    paint();
  }
  function seek(step) {
    var wasPlaying = playing;
    if (wasPlaying) stop();
    pos = Math.max(0, Math.min(song.totalSteps - 1, Math.floor(step)));
    if (wasPlaying) play(); else paint();
  }
  function loadVersion(i) {
    if (playing) stop();
    vi = i; spec = versions[vi]; song = buildSong(spec); bpm = spec.bpm; pos = 0;
    renderStatic(); paint();
  }

  // ---------- WAV export ----------
  function encodeWav(buf) {
    var ch = buf.numberOfChannels, len = buf.length, rate = buf.sampleRate;
    var out = new DataView(new ArrayBuffer(44 + len * ch * 2));
    function str(o, s) { for (var i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); out.setUint32(4, 36 + len * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, rate, true);
    out.setUint32(28, rate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
    str(36, 'data'); out.setUint32(40, len * ch * 2, true);
    var data = [], o = 44;
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) {
      for (var k = 0; k < ch; k++) { var v = Math.max(-1, Math.min(1, data[k][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    }
    return new Blob([out], { type: 'audio/wav' });
  }
  /** Renders the whole song (current version, tempo and stems) without playing it. */
  function renderSong(rate) {
    var sd = stepDur(), seconds = song.totalSteps * sd + 2.5;
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var off = new Off(2, Math.ceil(seconds * rate), rate);
    var og = makeGraph(off, off.destination, spec, bpm, stemGains());
    for (var s = 0; s < song.totalSteps; s++) playStep(og, song, s, 0.05 + s * sd, sd);
    return off.startRendering();
  }
  var lastUrl = null;
  function exportWav() {
    var btn = $('cb-export'); if (btn.disabled) return;
    btn.disabled = true; btn.textContent = T.rendering;
    var rate = PRO ? 48000 : 32000;
    var done = function () { btn.disabled = false; btn.textContent = T.exportWav; };
    var p;
    try { p = renderSong(rate); } catch (e) { done(); flash(T.exportErr); return; }
    p.then(function (buf) {
      var blob = encodeWav(buf);
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(blob);
      var name = (spec.title || 'cravio-beat').replace(/[\\/:*?"<>|]+/g, '').trim() + '.wav';
      var link = $('cb-download'); link.href = lastUrl; link.download = name; link.hidden = false;
      try { link.click(); } catch (e) { /* the visible link stays */ }
      done();
    }, function () { done(); flash(T.exportErr); });
  }
  window.__cravioBeat = { renderSong: renderSong, encodeWav: encodeWav, song: function () { return song; } };

  // ---------- UI ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function flash(msg) { var f = $('cb-flash'); f.textContent = msg; f.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(function () { f.hidden = true; }, 3500); }

  function renderStatic() {
    document.title = spec.title;
    $('cb-title').textContent = spec.title;
    var meta = $('cb-meta'); meta.innerHTML = '';
    [spec.genre, bpm + ' BPM', T.key + ': ' + spec.key, fmt(song.totalSteps * stepDur())].forEach(function (m, i) {
      var c = el('span', 'cb-chip', m); if (i === 1) c.id = 'cb-bpm-chip'; if (i === 3) c.id = 'cb-len-chip'; meta.appendChild(c);
    });
    var vs = $('cb-versions'); vs.innerHTML = '';
    vs.hidden = versions.length < 2;
    versions.forEach(function (v, i) {
      var b = el('button', 'cb-ver' + (i === vi ? ' on' : ''), 'v' + (i + 1));
      b.type = 'button'; b.title = T.version + ' ' + (i + 1) + ': ' + v.title;
      b.onclick = function () { if (i !== vi) loadVersion(i); };
      vs.appendChild(b);
    });
    $('cb-scrub').max = String(song.totalSteps - 1);
    $('cb-tempo').min = String(Math.max(50, Math.round(spec.bpm * 0.6)));
    $('cb-tempo').max = String(Math.min(200, Math.round(spec.bpm * 1.5)));
    $('cb-tempo').value = String(bpm); $('cb-tempo-v').textContent = bpm + ' BPM';
    var secs = $('cb-sections'); secs.innerHTML = '';
    spec.sections.forEach(function (s, i) {
      var b = el('button', 'cb-sec', s.name + (s.drop ? ' 🔥' : ''));
      b.type = 'button'; b.dataset.i = String(i);
      b.style.flexGrow = String(s.bars);
      b.onclick = function () { seek(song.starts[i] * 16); };
      secs.appendChild(b);
    });
    var ly = $('cb-lyrics'); ly.innerHTML = '';
    if (!song.lines.length) ly.appendChild(el('p', 'cb-empty', T.noLyrics));
    var lastSi = -1;
    song.lines.forEach(function (l, i) {
      if (l.si !== lastSi) { lastSi = l.si; ly.appendChild(el('div', 'cb-ly-sec', spec.sections[l.si].name)); }
      var p = el('p', 'cb-line', l.text); p.dataset.i = String(i);
      p.onclick = function () { seek(Math.round(l.bar * 16)); };
      ly.appendChild(p);
    });
  }

  var lastSec = -1, lastLine = -1;
  function paint() {
    var step = currentStep(), sd = stepDur();
    $('cb-play').classList.toggle('on', playing);
    $('cb-play').setAttribute('aria-label', playing ? T.pause : T.play);
    $('cb-play-icon').textContent = playing ? '❚❚' : '▶';
    $('cb-time').textContent = fmt(step * sd);
    $('cb-total').textContent = fmt(song.totalSteps * sd);
    if (!dragging) $('cb-scrub').value = String(Math.floor(step));
    var pct = (step / Math.max(1, song.totalSteps - 1)) * 100;
    $('cb-scrub').style.setProperty('--p', pct + '%');
    var bar = song.bars[Math.min(song.bars.length - 1, Math.floor(step / 16))];
    var si = bar ? bar.si : 0;
    if (si !== lastSec) {
      lastSec = si;
      var chips = $('cb-sections').children;
      for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', i === si);
    }
    var line = -1, barPos = step / 16;
    for (var j = 0; j < song.lines.length; j++) if (song.lines[j].bar <= barPos + 0.001) line = j;
    if (line !== lastLine) {
      lastLine = line;
      var box = $('cb-lyrics'), all = box.querySelectorAll('.cb-line'), active = null;
      for (var k = 0; k < all.length; k++) { var on = Number(all[k].dataset.i) === line; all[k].classList.toggle('on', on); if (on) active = all[k]; }
      if (active && playing) box.scrollTo({ top: active.offsetTop - box.clientHeight / 2 + active.clientHeight / 2, behavior: 'smooth' });
    }
    var chord = $('cb-chord'); if (chord && bar) chord.textContent = bar.ch.sym;
  }

  // Visualizer: neon frequency bars with the waveform on top.
  var canvas = $('cb-viz'), c2 = canvas.getContext('2d'), freqData = null, waveData = null, phase = 0;
  function draw() {
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, w, h);
    var bars = 56, gap = 3, bw = (w - gap * (bars - 1)) / bars;
    var grad = c2.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, 'rgba(168,85,247,0.95)'); grad.addColorStop(0.6, 'rgba(217,70,239,0.9)'); grad.addColorStop(1, 'rgba(34,211,238,0.95)');
    c2.fillStyle = grad; c2.shadowColor = 'rgba(168,85,247,0.8)'; c2.shadowBlur = 14;
    var live = playing && analyser;
    if (live) {
      if (!freqData) { freqData = new Uint8Array(analyser.frequencyBinCount); waveData = new Uint8Array(analyser.fftSize); }
      analyser.getByteFrequencyData(freqData); analyser.getByteTimeDomainData(waveData);
    }
    phase += 0.03;
    for (var i = 0; i < bars; i++) {
      var v;
      if (live) { var idx = Math.floor(Math.pow(i / bars, 1.7) * freqData.length * 0.7); v = freqData[idx] / 255; }
      else v = 0.06 + 0.05 * Math.sin(phase + i * 0.35);
      var bh = Math.max(3, v * h * 0.9), x = i * (bw + gap);
      c2.beginPath();
      if (c2.roundRect) c2.roundRect(x, h - bh, bw, bh, Math.min(4, bw / 2)); else c2.rect(x, h - bh, bw, bh);
      c2.fill();
    }
    c2.shadowBlur = 10; c2.shadowColor = 'rgba(244,114,182,0.9)';
    c2.strokeStyle = 'rgba(244,114,182,0.95)'; c2.lineWidth = 2; c2.beginPath();
    var n = live ? waveData.length : 120;
    for (var k = 0; k < n; k++) {
      var y = live ? (waveData[k] / 255) * h : h / 2 + Math.sin(phase * 2 + k / 9) * h * 0.04;
      var px = (k / (n - 1)) * w;
      if (k === 0) c2.moveTo(px, y); else c2.lineTo(px, y);
    }
    c2.stroke(); c2.shadowBlur = 0;
    if (playing) paint();
    requestAnimationFrame(draw);
  }

  function setLabels() {
    $('cb-plan').textContent = T.plan;
    $('cb-plan').classList.toggle('pro', PRO);
    $('cb-loop').textContent = '🔁 ' + T.loop;
    $('cb-tempo-l').textContent = T.tempo;
    $('cb-stems-l').textContent = T.stems;
    $('cb-structure-l').textContent = T.structure;
    $('cb-lyrics-l').textContent = T.lyrics;
    $('cb-export').textContent = T.exportWav;
    $('cb-export').title = T.quality + ': ' + (PRO ? '48kHz' : '32kHz');
    $('cb-download').textContent = T.download;
    var stems = { full: T.full, instrumental: T.instrumental, chords: T.chordsOnly };
    var box = $('cb-stems');
    Object.keys(stems).forEach(function (k) {
      var b = el('button', 'cb-seg' + (k === stemMode ? ' on' : ''), stems[k]);
      b.type = 'button'; b.dataset.k = k;
      b.onclick = function () {
        stemMode = k;
        for (var i = 0; i < box.children.length; i++) box.children[i].classList.toggle('on', box.children[i].dataset.k === k);
        if (g && ac) { var gains = stemGains(); Object.keys(gains).forEach(function (n) { g.stems[n].gain.setTargetAtTime(gains[n], ac.currentTime, 0.03); }); }
      };
      box.appendChild(b);
    });
  }

  // Refining is offered only inside the Cravio builder, which marks its preview.
  function setupRefine() {
    if (!window.__CRAVIO_BUILDER) return;
    var wrap = $('cb-refine'); wrap.hidden = false;
    var input = $('cb-refine-in'); input.placeholder = T.refine;
    $('cb-refine-send').textContent = T.send;
    var pills = $('cb-pills');
    [['p1', 'q1'], ['p2', 'q2'], ['p3', 'q3'], ['p4', 'q4']].forEach(function (p) {
      var b = el('button', 'cb-pill', T[p[0]]); b.type = 'button';
      b.onclick = function () { send(T[p[1]]); };
      pills.appendChild(b);
    });
    function send(text) {
      text = String(text || '').trim(); if (!text) return;
      try { parent.postMessage({ __cravioRefine: text.slice(0, 1000) }, '*'); } catch (e) { return; }
      input.value = ''; $('cb-refine-note').textContent = T.sent; $('cb-refine-note').hidden = false;
    }
    $('cb-refine-send').onclick = function () { send(input.value); };
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(input.value); } });
  }

  // ---------- Wire up ----------
  spec = versions[vi]; song = buildSong(spec); bpm = spec.bpm;
  setLabels(); renderStatic(); setupRefine(); paint();
  $('cb-play').onclick = function () { if (playing) stop(); else play(); };
  $('cb-loop').classList.toggle('on', loopOn);
  $('cb-loop').onclick = function () { loopOn = !loopOn; $('cb-loop').classList.toggle('on', loopOn); $('cb-loop').setAttribute('aria-pressed', String(loopOn)); };
  var scrub = $('cb-scrub');
  scrub.addEventListener('input', function () { dragging = true; $('cb-time').textContent = fmt(Number(scrub.value) * stepDur()); });
  scrub.addEventListener('change', function () { dragging = false; seek(Number(scrub.value)); });
  $('cb-tempo').addEventListener('input', function () {
    bpm = Number($('cb-tempo').value) || spec.bpm;
    $('cb-tempo-v').textContent = bpm + ' BPM';
    var chip = $('cb-bpm-chip'); if (chip) chip.textContent = bpm + ' BPM';
    var len = $('cb-len-chip'); if (len) len.textContent = fmt(song.totalSteps * stepDur());
    if (g && ac) g.delay.delayTime.setTargetAtTime((60 / bpm) * 0.75, ac.currentTime, 0.05);
    paint();
  });
  $('cb-export').onclick = exportWav;
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); $('cb-play').click(); }
  });
  requestAnimationFrame(draw);
})();
`;
