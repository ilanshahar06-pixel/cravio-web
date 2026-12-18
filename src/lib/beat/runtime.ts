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
    he: { play: 'נגן', pause: 'השהה', loop: 'לופ', tempo: 'קצב', stems: 'ערוצים', full: 'מלא', instrumental: 'אינסטרומנטלי', chordsOnly: 'אקורדים', exportWav: 'ייצוא WAV', rendering: 'מייצא…', download: '⬇ הורד את ה-WAV', structure: 'מבנה השיר', lyrics: 'מילים', noLyrics: 'קטע אינסטרומנטלי, בלי מילים', version: 'גרסה', plan: 'Free: עד 5 דקות · Pro: עד 12 דקות ואיכות סטודיו', refine: 'דייק ושפר את המדיה...', send: 'שלח', sent: 'הבקשה בשורת הכתיבה, לחץ שלח ליצירת גרסה חדשה', key: 'סולם', p1: '⚡ הגבר קצב (BPM)', p2: '🎸 הוסף סולו גיטרה', p3: '🌙 סגנון Lo-Fi רגוע', p4: '🔥 דרופ עוצמתי', q1: 'הגבר את הקצב (BPM) ותן לשיר יותר אנרגיה', q2: 'הוסף סולו גיטרה חשמלית', q3: 'שנה לסגנון Lo-Fi רגוע', q4: 'הוסף דרופ עוצמתי', audioErr: 'הדפדפן לא הצליח להפעיל סאונד', quality: 'איכות', exportErr: 'הייצוא נכשל, נסה שוב', loadingKit: 'טוען כלי אולפן… {n}/{m}', aiVocal: '🎤 שירת AI', credits: 'כלי אולפן מוקלטים: VCSL (CC0) · tonejs-instruments מאת N. Brosowsky (CC BY 3.0) · שירת ה-AI מסונתזת ושרה את תנועות המילים' },
    en: { play: 'Play', pause: 'Pause', loop: 'Loop', tempo: 'Tempo', stems: 'Stems', full: 'Full', instrumental: 'Instrumental', chordsOnly: 'Chords', exportWav: 'Export WAV', rendering: 'Rendering…', download: '⬇ Download the WAV', structure: 'Structure', lyrics: 'Lyrics', noLyrics: 'Instrumental part, no lyrics', version: 'Version', plan: 'Free: up to 5 min · Pro: up to 12 min and studio quality', refine: 'Refine and improve the media...', send: 'Send', sent: 'Your request is in the prompt bar, press send for a new version', key: 'Key', p1: '⚡ Boost tempo (BPM)', p2: '🎸 Add a guitar solo', p3: '🌙 Calm Lo-Fi style', p4: '🔥 Powerful drop', q1: 'Raise the tempo (BPM) and give the song more energy', q2: 'Add an electric guitar solo', q3: 'Change the style to calm Lo-Fi', q4: 'Add a powerful drop', audioErr: 'Your browser could not start audio', quality: 'Quality', exportErr: 'Export failed, try again', loadingKit: 'Loading studio instruments… {n}/{m}', aiVocal: '🎤 AI vocal', credits: 'Recorded studio instruments: VCSL (CC0) · tonejs-instruments by N. Brosowsky (CC BY 3.0) · the AI vocal is synthesized and sings the vowels of your lyrics' },
    ar: { play: 'تشغيل', pause: 'إيقاف مؤقت', loop: 'تكرار', tempo: 'الإيقاع', stems: 'المسارات', full: 'كامل', instrumental: 'موسيقى فقط', chordsOnly: 'الأكوردات', exportWav: 'تصدير WAV', rendering: 'جارٍ التصدير…', download: '⬇ تنزيل ملف WAV', structure: 'بنية الأغنية', lyrics: 'الكلمات', noLyrics: 'مقطع موسيقي بلا كلمات', version: 'نسخة', plan: 'Free: حتى 5 دقائق · Pro: حتى 12 دقيقة وجودة استوديو', refine: 'حسّن الوسائط ودقّقها...', send: 'إرسال', sent: 'طلبك في شريط الكتابة، اضغط إرسال لنسخة جديدة', key: 'المقام', p1: '⚡ ارفع الإيقاع (BPM)', p2: '🎸 أضف صولو غيتار', p3: '🌙 أسلوب Lo-Fi هادئ', p4: '🔥 دروب قوي', q1: 'ارفع الإيقاع (BPM) وامنح الأغنية طاقة أكبر', q2: 'أضف صولو غيتار كهربائي', q3: 'غيّر الأسلوب إلى Lo-Fi هادئ', q4: 'أضف دروب قوي', audioErr: 'تعذّر على المتصفح تشغيل الصوت', quality: 'الجودة', exportErr: 'فشل التصدير، حاول مجددًا', loadingKit: 'جارٍ تحميل آلات الاستوديو… {n}/{m}', aiVocal: '🎤 غناء AI', credits: 'آلات استوديو مسجّلة: VCSL (CC0) · tonejs-instruments من N. Brosowsky (CC BY 3.0) · غناء الذكاء الاصطناعي مُركَّب ويغني حروف العلة في كلماتك' },
    ru: { play: 'Играть', pause: 'Пауза', loop: 'Повтор', tempo: 'Темп', stems: 'Дорожки', full: 'Полный', instrumental: 'Инструментал', chordsOnly: 'Аккорды', exportWav: 'Экспорт WAV', rendering: 'Рендер…', download: '⬇ Скачать WAV', structure: 'Структура', lyrics: 'Текст', noLyrics: 'Инструментальная часть, без слов', version: 'Версия', plan: 'Free: до 5 мин · Pro: до 12 мин и студийное качество', refine: 'Уточни и улучши медиа...', send: 'Отправить', sent: 'Запрос в строке ввода, нажми «Отправить» для новой версии', key: 'Тональность', p1: '⚡ Ускорить темп (BPM)', p2: '🎸 Добавить гитарное соло', p3: '🌙 Спокойный Lo-Fi', p4: '🔥 Мощный дроп', q1: 'Ускорь темп (BPM) и добавь песне энергии', q2: 'Добавь соло на электрогитаре', q3: 'Сделай стиль спокойным Lo-Fi', q4: 'Добавь мощный дроп', audioErr: 'Браузер не смог включить звук', quality: 'Качество', exportErr: 'Экспорт не удался, попробуй ещё раз', loadingKit: 'Загружаем студийные инструменты… {n}/{m}', aiVocal: '🎤 AI-вокал', credits: 'Записанные студийные инструменты: VCSL (CC0) · tonejs-instruments, N. Brosowsky (CC BY 3.0) · AI-вокал синтезирован и поёт гласные вашего текста' },
    es: { play: 'Reproducir', pause: 'Pausa', loop: 'Bucle', tempo: 'Tempo', stems: 'Pistas', full: 'Completa', instrumental: 'Instrumental', chordsOnly: 'Acordes', exportWav: 'Exportar WAV', rendering: 'Renderizando…', download: '⬇ Descargar el WAV', structure: 'Estructura', lyrics: 'Letra', noLyrics: 'Parte instrumental, sin letra', version: 'Versión', plan: 'Free: hasta 5 min · Pro: hasta 12 min y calidad de estudio', refine: 'Ajusta y mejora el contenido...', send: 'Enviar', sent: 'Tu petición está en la barra de texto, pulsa enviar para una nueva versión', key: 'Tonalidad', p1: '⚡ Subir tempo (BPM)', p2: '🎸 Añadir solo de guitarra', p3: '🌙 Estilo Lo-Fi tranquilo', p4: '🔥 Drop potente', q1: 'Sube el tempo (BPM) y dale más energía a la canción', q2: 'Añade un solo de guitarra eléctrica', q3: 'Cambia el estilo a Lo-Fi tranquilo', q4: 'Añade un drop potente', audioErr: 'El navegador no pudo iniciar el audio', quality: 'Calidad', exportErr: 'La exportación falló, inténtalo de nuevo', loadingKit: 'Cargando instrumentos de estudio… {n}/{m}', aiVocal: '🎤 Voz IA', credits: 'Instrumentos de estudio grabados: VCSL (CC0) · tonejs-instruments de N. Brosowsky (CC BY 3.0) · la voz IA es sintetizada y canta las vocales de tu letra' }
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
        bars.push({ si: si, ch: ch, voice: voicing(ch), energy: sec.energy, drop: !!sec.drop, preDrop: !!(next && next.drop && b === sec.bars - 1), mel: mel, first: b === 0, sung: !!(sec.lyrics && sec.lyrics.length) });
      }
      // Each line starts at its own time (in bars, quarter-bar steps): given by the song, or evenly spread.
      var ly = sec.lyrics || [], at = sec.lyricBars && sec.lyricBars.length === ly.length ? sec.lyricBars : null;
      for (var li = 0; li < ly.length; li++) {
        var off = at ? at[li] : Math.round(li * sec.bars / ly.length * 4) / 4;
        lines.push({ si: si, bar: start + Math.min(sec.bars - 0.25, Math.max(0, off)), text: ly[li] });
      }
    });
    var out = { bars: bars, lines: lines, starts: starts, totalSteps: bars.length * 16 };
    out.vox = lines.length ? buildVocal(sp, out) : null;
    return out;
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
  function tapeCurve(drive) {
    var n = 2048, c = new Float32Array(n), norm = Math.tanh(drive);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = Math.tanh(x * drive) / norm; }
    return c;
  }
  /** Lo-fi vinyl: soft hiss with random crackles, looping under the whole song. */
  function vinyl(g, dest) {
    var ctx = g.ctx, len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), low = 0;
    for (var i = 0; i < len; i++) {
      low += 0.06 * ((Math.random() * 2 - 1) - low);
      d[i] = low * 0.25 + (Math.random() < 0.00035 ? (Math.random() * 2 - 1) * 0.9 : 0);
    }
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    var gn = ctx.createGain(); gn.gain.value = 0.05;
    s.connect(gn); gn.connect(dest); s.start(0);
    g.extras.push(s);
  }
  function lowpass(ctx, freq, q) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7; return f; }

  function makeGraph(ctx, dest, sp, bpm, stems) {
    var g = { ctx: ctx, sp: sp, white: noiseBuffer(ctx, 'white', 1), hatN: noiseBuffer(ctx, 'hat', 0.5), snareN: noiseBuffer(ctx, 'snare', 0.5), plucks: {}, extras: [], last808: 0 };
    var st = sp.style;
    g.out = ctx.createGain(); g.out.gain.value = 0.55;
    var bus = ctx.createGain();
    g.tone = lowpass(ctx, st === 'lofi' ? 3600 : st === 'acoustic' ? 12000 : 15000, 0.5);
    // Gentle tape saturation on the mix bus (more for lo-fi), then the master chain.
    var sat = ctx.createWaveShaper(); sat.curve = tapeCurve(st === 'lofi' ? 2.2 : st === 'acoustic' ? 1.1 : 1.5);
    bus.connect(sat); sat.connect(g.tone);
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.2;
    // A soft limiter at the very end keeps every peak under full scale.
    var limit = ctx.createWaveShaper(); limit.curve = softClip || (softClip = softClipCurve());
    g.tone.connect(comp); comp.connect(g.out); g.out.connect(limit); limit.connect(dest);
    var rev = ctx.createConvolver(); rev.buffer = impulse(ctx, st === 'lofi' ? 1.6 : st === 'acoustic' ? 1.9 : st === 'trap' ? 2.2 : 2.6);
    var revOut = ctx.createGain(); revOut.gain.value = st === 'synthwave' ? 0.42 : st === 'acoustic' ? 0.24 : 0.3;
    rev.connect(revOut); revOut.connect(bus);
    g.delay = ctx.createDelay(2); g.delay.delayTime.value = (60 / bpm) * 0.75;
    var fb = ctx.createGain(); fb.gain.value = 0.33;
    var dlf = lowpass(ctx, 2600);
    var dOut = ctx.createGain(); dOut.gain.value = 0.3;
    g.delay.connect(dlf); dlf.connect(fb); fb.connect(g.delay); dlf.connect(dOut); dOut.connect(bus);
    g.stems = {}; g.vocalsOn = stems.vocals > 0; g.lastVox = 0;
    // Everything but the drums passes the sidechain duck, pumped by the kick.
    g.duck = ctx.createGain(); g.duck.connect(bus);
    g.duckDepth = st === 'synthwave' ? 0.45 : st === 'cyberpunk' ? 0.55 : st === 'trap' ? 0.2 : 0;
    var sends = { drums: [0.12, 0], bass: [0, 0], chords: [0.5, 0.1], lead: [0.38, 0.55], vocals: [0.42, 0.28] };
    ['drums', 'bass', 'chords', 'lead', 'vocals'].forEach(function (n) {
      var gn = ctx.createGain(); gn.gain.value = stems[n]; gn.connect(n === 'drums' || n === 'vocals' ? bus : g.duck);
      if (sends[n][0]) { var s = ctx.createGain(); s.gain.value = sends[n][0]; gn.connect(s); s.connect(rev); }
      if (sends[n][1]) { var s2 = ctx.createGain(); s2.gain.value = sends[n][1]; gn.connect(s2); s2.connect(g.delay); }
      g.stems[n] = gn;
    });
    // Shared channel filters.
    g.bassF = lowpass(ctx, sp.style === 'lofi' ? 500 : 700, sp.style === 'cyberpunk' ? 6 : 1); g.bassF.connect(g.stems.bass);
    g.chordF = lowpass(ctx, st === 'lofi' ? 1500 : st === 'acoustic' ? 6000 : st === 'trap' ? 2600 : st === 'synthwave' ? 2800 : 1800, st === 'cyberpunk' ? 3 : 0.7); g.chordF.connect(g.stems.chords);
    g.leadF = lowpass(ctx, sp.lead === 'guitar' ? (st === 'acoustic' ? 5200 : 2900) : sp.lead === 'piano' ? 4200 : 3600); g.leadF.connect(g.stems.lead);
    g.leadIn = g.leadF;
    // The 808 gets its own drive, so it growls on phones and stays round on big speakers.
    g.sat808 = ctx.createWaveShaper(); g.sat808.curve = tapeCurve(3); g.sat808.connect(g.stems.bass);
    if (st === 'lofi') vinyl(g, bus);
    if (sp.lead === 'guitar' && st !== 'acoustic') {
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
  // ---------- Studio samples ----------
  // Real recorded instruments (CC0 / CC BY 3.0, see the credits line), fetched once from a pinned
  // CDN path, decoded and kept. Until they arrive, or if they never do, the synths play instead.
  var SAMPLE_BASE = 'https://cdn.jsdelivr.net/gh/ilanshahar06-pixel/cravio-web@282b224e1088804de1e39fdf168012977f419ad6/public/beat/';
  var KITS = {
    piano: { C3: 48, E3: 52, Gs3: 56, C4: 60, E4: 64, Gs4: 68, C5: 72, E5: 76 },
    guitar: { E2: 40, Gs2: 44, C3: 48, E3: 52, Gs3: 56, C4: 60, E4: 64, Gs4: 68 },
    bass: { E1: 28, G1: 31, As1: 34, Cs2: 37, E2: 40, G2: 43, As2: 46, Cs3: 49 },
    strings: { C3: 48, E3: 52, Gs3: 56, C4: 60, E4: 64 }
  };
  var DRUM_FILES = { hat: 'hat.wav', hat2: 'hat2.wav', openhat: 'openhat.wav', clap: 'clap.wav', shaker: 'shaker.wav', cajonKick: 'cajon-kick.wav', cajonSlap: 'cajon-slap.wav', crash: 'crash.mp3' };
  var STYLE_SAMPLES = {
    synthwave: { kits: [], drums: ['hat', 'hat2', 'openhat', 'clap', 'crash'] },
    lofi: { kits: ['piano', 'bass', 'strings'], drums: ['hat', 'hat2', 'clap', 'shaker'] },
    cyberpunk: { kits: [], drums: ['hat', 'hat2', 'openhat', 'clap', 'crash'] },
    trap: { kits: ['piano'], drums: ['hat', 'hat2', 'openhat', 'clap', 'crash'] },
    acoustic: { kits: ['guitar', 'bass', 'strings', 'piano'], drums: ['hat', 'hat2', 'shaker', 'cajonKick', 'cajonSlap', 'crash'] }
  };
  var SMP = {}, smpLoads = {}, decoder = null;
  function decodeCtx() {
    if (decoder) return decoder;
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    decoder = new Off(1, 1, 44100);
    return decoder;
  }
  function loadOne(key, url) {
    if (smpLoads[key]) return smpLoads[key];
    smpLoads[key] = new Promise(function (resolve) {
      if (!window.fetch) { resolve(); return; }
      fetch(url).then(function (r) { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }).then(function (arr) {
        decodeCtx().decodeAudioData(arr, function (buf) {
          // Skip the silence an MP3 encoder puts before the attack, so hits land on the beat.
          var d = buf.getChannelData(0), off = 0;
          while (off < d.length && Math.abs(d[off]) < 0.004) off++;
          SMP[key] = { buf: buf, off: Math.max(0, off - 16) / buf.sampleRate };
          resolve();
        }, function () { resolve(); });
      }).catch(function () { resolve(); });
    });
    return smpLoads[key];
  }
  /** Loads what a song's style needs; resolves when done or after the time limit, never rejects. */
  function loadSamplesFor(sp, onProgress) {
    var need = STYLE_SAMPLES[sp.style] || STYLE_SAMPLES.synthwave, jobs = [];
    var kits = need.kits.slice();
    if (sp.lead === 'piano' && kits.indexOf('piano') < 0) kits.push('piano');
    kits.forEach(function (k) { Object.keys(KITS[k]).forEach(function (n) { jobs.push([k + ':' + n, SAMPLE_BASE + k + '/' + n + '.mp3']); }); });
    need.drums.forEach(function (d) { jobs.push([d, SAMPLE_BASE + 'drums/' + DRUM_FILES[d]]); });
    var done = 0;
    var all = Promise.all(jobs.map(function (j) { return loadOne(j[0], j[1]).then(function () { done++; if (onProgress) onProgress(done, jobs.length); }); }));
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 12000); })]);
  }
  function hasKit(name) { var ks = Object.keys(KITS[name]); return !!SMP[name + ':' + ks[0]]; }
  /** Plays a pitched sample from a kit: the nearest recorded note, retuned. Returns false if missing. */
  function sampleNote(g, kit, t, midi, dur, amp, dest, pan, rel, attack) {
    var best = null, bestD = 99, notes = KITS[kit];
    for (var n in notes) { var dd = Math.abs(notes[n] - midi); if (dd < bestD && SMP[kit + ':' + n]) { bestD = dd; best = n; } }
    if (!best) return false;
    var smp = SMP[kit + ':' + best], s = g.ctx.createBufferSource(), e = g.ctx.createGain();
    s.buffer = smp.buf; s.playbackRate.value = Math.pow(2, (midi - notes[best]) / 12);
    var end = t + Math.max(0.05, dur) + (rel || 0.25);
    if (attack) { e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(amp, t + attack); }
    else e.gain.setValueAtTime(amp, t);
    e.gain.setValueAtTime(amp, t + Math.max(0.05, dur));
    e.gain.exponentialRampToValueAtTime(0.0001, end);
    s.connect(e); e.connect(panned(g, dest, pan)); s.start(t, smp.off); s.stop(end + 0.02);
    return true;
  }
  /** A one-shot drum sample on the drum bus. Returns false if it is not loaded. */
  function drumHit(g, name, t, amp, pan, rate) {
    var smp = SMP[name]; if (!smp) return false;
    var s = g.ctx.createBufferSource(), e = g.ctx.createGain();
    s.buffer = smp.buf; if (rate) s.playbackRate.value = rate;
    e.gain.value = amp;
    s.connect(e); e.connect(panned(g, g.stems.drums, pan)); s.start(t, smp.off);
    return true;
  }

  // ---------- AI vocal ----------
  // A formant singer: a voice-like source through three vowel resonances, on the melody,
  // one note per syllable of the lyrics, with glides, vibrato and breathy consonants.
  var FORMANTS = { a: [800, 1150, 2900], e: [400, 2000, 2800], i: [300, 2250, 3000], o: [450, 800, 2830], u: [330, 700, 2700] };
  var FORM_GAIN = [1, 0.5, 0.22];
  var VOWEL_OF = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i', 'а': 'a', 'я': 'a', 'е': 'e', 'э': 'e', 'ё': 'o', 'и': 'i', 'ы': 'i', 'о': 'o', 'у': 'u', 'ю': 'u', 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u',
    'ו': 'o', 'י': 'i', 'א': 'a', 'ה': 'a', 'ע': 'a', 'ا': 'a', 'و': 'u', 'ي': 'i', 'ى': 'a', 'آ': 'a', 'ة': 'a' };
  var SIBILANT = /[szcxшщжсзצזסשثسشصز]/i, PLOSIVE = /[tkpdbgтдкгпбטתקכפבדגطتكقبد]/i;
  /** Rough syllables of one lyric line, each with its vowel and starting consonant. */
  function syllables(text) {
    var out = [];
    String(text).toLowerCase().split(/\s+/).forEach(function (w) {
      w = w.replace(/[^\u0590-\u05ff\u0600-\u06ffa-z\u00e0-\u00ff\u0400-\u04ff]/g, '');
      if (!w) return;
      var latinish = /[a-z\u00e0-\u00ff\u0400-\u04ff]/.test(w);
      if (latinish) {
        var re = /[^aeiouyаяеэёиыоуюáéíóúü]*([aeiouyаяеэёиыоуюáéíóúü]+)/g, m, last = 0;
        while ((m = re.exec(w))) { out.push({ v: VOWEL_OF[m[1].charAt(0)] || 'a', c: m[0].charAt(0) }); last = re.lastIndex; }
        if (!last) out.push({ v: 'e', c: w.charAt(0) });
      } else {
        // Hebrew and Arabic are written mostly without vowels: about one syllable per two letters,
        // the vowel taken from a matres lectionis letter when there is one.
        var n = Math.max(1, Math.round(w.length / 2.2));
        for (var k = 0; k < n; k++) {
          var part = w.slice(Math.floor(k * w.length / n), Math.floor((k + 1) * w.length / n)), v = null;
          for (var q = 0; q < part.length && !v; q++) if (q > 0 || part.length === 1) v = VOWEL_OF[part.charAt(q)] || null;
          out.push({ v: v || ['a', 'e', 'a', 'o'][k % 4], c: part.charAt(0) });
        }
      }
    });
    return out;
  }
  /** Turns every lyric line into sung notes on 16th steps: {step, len, midi, v, c}. */
  function buildVocal(sp, song) {
    var key = parseKey(sp.key), scale = key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    var rand = rng(sp.seed * 7 + 3), notes = [], prev = 64;
    function nearestScale(m) { for (var d = 0; d < 7; d++) { var a = m + d, b = m - d; if (scale.indexOf(((a - key.root) % 12 + 12) % 12) >= 0) return a; if (scale.indexOf(((b - key.root) % 12 + 12) % 12) >= 0) return b; } return m; }
    song.lines.forEach(function (l, li) {
      var next = song.lines[li + 1], secEnd = song.starts[l.si] + sp.sections[l.si].bars;
      var endBar = Math.min(next && next.si === l.si ? next.bar : secEnd, l.bar + 2) - 0.125;
      var slots = Math.max(1, Math.floor((endBar - l.bar) * 8)), syl = syllables(l.text);
      if (!syl.length) return;
      while (syl.length > slots) { syl.splice(syl.length - 2, 1); }
      var per = Math.max(1, Math.floor(slots / syl.length)), at = Math.round(l.bar * 16);
      syl.forEach(function (s, k) {
        var bar = song.bars[Math.floor(at / 16)] || song.bars[song.bars.length - 1];
        var target;
        if (k === 0 || k === syl.length - 1) {
          // Phrases start and land on a chord tone.
          var best = prev, bestD = 99;
          bar.ch.iv.forEach(function (iv) { for (var o = 4; o <= 6; o++) { var c = 12 * o + bar.ch.root + iv; var dd = Math.abs(c - prev); if (c >= 57 && c <= 76 && dd < bestD) { bestD = dd; best = c; } } });
          target = best;
        } else {
          var arc = k < syl.length / 2 ? 1 : -1;
          target = nearestScale(prev + arc * [0, 1, 2, 2, 3][Math.floor(rand() * 5)] - (rand() < 0.2 ? arc * 3 : 0));
        }
        target = Math.max(57, Math.min(76, target));
        var len = k === syl.length - 1 ? Math.max(per, Math.round((endBar * 16) - at)) : per;
        notes.push({ step: at, len: Math.max(1, len * 2), midi: target, v: s.v, c: s.c });
        prev = target; at += per * 2;
      });
    });
    var byStep = {};
    notes.forEach(function (n) { (byStep[n.step] || (byStep[n.step] = [])).push(n); });
    return byStep;
  }
  function singNote(g, t, n, sd, from) {
    var c = g.ctx, dur = n.len * sd * 0.92, f = mtof(n.midi), end = t + dur + 0.12;
    var e = c.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.32, t + 0.04);
    e.gain.setValueAtTime(0.3, t + Math.max(0.05, dur - 0.05)); e.gain.exponentialRampToValueAtTime(0.0001, end);
    var src = c.createGain();
    var o1 = c.createOscillator(), o2 = c.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = 9;
    [o1, o2].forEach(function (o) {
      if (from && from !== n.midi && Math.abs(from - n.midi) < 8) { o.frequency.setValueAtTime(mtof(from), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); }
      else o.frequency.setValueAtTime(f, t);
      o.connect(src);
    });
    if (dur > 0.3) {
      var lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 5.4;
      depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.6, dur));
      lfo.connect(depth); depth.connect(o1.frequency); depth.connect(o2.frequency); lfo.start(t); lfo.stop(end);
    }
    var fm = FORMANTS[n.v] || FORMANTS.a;
    fm.forEach(function (ff, k) {
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff * (n.midi > 70 ? 1.08 : 1); bp.Q.value = [7, 11, 14][k];
      var gg = c.createGain(); gg.gain.value = FORM_GAIN[k] * 2.4;
      src.connect(bp); bp.connect(gg); gg.connect(e);
    });
    e.connect(g.stems.vocals);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    // Breath on consonants: a soft "s" hiss or a short "t" tick before the vowel.
    if (SIBILANT.test(n.c)) noiseTo(g, t, g.hatN, 0.06, 0.05, g.stems.vocals, 1);
    else if (PLOSIVE.test(n.c)) noiseTo(g, t, g.snareN, 0.015, 0.06, g.stems.vocals, 1.6);
  }
  function noiseTo(g, t, buf, dur, amp, dest, rate) {
    var s = g.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate || 1;
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.003, amp, 0, dur);
    s.connect(e); e.connect(dest); s.start(t, Math.random() * 0.2); s.stop(end);
  }

  // ---------- Studio instruments ----------
  // Ducks the music under every kick (sidechain), the way a mixing engineer pumps a dance track.
  function duckAt(g, t, depth) {
    if (!depth) return;
    var p = g.duck.gain;
    p.setValueAtTime(1 - depth, t + 0.002);
    p.setTargetAtTime(1, t + 0.03, 0.07);
  }
  // One panner per destination and position, shared by every note sent there.
  function panned(g, dest, pan) {
    if (!pan || !g.ctx.createStereoPanner) return dest;
    var cache = dest.__pans || (dest.__pans = {}), k = String(Math.round(pan * 20));
    if (!cache[k]) { var p = g.ctx.createStereoPanner(); p.pan.value = Math.round(pan * 20) / 20; p.connect(dest); cache[k] = p; }
    return cache[k];
  }
  /** Plucked string (Karplus-Strong), computed once per note and kept. */
  function pluckBuffer(g, midi) {
    if (g.plucks[midi]) return g.plucks[midi];
    var rate = g.ctx.sampleRate, freq = mtof(midi), period = Math.max(2, Math.round(rate / freq));
    var len = Math.floor(rate * 2.2), buf = g.ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
    var ring = new Float32Array(period), i, prev = 0;
    // A slightly filtered burst sounds like a pick on a steel string.
    for (i = 0; i < period; i++) { var x = Math.random() * 2 - 1; ring[i] = (x + prev) * 0.5; prev = x; }
    var damp = 0.4985 + Math.min(0.0012, freq / 400000), idx = 0, peak = 0.0001;
    for (i = 0; i < len; i++) {
      var nxt = (idx + 1) % period, v = ring[idx];
      ring[idx] = (v + ring[nxt]) * damp;
      d[i] = v; if (Math.abs(v) > peak) peak = Math.abs(v);
      idx = nxt;
    }
    for (i = 0; i < len; i++) d[i] /= peak;
    g.plucks[midi] = buf;
    return buf;
  }
  function pluck(g, t, midi, dur, amp, dest, pan) {
    var s = g.ctx.createBufferSource(); s.buffer = pluckBuffer(g, midi);
    var e = g.ctx.createGain(), end = t + Math.min(2.1, Math.max(0.25, dur));
    e.gain.setValueAtTime(amp, t); e.gain.setValueAtTime(amp, end - 0.08); e.gain.linearRampToValueAtTime(0.0001, end);
    s.connect(e); e.connect(panned(g, dest, pan)); s.start(t); s.stop(end + 0.02);
  }
  /** Acoustic guitar strum: the strings one after another, down or up. */
  function strum(g, t, notes, dur, amp, up) {
    var list = notes.slice().sort(function (a, b) { return a - b; });
    var low = list[0] - 12; list.unshift(low);
    if (up) list.reverse();
    if (hasKit('guitar')) {
      list.forEach(function (n, k) { sampleNote(g, 'guitar', t + k * 0.012, n, dur, amp / Math.sqrt(list.length) * (up ? 0.75 : 1.05), g.chordF, (k / (list.length - 1) - 0.5) * 0.5, 0.2); });
      return;
    }
    list.forEach(function (n, k) { pluck(g, t + k * 0.011, n, dur, amp / Math.sqrt(list.length) * (up ? 0.7 : 1), g.chordF, (k / (list.length - 1) - 0.5) * 0.5); });
  }
  /** FM electric piano: a bell-like tine over a warm body that softens as it rings. */
  function ePiano(g, t, midi, dur, amp, dest, pan) {
    var c = g.ctx, f = mtof(midi), e = c.createGain(), end = env(e.gain, t, 0.004, amp, 0.02, Math.max(0.5, dur * 1.3));
    var car = c.createOscillator(); car.type = 'sine'; car.frequency.value = f;
    var mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = f;
    var idx = c.createGain(); idx.gain.setValueAtTime(f * 2.2, t); idx.gain.exponentialRampToValueAtTime(f * 0.25, t + Math.max(0.3, dur));
    mod.connect(idx); idx.connect(car.frequency);
    var tine = c.createOscillator(); tine.type = 'sine'; tine.frequency.value = f * 4.01;
    var te = c.createGain(); env(te.gain, t, 0.002, amp * 0.18, 0, 0.25);
    car.connect(e); tine.connect(te); te.connect(e); e.connect(panned(g, dest, pan));
    car.start(t); mod.start(t); tine.start(t); car.stop(end); mod.stop(end); tine.stop(t + 0.35);
  }
  /** Five detuned saws per note spread across the stereo field: the classic supersaw pad. */
  function supersaw(g, t, notes, dur, amp, attack) {
    var per = amp / notes.length / 1.9, hold = Math.max(0.05, dur - attack - 0.3), end = 0;
    [[-0.6, [-18, -8]], [0, [0]], [0.6, [8, 18]]].forEach(function (side) {
      var e = g.ctx.createGain(); end = env(e.gain, t, attack, per * (side[0] ? 1 : 0.8), hold, 0.6);
      notes.forEach(function (n) { side[1].forEach(function (d) { oscVoice(g, 'sawtooth', mtof(n), t, end, e, d); }); });
      e.connect(panned(g, g.chordF, side[0]));
    });
  }
  /** Trap 808: a long sine with saturation that glides from the last note. */
  function bass808(g, t, midi, dur, amp, from) {
    var c = g.ctx, o = c.createOscillator(), e = c.createGain(), f = mtof(midi);
    o.type = 'sine';
    if (from && from !== midi) { o.frequency.setValueAtTime(mtof(from), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); }
    else o.frequency.setValueAtTime(f, t);
    var end = env(e.gain, t, 0.003, amp, Math.max(0.05, dur * 0.7), 0.25);
    o.connect(e); e.connect(g.sat808); o.start(t); o.stop(end);
    // A short click so the 808 cuts through on small speakers.
    var k = c.createOscillator(), ke = c.createGain(); k.type = 'triangle'; k.frequency.setValueAtTime(f * 4, t);
    env(ke.gain, t, 0.001, amp * 0.25, 0, 0.03); k.connect(ke); ke.connect(g.stems.bass); k.start(t); k.stop(t + 0.06);
  }

  function bassNote(g, t, midi, dur, style, amp) {
    var e = g.ctx.createGain(), freq = mtof(midi), end;
    if ((style === 'lofi' || style === 'acoustic') && sampleNote(g, 'bass', t, midi, dur * 0.85, amp * 1.25, g.bassF, 0, 0.12)) return;
    if (style === 'lofi' || style === 'acoustic') {
      end = env(e.gain, t, 0.008, amp, dur * 0.6, style === 'acoustic' ? 0.18 : 0.25);
      oscVoice(g, 'triangle', freq, t, end, e); oscVoice(g, 'sine', freq / 2, t, end, e);
    } else if (style === 'cyberpunk') {
      sweep(g.bassF.frequency, t, 2400, 260, dur * 0.9);
      end = env(e.gain, t, 0.004, amp, dur * 0.5, 0.06);
      oscVoice(g, 'square', freq, t, end, e); oscVoice(g, 'sawtooth', freq, t, end, e, 9);
    } else {
      sweep(g.bassF.frequency, t, 1100, 300, dur);
      end = env(e.gain, t, 0.005, amp, dur * 0.55, 0.08);
      oscVoice(g, 'sawtooth', freq, t, end, e, -6); oscVoice(g, 'sawtooth', freq, t, end, e, 6); oscVoice(g, 'sine', freq / 2, t, end, e);
    }
    e.connect(g.bassF);
  }
  function subBoom(g, t, midi) {
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.01, 0.5, 0.2, 1.1);
    var o = oscVoice(g, 'sine', mtof(midi), t, end, e); o.frequency.exponentialRampToValueAtTime(mtof(midi) * 0.7, end);
    e.connect(g.stems.bass);
  }
  function chordNotes(g, t, notes, dur, style, amp) {
    if ((style === 'lofi' || style === 'trap') && hasKit('piano')) {
      notes.forEach(function (n, k) { sampleNote(g, 'piano', t + (style === 'lofi' ? k * 0.02 : 0), n, dur, amp / notes.length * (style === 'trap' ? 1.7 : 2.1), g.chordF, (k % 2 ? 0.25 : -0.25), 0.5); });
      return;
    }
    if (style === 'lofi' || style === 'trap') {
      notes.forEach(function (n, k) { ePiano(g, t + (style === 'lofi' ? k * 0.018 : 0), n, dur, amp / notes.length * 1.5, g.chordF, (k % 2 ? 0.25 : -0.25)); });
      return;
    }
    if (style === 'synthwave') { supersaw(g, t, notes, dur, amp, 0.08); return; }
    var e = g.ctx.createGain(), per = amp / notes.length, end;
    sweep(g.chordF.frequency, t, 3200, 700, dur);
    end = env(e.gain, t, 0.004, per * 1.2, dur * 0.4, 0.08);
    notes.forEach(function (n, k) { oscVoice(g, 'square', mtof(n), t, end, panned(g, e, (k % 2 ? 0.35 : -0.35))); });
    e.connect(g.chordF);
  }
  function leadNote(g, t, midi, dur, kind) {
    var c = g.ctx, e = c.createGain(), freq = mtof(midi), end;
    if (kind === 'piano') { if (!sampleNote(g, 'piano', t, midi, dur, 0.3, g.leadIn, 0, 0.35)) ePiano(g, t, midi, dur, 0.22, g.leadIn, 0); return; }
    if (kind === 'guitar' && g.sp.style === 'acoustic') { if (sampleNote(g, 'guitar', t, midi, dur * 1.4, 0.4, g.leadIn, 0.1, 0.2)) return; pluck(g, t, midi, dur * 1.6, 0.35, g.leadIn, 0.1); return; }
    if (kind === 'guitar') {
      end = env(e.gain, t, 0.006, 0.16, dur * 0.7, 0.18);
      var o = oscVoice(g, 'sawtooth', freq, t, end, e);
      oscVoice(g, 'sawtooth', freq * 1.004, t, end, e);
      if (dur > 0.25) {
        var lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 5.5; depth.gain.value = 18;
        lfo.connect(depth); depth.connect(o.detune); lfo.start(t + 0.08); lfo.stop(end);
      }
    } else {
      end = env(e.gain, t, 0.01, 0.12, dur * 0.75, 0.14);
      var a = oscVoice(g, 'square', freq, t, end, e, -7); oscVoice(g, 'sawtooth', freq, t, end, e, 7);
      if (dur > 0.3) {
        var vib = c.createOscillator(), vd = c.createGain(); vib.frequency.value = 5.2; vd.gain.setValueAtTime(0, t); vd.gain.linearRampToValueAtTime(14, t + dur);
        vib.connect(vd); vd.connect(a.detune); vib.start(t); vib.stop(end);
      }
    }
    e.connect(g.leadIn);
  }

  // ---------- Drums ----------
  function noiseHit(g, t, buf, dur, amp, rate, pan) {
    var s = g.ctx.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate;
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.002, amp, 0, dur);
    s.connect(e); e.connect(panned(g, g.stems.drums, pan)); s.start(t, Math.random() * 0.2); s.stop(end);
  }
  function kick(g, t, amp, heavy, soft) {
    var c = g.ctx, o = c.createOscillator(), e = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(heavy ? 180 : soft ? 110 : 150, t); o.frequency.exponentialRampToValueAtTime(heavy ? 38 : 46, t + (soft ? 0.09 : 0.12));
    var end = env(e.gain, t, 0.003, amp, 0.02, heavy ? 0.6 : soft ? 0.28 : 0.38);
    o.connect(e); e.connect(g.stems.drums); o.start(t); o.stop(end);
    // The beater click on top of the body.
    if (!soft) noiseHit(g, t, g.hatN, 0.012, amp * 0.35, 0.6);
    duckAt(g, t, g.duckDepth);
  }
  function snare(g, t, amp, rim) {
    if (rim && drumHit(g, 'cajonSlap', t, amp * 1.7, 0.1)) return;
    if (!rim && SMP.clap) drumHit(g, 'clap', t, amp * 0.6, -0.05);
    if (rim) { var re = g.ctx.createGain(); var rend = env(re.gain, t, 0.001, amp * 0.6, 0, 0.05); oscVoice(g, 'square', 820, t, rend, re); re.connect(g.stems.drums); noiseHit(g, t, g.hatN, 0.04, amp * 0.35); return; }
    noiseHit(g, t, g.snareN, 0.19, amp);
    var e = g.ctx.createGain(); var end = env(e.gain, t, 0.002, amp * 0.55, 0, 0.1);
    var o = oscVoice(g, 'triangle', 200, t, end, e); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    var o2 = oscVoice(g, 'sine', 330, t, end, e); o2.frequency.exponentialRampToValueAtTime(260, t + 0.06);
    e.connect(g.stems.drums);
  }
  function clap(g, t, amp) { if (drumHit(g, 'clap', t, amp * 1.1, 0.05)) return; for (var i = 0; i < 4; i++) noiseHit(g, t + i * 0.009, g.snareN, i === 3 ? 0.18 : 0.02, amp, 0.85); }
  function hat(g, t, amp, open, pan) { if (drumHit(g, open ? 'openhat' : (Math.random() < 0.5 ? 'hat' : 'hat2'), t, amp * (open ? 1.6 : 2.2), pan == null ? 0.25 : pan, 0.97 + Math.random() * 0.06)) return; noiseHit(g, t, g.hatN, open ? 0.22 : 0.035, amp, 1, pan == null ? 0.25 : pan); }
  function shaker(g, t, amp) { if (drumHit(g, 'shaker', t, amp * 2.6, -0.3)) return; noiseHit(g, t, g.hatN, 0.07, amp, 0.7, -0.3); }
  function riser(g, t, dur) {
    var s = g.ctx.createBufferSource(); s.buffer = g.white; s.loop = true;
    var f = g.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    var e = g.ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.22, t + dur); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    s.connect(f); f.connect(e); e.connect(g.stems.drums); s.start(t); s.stop(t + dur + 0.1);
  }

  /** Plays one 16th-note step of the song at time t. */
  function playStep(g, song, s, t, sd) {
    var bar = song.bars[Math.floor(s / 16)]; if (!bar) return;
    var sp = g.sp, st = sp.style, i = s % 16, e = bar.energy, root = bar.ch.root, bi = Math.floor(s / 16);
    // Lo-fi and trap swing their off-beats; acoustic pop leans back a little.
    if (i % 2 === 1) t += sd * (st === 'lofi' ? 0.18 : st === 'acoustic' ? 0.08 : st === 'trap' ? 0.04 : 0);
    var bassMidi = 36 + root; if (bassMidi > 41) bassMidi -= 12;
    // A crash cymbal opens every big section.
    if (i === 0 && bar.first && (bar.drop || e >= 0.75)) drumHit(g, 'crash', t, 0.32, -0.2);
    // Recorded strings under the warm styles, swelling in slowly.
    if (i === 0 && e >= 0.5 && (st === 'lofi' || st === 'acoustic')) bar.voice.forEach(function (n, k) { sampleNote(g, 'strings', t, n, sd * 15, 0.07, g.chordF, (k % 2 ? 0.4 : -0.4), 0.7, sd * 4); });
    // Chords
    if (st === 'synthwave' && i === 0) chordNotes(g, t, bar.voice, sd * 16, st, 0.34);
    if (st === 'lofi' && (i === 0 || i === 10)) chordNotes(g, t, bar.voice, sd * (i === 0 ? 10 : 6), st, 0.34);
    if (st === 'trap' && i === 0) chordNotes(g, t, bar.voice, sd * 15, st, e > 0.6 ? 0.3 : 0.38);
    if (st === 'cyberpunk') {
      if (e < 0.45 && i === 0) supersaw(g, t, bar.voice, sd * 14, 0.26, 0.2);
      else if (e >= 0.45 && [0, 3, 6, 10, 12].indexOf(i) >= 0) chordNotes(g, t, bar.voice, sd * 2, st, 0.12);
    }
    if (st === 'acoustic') {
      // Down, down-up, up-down-up: the campfire strum, sparser when the song is quiet.
      var pat = e < 0.4 ? [0, 8] : [0, 4, 6, 10, 12, 14];
      var k = pat.indexOf(i);
      if (k >= 0) strum(g, t, bar.voice, sd * (i === 0 ? 8 : 4), i === 0 ? 0.55 : 0.36, k % 2 === 1 && e >= 0.4);
    }
    // Bass
    if (e >= 0.3) {
      if (st === 'synthwave' && i % 2 === 0) bassNote(g, t, bassMidi + (i % 8 === 6 && e > 0.7 ? 12 : 0), sd * 1.6, st, 0.34);
      if (st === 'lofi' && (i === 0 || i === 7 || i === 10)) bassNote(g, t, bassMidi + (i === 7 ? 7 : 0), sd * (i === 0 ? 6 : 3), st, 0.4);
      if (st === 'cyberpunk') bassNote(g, t, bassMidi + (i % 4 === 2 ? 12 : 0), sd * 0.9, st, 0.13);
      if (st === 'acoustic' && (i === 0 || i === 8 || (i === 14 && e > 0.6))) bassNote(g, t, bassMidi + (i === 8 ? 7 : 0), sd * (i === 14 ? 2 : 6), st, 0.36);
      if (st === 'trap') {
        var hits = e > 0.6 ? [0, 3, 6, 10, 14] : [0, 10];
        var hi = hits.indexOf(i);
        if (hi >= 0) {
          var up = i === 14 && bi % 2 === 1 ? 12 : i === 6 ? 7 : 0;
          bass808(g, t, bassMidi + up, sd * ((hits[hi + 1] || 16) - i), 0.55, g.last808);
          g.last808 = bassMidi + up;
        }
      }
    }
    if (bar.drop && s % 64 === 0 && st !== 'trap') subBoom(g, t, bassMidi);
    // Drums
    var drums = e >= 0.25 || bar.drop;
    if (drums) {
      if (st === 'trap') {
        // Half-time: kick on 1 and syncopated, clap+snare on 3, hats in 16ths with rolls.
        if (i === 0 || (i === 7 && e > 0.5) || (i === 11 && bi % 2 === 1)) kick(g, t, bar.drop ? 0.95 : 0.8, bar.drop);
        if (i === 8 && e >= 0.4) { clap(g, t, 0.5); snare(g, t, 0.3); }
        if (e >= 0.35) {
          var rollBar = (bi + sp.seed) % 4 === 3 && e > 0.55;
          if (rollBar && i >= 12) { for (var r = 0; r < 3; r++) hat(g, t + r * sd / 3, 0.07 + r * 0.02, false, 0.3); }
          else if (rollBar && i === 6) { hat(g, t, 0.09); hat(g, t + sd / 2, 0.11); }
          else hat(g, t, i % 4 === 0 ? 0.13 : 0.08);
          if (i === 14 && e > 0.7) hat(g, t, 0.1, true, -0.2);
        }
      } else if (st === 'acoustic') {
        if (i === 0 || (i === 10 && e > 0.55)) { if (drumHit(g, 'cajonKick', t, 0.85)) kick(g, t, 0.35, false, true); else kick(g, t, 0.7, false, true); }
        if (i === 4 || i === 12) snare(g, t, e > 0.65 ? 0.32 : 0.36, e <= 0.65);
        if (e >= 0.35 && i % 2 === 0) shaker(g, t, i % 4 === 2 ? 0.11 : 0.06);
      } else {
        var four = st !== 'lofi' || bar.drop;
        if (bar.drop) { if (i % 4 === 0) kick(g, t, 0.95, true); }
        else if (four) { if (i % 4 === 0 && (e >= 0.45 || i % 8 === 0)) kick(g, t, 0.85); if (st === 'cyberpunk' && i === 14 && e > 0.6) kick(g, t, 0.45); }
        else if (i === 0 || i === 7 || i === 10) kick(g, t, i === 0 ? 0.8 : 0.55, false, true);
        if (e >= 0.45 && (i === 4 || i === 12)) {
          if (st === 'lofi') snare(g, t, 0.3); else if (st === 'cyberpunk' || bar.drop) { clap(g, t, 0.5); snare(g, t, 0.25); } else { snare(g, t, 0.42); clap(g, t, 0.2); }
        }
        var hatEvery = e > 0.75 || st === 'cyberpunk' ? 1 : 2;
        if (e >= 0.35 && i % hatEvery === 0) hat(g, t, (i % 4 === 2 ? 0.15 : 0.08) * (st === 'lofi' ? 0.65 : 1), st === 'synthwave' && i % 4 === 2);
      }
    }
    if (bar.preDrop) {
      if (i === 0) riser(g, t, sd * 16);
      if (i >= 8) snare(g, t, 0.12 + (i - 8) * 0.04);
    }
    // Lead (the melody line, sung parts in a real song)
    var vn = song.vox && song.vox[s];
    if (vn && g.vocalsOn) vn.forEach(function (n) { singNote(g, t, n, sd, g.lastVox); g.lastVox = n.midi; });
    if (sp.lead !== 'none' && e >= 0.4 && !(bar.sung && song.vox && g.vocalsOn)) {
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
      lead: stemMode === 'chords' ? 0 : 1,
      vocals: stemMode === 'full' ? 1 : 0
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
  var samplesP = null, samplesReady = false;
  function preload() {
    samplesReady = false;
    var my = samplesP = loadSamplesFor(spec, function (n, m) {
      if (my !== samplesP || samplesReady) return;
      var l = $('cb-loading'); l.textContent = T.loadingKit.replace('{n}', n).replace('{m}', m); l.hidden = n >= m;
    }).then(function () { if (my === samplesP) { samplesReady = true; $('cb-loading').hidden = true; } });
    return my;
  }
  var starting = false;
  function play() {
    try { ensureCtx(); } catch (e) { flash(T.audioErr); return; }
    if (!samplesReady) {
      // The audio context is unlocked by this click; the song starts as soon as the kit is in.
      if (starting) return;
      starting = true; $('cb-loading').hidden = false;
      samplesP.then(function () { starting = false; if (!playing) play(); });
      return;
    }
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
      setTimeout(function () {
        try { old.out.disconnect(); } catch (e) { /* already gone */ }
        old.extras.forEach(function (x) { try { x.stop(); } catch (e) { /* done */ } });
      }, 250);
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
    vi = i; spec = versions[vi]; song = buildSong(spec); bpm = spec.bpm; pos = 0; preload();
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
    return (samplesP || Promise.resolve()).then(function () { return renderNow(rate); });
  }
  function renderNow(rate) {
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
    if (song.vox) meta.appendChild(el('span', 'cb-chip cb-vocal', T.aiVocal));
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
    $('cb-credits').textContent = T.credits;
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
  preload();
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
