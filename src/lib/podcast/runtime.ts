/**
 * The Cravio Pod studio script. It runs inside the creation (an iframe or a published page), reads
 * the episode from #cravio-pod-data and plays it with the browser's speech synthesis: a script
 * viewer with word-by-word highlight, host setup, and a social audiogram drawn on a canvas
 * (neon waveform, karaoke captions, 9:16 / 1:1 / 16:9) with downloads.
 * Where the browser has no voice, captions and the waveform still play from estimated timings.
 * Kept as plain ES5-style text (no backticks, no template placeholders) so it can be embedded as-is.
 */
export const POD_RUNTIME = String.raw`
(function () {
  'use strict';
  var DICT = {
    he: { studio: 'אולפן', gram: 'אודיוגרם', solo: '👤 מגיש יחיד · צלילה לעומק', duo: '👥 שני מגישים · שיחה דינמית', setup: 'הגדרת מגישים', play: 'נגן', pause: 'השהה', prev: 'שורה קודמת', next: 'שורה הבאה', speed: 'מהירות', script: 'תסריט הפרק', aspect: 'יחס תצוגה', reels: '9:16 · רילס', square: '1:1 · פיד', wide: '16:9 · יוטיוב', dlPlayer: '⬇ נגן עצמאי (HTML)', dlSrt: '⬇ כתוביות (SRT)', dlTxt: '⬇ תסריט (TXT)', rec: '⏺ וידאו (ללא קול)', recStop: '⏹ עצור הקלטה', recNote: 'הקול של הדפדפן לא נשמר בהקלטה, אז הווידאו כולל גל וכתוביות בלבד. להקלטת קול השתמשו בהקלטת מסך.', toDuo: 'כתוב מחדש את הפרק כשיחה דינמית בין שני מגישים', toSolo: 'כתוב מחדש את הפרק כצלילה לעומק עם מגיש יחיד', sent: 'הבקשה בשורת הכתיבה, לחצו שלח לגרסה חדשה', noVoice: 'אין קול בשפה הזו במכשיר, הכתוביות והגל ממשיכים בלי קול', noSpeech: 'הדפדפן לא תומך בהקראה, הכתוביות והגל מתנגנים בלי קול', host: 'מגיש', minutes: 'דק׳', lines: 'שורות', engine: 'מנוע קול', instant: 'מיידי · קול הדפדפן', hd: 'קול אולפן נוירוני (HD)', hdMake: 'יצירת קולות אולפן (HD)', hdUpdate: 'עדכון קולות האולפן לשורות ששונו', hdBusy: 'מקליטים את הפרק בקולות אולפן… זה לוקח כדקה', hdNeedsBuilder: 'קולות אולפן נוצרים בעורך של קרביו', hdFailed: 'קול האולפן לא נטען, ממשיכים בקול הדפדפן', hdReady: 'קולות אולפן אנושיים, עם רגש ושיחה טבעית', recHd: '⏺ וידאו עם קול' },
    en: { studio: 'Studio', gram: 'Audiogram', solo: '👤 Single host · deep dive', duo: '👥 Two co-hosts · dynamic banter', setup: 'Host setup', play: 'Play', pause: 'Pause', prev: 'Previous line', next: 'Next line', speed: 'Speed', script: 'Episode script', aspect: 'Aspect ratio', reels: '9:16 · Reels', square: '1:1 · Feed', wide: '16:9 · YouTube', dlPlayer: '⬇ Player (HTML)', dlSrt: '⬇ Captions (SRT)', dlTxt: '⬇ Script (TXT)', rec: '⏺ Video (no voice)', recStop: '⏹ Stop recording', recNote: "The browser's voice can't be recorded, so the video has the waveform and captions only. To keep the voice, use a screen recording.", toDuo: 'Rewrite the episode as dynamic banter between two co-hosts', toSolo: 'Rewrite the episode as a solo deep dive with a single host', sent: 'Your request is in the prompt bar, press send for a new version', noVoice: 'No voice for this language on this device; captions and waveform play silently', noSpeech: "This browser can't read aloud; captions and waveform play silently", host: 'Host', minutes: 'min', lines: 'lines', engine: 'Voice engine', instant: 'Instant · browser speech', hd: 'Studio neural voice (HD)', hdMake: 'Create studio voices (HD)', hdUpdate: 'Update studio voices for changed lines', hdBusy: 'Recording the episode with studio voices… about a minute', hdNeedsBuilder: 'Studio voices are created in the Cravio editor', hdFailed: "The studio voice didn't load; continuing with browser speech", hdReady: 'Lifelike studio voices with natural emotion and banter', recHd: '⏺ Video with voice' },
    ar: { studio: 'الاستوديو', gram: 'أوديوجرام', solo: '👤 مقدم واحد · تعمق', duo: '👥 مقدمان · حوار حيوي', setup: 'إعداد المقدمين', play: 'تشغيل', pause: 'إيقاف مؤقت', prev: 'السطر السابق', next: 'السطر التالي', speed: 'السرعة', script: 'نص الحلقة', aspect: 'نسبة العرض', reels: '9:16 · ريلز', square: '1:1 · منشور', wide: '16:9 · يوتيوب', dlPlayer: '⬇ مشغل مستقل (HTML)', dlSrt: '⬇ ترجمة (SRT)', dlTxt: '⬇ النص (TXT)', rec: '⏺ فيديو (بلا صوت)', recStop: '⏹ إيقاف التسجيل', recNote: 'لا يمكن تسجيل صوت المتصفح، لذا يتضمن الفيديو الموجة والترجمة فقط. لحفظ الصوت استخدم تسجيل الشاشة.', toDuo: 'أعد كتابة الحلقة كحوار حيوي بين مقدمَين', toSolo: 'أعد كتابة الحلقة كتعمق مع مقدم واحد', sent: 'طلبك في شريط الكتابة، اضغط إرسال لنسخة جديدة', noVoice: 'لا يوجد صوت لهذه اللغة على الجهاز؛ تعمل الترجمة والموجة بصمت', noSpeech: 'المتصفح لا يدعم القراءة الصوتية؛ تعمل الترجمة والموجة بصمت', host: 'مقدم', minutes: 'د', lines: 'سطور', engine: 'محرك الصوت', instant: 'فوري · صوت المتصفح', hd: 'صوت استوديو عصبي (HD)', hdMake: 'إنشاء أصوات الاستوديو (HD)', hdUpdate: 'تحديث أصوات الاستوديو للأسطر المعدّلة', hdBusy: 'نسجّل الحلقة بأصوات الاستوديو… نحو دقيقة', hdNeedsBuilder: 'تُنشأ أصوات الاستوديو في محرر كرافيو', hdFailed: 'تعذّر تحميل صوت الاستوديو؛ نتابع بصوت المتصفح', hdReady: 'أصوات استوديو واقعية بمشاعر وحوار طبيعي', recHd: '⏺ فيديو مع الصوت' },
    ru: { studio: 'Студия', gram: 'Аудиограмма', solo: '👤 Один ведущий · глубокий разбор', duo: '👥 Два ведущих · живой диалог', setup: 'Ведущие', play: 'Играть', pause: 'Пауза', prev: 'Предыдущая реплика', next: 'Следующая реплика', speed: 'Скорость', script: 'Сценарий выпуска', aspect: 'Формат', reels: '9:16 · Reels', square: '1:1 · Лента', wide: '16:9 · YouTube', dlPlayer: '⬇ Плеер (HTML)', dlSrt: '⬇ Субтитры (SRT)', dlTxt: '⬇ Сценарий (TXT)', rec: '⏺ Видео (без голоса)', recStop: '⏹ Остановить запись', recNote: 'Голос браузера нельзя записать, поэтому в видео только волна и субтитры. Чтобы сохранить голос, используйте запись экрана.', toDuo: 'Перепиши выпуск как живой диалог двух ведущих', toSolo: 'Перепиши выпуск как глубокий разбор с одним ведущим', sent: 'Запрос в строке ввода, нажми «Отправить» для новой версии', noVoice: 'На устройстве нет голоса для этого языка; субтитры и волна идут без звука', noSpeech: 'Браузер не умеет читать вслух; субтитры и волна идут без звука', host: 'Ведущий', minutes: 'мин', lines: 'реплик', engine: 'Голосовой движок', instant: 'Мгновенно · голос браузера', hd: 'Студийный нейроголос (HD)', hdMake: 'Создать студийные голоса (HD)', hdUpdate: 'Обновить студийные голоса для изменённых реплик', hdBusy: 'Записываем выпуск студийными голосами… около минуты', hdNeedsBuilder: 'Студийные голоса создаются в редакторе Cravio', hdFailed: 'Студийный голос не загрузился; продолжаем голосом браузера', hdReady: 'Живые студийные голоса с естественными эмоциями', recHd: '⏺ Видео с голосом' },
    es: { studio: 'Estudio', gram: 'Audiograma', solo: '👤 Un presentador · a fondo', duo: '👥 Dos presentadores · charla dinámica', setup: 'Presentadores', play: 'Reproducir', pause: 'Pausa', prev: 'Línea anterior', next: 'Línea siguiente', speed: 'Velocidad', script: 'Guion del episodio', aspect: 'Formato', reels: '9:16 · Reels', square: '1:1 · Feed', wide: '16:9 · YouTube', dlPlayer: '⬇ Reproductor (HTML)', dlSrt: '⬇ Subtítulos (SRT)', dlTxt: '⬇ Guion (TXT)', rec: '⏺ Vídeo (sin voz)', recStop: '⏹ Detener grabación', recNote: 'La voz del navegador no se puede grabar, así que el vídeo tiene la onda y los subtítulos. Para conservar la voz, usa una grabación de pantalla.', toDuo: 'Reescribe el episodio como una charla dinámica entre dos presentadores', toSolo: 'Reescribe el episodio a fondo con un solo presentador', sent: 'Tu petición está en la barra de texto, pulsa enviar para una nueva versión', noVoice: 'No hay voz para este idioma en el dispositivo; los subtítulos y la onda siguen sin sonido', noSpeech: 'Este navegador no puede leer en voz alta; los subtítulos y la onda siguen sin sonido', host: 'Presentador', minutes: 'min', lines: 'líneas', engine: 'Motor de voz', instant: 'Instantáneo · voz del navegador', hd: 'Voz neuronal de estudio (HD)', hdMake: 'Crear voces de estudio (HD)', hdUpdate: 'Actualizar las voces de estudio de las líneas cambiadas', hdBusy: 'Grabando el episodio con voces de estudio… alrededor de un minuto', hdNeedsBuilder: 'Las voces de estudio se crean en el editor de Cravio', hdFailed: 'La voz de estudio no cargó; seguimos con la voz del navegador', hdReady: 'Voces de estudio realistas, con emoción y conversación natural', recHd: '⏺ Vídeo con voz' }
  };
  var LANG_TAGS = { he: ['he', 'iw'], en: ['en'], ar: ['ar'], ru: ['ru'], es: ['es'] };
  var WPS = 2.5, GAP = 0.35;

  var PRISTINE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
  var DATA;
  try { DATA = JSON.parse(document.getElementById('cravio-pod-data').textContent); } catch (e) { return; }
  var ep = DATA && DATA.episode;
  if (!ep || !ep.segments || !ep.segments.length) return;
  var LANG = DATA.lang || 'en';
  var T = DICT[LANG] || DICT.en;
  var RTL = LANG === 'he' || LANG === 'ar';
  var $ = function (id) { return document.getElementById(id); };
  var HOST_COLORS = ['#a855f7', '#22d3ee'];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function clock(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function words(text) { return text.split(/\s+/).filter(Boolean); }

  // ---------- Timeline ----------
  var lines = [];
  (function () {
    var t = 0;
    ep.segments.forEach(function (s, si) {
      s.lines.forEach(function (l, li) {
        var w = words(l.text);
        var d = Math.max(0.8, w.length / WPS);
        // Where each word starts in the text, for speech boundary events.
        var offs = [], pos = 0;
        w.forEach(function (word) { var k = l.text.indexOf(word, pos); offs.push(k); pos = k + word.length; });
        lines.push({ seg: si, idx: li, host: l.host, text: l.text, words: w, offs: offs, start: t, end: t + d });
        t += d + GAP;
      });
    });
  })();
  var TOTAL = lines.length ? lines[lines.length - 1].end : 0;
  // Free plan: downloads cover the first minutes of the episode (Pro has no cap).
  var CAP = typeof DATA.cap === 'number' && DATA.cap > 0 ? DATA.cap : Infinity;
  var CAPPED = CAP < TOTAL;
  var dlLines = CAPPED ? lines.filter(function (l) { return l.start < CAP; }) : lines;

  // ---------- Header ----------
  $('cp-title').textContent = ep.title;
  $('cp-tagline').textContent = ep.tagline || '';
  $('cp-cover').textContent = ep.cover || '🎙️';
  $('cp-format').textContent = ep.format === 'duo' ? T.duo : T.solo;
  $('cp-meta').textContent = Math.max(1, Math.round(TOTAL / 60)) + ' ' + T.minutes + ' · ' + lines.length + ' ' + T.lines;
  var hostsBox = $('cp-hosts');
  ep.hosts.forEach(function (h, i) {
    var row = el('div', 'cp-host');
    var av = el('span', 'cp-av', h.emoji);
    av.style.setProperty('--c', HOST_COLORS[i]);
    row.appendChild(av);
    var txt = el('div');
    txt.appendChild(el('b', '', h.name));
    txt.appendChild(el('small', '', h.role || T.host));
    row.appendChild(txt);
    hostsBox.appendChild(row);
  });

  // ---------- Script viewer ----------
  var lineNodes = [], wordNodes = [];
  var scriptBox = $('cp-script');
  ep.segments.forEach(function (s, si) {
    var first = lines.filter(function (l) { return l.seg === si; })[0];
    var mark = el('div', 'cp-topic');
    mark.appendChild(el('span', 'cp-topic-t', s.topic));
    mark.appendChild(el('span', 'cp-ts', clock(first ? first.start : 0)));
    scriptBox.appendChild(mark);
    lines.forEach(function (l, k) {
      if (l.seg !== si) return;
      var h = ep.hosts[l.host] || ep.hosts[0];
      var row = el('button', 'cp-line');
      row.type = 'button';
      var av = el('span', 'cp-av sm', h.emoji);
      av.style.setProperty('--c', HOST_COLORS[l.host]);
      row.appendChild(av);
      var body = el('span', 'cp-body');
      var head = el('span', 'cp-who');
      head.appendChild(el('b', '', h.name));
      head.appendChild(el('span', 'cp-ts', clock(l.start)));
      body.appendChild(head);
      var p = el('span', 'cp-text');
      var ws = [];
      l.words.forEach(function (w, wi) {
        var sp = el('span', 'cp-w', w);
        ws.push(sp);
        p.appendChild(sp);
        if (wi < l.words.length - 1) p.appendChild(document.createTextNode(' '));
      });
      body.appendChild(p);
      row.appendChild(body);
      row.onclick = function () { start(k); };
      scriptBox.appendChild(row);
      lineNodes.push(row);
      wordNodes.push(ws);
    });
  });

  // ---------- Voices ----------
  var synth = window.speechSynthesis;
  var hasSpeech = !!(synth && window.SpeechSynthesisUtterance);
  var voices = [];
  function pickVoices() {
    if (!hasSpeech) return;
    var tags = LANG_TAGS[LANG] || [LANG];
    var all = synth.getVoices() || [];
    voices = all.filter(function (v) {
      var l = (v.lang || '').toLowerCase();
      return tags.some(function (t) { return l === t || l.indexOf(t + '-') === 0 || l.indexOf(t + '_') === 0; });
    });
    if (all.length && !voices.length) note(T.noVoice);
  }
  if (hasSpeech) {
    pickVoices();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoices);
  } else {
    note(T.noSpeech);
  }
  function note(text) { var n = $('cp-voice-note'); n.textContent = text; n.hidden = false; }

  // ---------- Studio voices (HD) ----------
  var V = ep.voice || null;
  var hdReady = !!(V && V.urls && V.urls.length === lines.length && V.urls.every(function (u) { return !!u; }));
  var mode = hdReady ? 'hd' : 'instant';
  var hdEls = [], curAudio = null, AC = null, recDest = null, analyser = null, freq = null, wired = [];
  // One audio graph for the studio voice: it feeds the live waveform and the video recording.
  function ensureAC() {
    if (AC) { if (AC.state === 'suspended' && AC.resume) AC.resume(); return true; }
    try {
      var ACtor = window.AudioContext || window.webkitAudioContext; AC = new ACtor();
      analyser = AC.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.7;
      analyser.connect(AC.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      if (AC.createMediaStreamDestination) recDest = AC.createMediaStreamDestination();
      return true;
    } catch (e) { AC = null; return false; }
  }
  function hdAudio(i) {
    if (!hdEls[i]) { var a = new Audio(); a.crossOrigin = 'anonymous'; a.preload = 'auto'; a.src = V.urls[i]; hdEls[i] = a; }
    return hdEls[i];
  }
  // The voice goes through the analyser (so the waveform dances to the real speech) and,
  // for recordings, into the video's audio track.
  function wire(a, i) {
    if (wired[i] || !ensureAC() || AC.state !== 'running' && AC.state !== 'suspended') return;
    try { var src = AC.createMediaElementSource(a); src.connect(analyser); if (recDest) src.connect(recDest); wired[i] = true; } catch (e) {}
  }
  /** Loudness of the speech now, 0..1, and the spectrum for the bars; null without a live voice. */
  function speechLevel() {
    if (!analyser || mode !== 'hd' || !curAudio || curAudio.paused) return null;
    analyser.getByteFrequencyData(freq);
    var sum = 0; for (var k = 2; k < 48; k++) sum += freq[k];
    return Math.min(1, sum / (46 * 255) * 1.8);
  }
  /** A natural pause after a line: short within a turn, a breath between co-hosts, longer between topics. */
  function pauseAfter(i) {
    var a = lines[i], b = lines[i + 1];
    if (!b) return 0;
    return b.seg !== a.seg ? 0.9 : b.host !== a.host ? 0.32 : 0.16;
  }
  function stopHd() { if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio.onended = null; curAudio = null; } }
  function playHd(i, my) {
    var l = lines[i], a = hdAudio(i);
    stopHd();
    curAudio = a;
    a.playbackRate = speed;
    try { a.preservesPitch = true; } catch (e) {}
    try { a.currentTime = 0; } catch (e) {}
    wire(a, i);
    boundary = true; simulated = false;
    a.onended = function () { if (my !== token) return; setWord(l.words.length); gapTimer = setTimeout(function () { if (my === token && playing) startLine(i + 1); }, pauseAfter(i) * 1000 / speed); };
    function fail() { if (my !== token) return; mode = 'instant'; paintEngine(); note(T.hdFailed); startLine(i); }
    a.onerror = fail;
    var pr = a.play(); if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === 'AbortError') return; fail(); });
    if (i + 1 < lines.length) hdAudio(i + 1);
  }

  // ---------- Playback ----------
  var cur = 0, word = -1, playing = false, speed = 1;
  var token = 0, lineAt = 0, boundary = false, simulated = false, watchdog = 0, gapTimer = 0;
  var pulse = 0;

  function setWord(i) {
    if (i === word) return;
    word = i;
    pulse = 1;
    var ws = wordNodes[cur] || [];
    for (var k = 0; k < ws.length; k++) {
      ws[k].classList.toggle('now', k === i);
      ws[k].classList.toggle('said', k < i);
    }
  }
  function markLine(i) {
    lineNodes.forEach(function (n, k) { n.classList.toggle('on', k === i); });
    (wordNodes[i] || []).forEach(function (w) { w.classList.remove('now', 'said'); });
    var n = lineNodes[i];
    if (n && !$('cp-studio').hidden) {
      var box = scriptBox.getBoundingClientRect(), r = n.getBoundingClientRect();
      if (r.top < box.top || r.bottom > box.bottom) scriptBox.scrollTop += r.top - box.top - box.height / 3;
    }
  }
  function voiceFor(host) {
    if (!voices.length) return null;
    return voices[Math.min(host, voices.length - 1)];
  }
  function startLine(i) {
    clearTimeout(watchdog); clearTimeout(gapTimer);
    if (i >= lines.length) { stop(true); return; }
    cur = i; word = -1;
    var my = ++token;
    markLine(i);
    lineAt = performance.now();
    boundary = false;
    var l = lines[i];
    if (mode === 'hd') { playHd(i, my); return; }
    if (!hasSpeech || simulated) { simulated = true; return; }
    try { synth.cancel(); } catch (e) { /* ignore */ }
    var u = new SpeechSynthesisUtterance(l.text);
    var v = voiceFor(l.host);
    if (v) u.voice = v;
    u.lang = v ? v.lang : (LANG_TAGS[LANG] || [LANG])[0];
    u.rate = speed;
    // Two hosts on one voice still sound different.
    u.pitch = ep.format === 'duo' && (!v || voices.length < 2) ? (l.host ? 1.25 : 0.85) : 1;
    var started = false;
    u.onstart = function () { if (my !== token) return; started = true; lineAt = performance.now(); };
    u.onboundary = function (e) {
      if (my !== token || (e.name && e.name !== 'word')) return;
      boundary = true;
      var ci = e.charIndex, k = 0;
      for (var j = 0; j < l.offs.length; j++) if (l.offs[j] <= ci) k = j;
      setWord(k);
    };
    u.onend = function () { if (my !== token) return; setWord(l.words.length); gapTimer = setTimeout(function () { if (my === token && playing) startLine(i + 1); }, GAP * 1000 / speed); };
    u.onerror = function (e) {
      if (my !== token || e.error === 'interrupted' || e.error === 'canceled') return;
      simulated = true; lineAt = performance.now();
    };
    synth.speak(u);
    // No voice at all (some browsers and headless ones never start): fall back to silent captions.
    watchdog = setTimeout(function () { if (my === token && !started && playing) { simulated = true; lineAt = performance.now(); note(T.noSpeech); try { synth.cancel(); } catch (e) {} } }, 2500);
  }
  function start(i) {
    if (mode === 'hd') ensureAC();
    playing = true;
    updatePlay();
    startLine(typeof i === 'number' ? i : cur);
    loop();
  }
  function stop(atEnd) {
    playing = false;
    token++;
    clearTimeout(watchdog); clearTimeout(gapTimer);
    try { if (hasSpeech) synth.cancel(); } catch (e) { /* ignore */ }
    stopHd();
    if (atEnd) { cur = 0; markLine(-1); if (recording) stopRecording(); }
    updatePlay();
  }
  function toggle() { if (playing) stop(false); else start(); }
  function updatePlay() {
    ['cp-play', 'cp-play2'].forEach(function (id) {
      var b = $(id);
      b.classList.toggle('on', playing);
      b.setAttribute('aria-label', playing ? T.pause : T.play);
      b.firstChild.textContent = playing ? '❚❚' : '▶';
    });
  }
  $('cp-play').onclick = toggle;
  $('cp-play2').onclick = toggle;
  $('cp-prev').onclick = function () { var i = Math.max(0, cur - 1); if (playing) start(i); else { cur = i; markLine(i); } };
  $('cp-next').onclick = function () { var i = Math.min(lines.length - 1, cur + 1); if (playing) start(i); else { cur = i; markLine(i); } };

  // Speed
  [0.75, 1, 1.25, 1.5].forEach(function (s) {
    var b = el('button', 'cp-seg' + (s === 1 ? ' on' : ''), s + '×');
    b.type = 'button';
    b.onclick = function () {
      speed = s;
      if (curAudio) curAudio.playbackRate = s;
      Array.prototype.forEach.call($('cp-speed').children, function (c) { c.classList.toggle('on', c === b); });
      if (playing && mode !== 'hd') start(cur);
    };
    $('cp-speed').appendChild(b);
  });

  // Voice engine: free instant browser speech, or studio neural voices made once and stored.
  var engineBtns = {};
  function engineNote(text) { var n = $('cp-engine-note'); n.textContent = text; n.hidden = !text; }
  function paintEngine() {
    ['instant', 'hd'].forEach(function (m) { engineBtns[m].classList.toggle('on', mode === m); engineBtns[m].setAttribute('aria-pressed', mode === m ? 'true' : 'false'); });
    engineNote(mode === 'hd' ? T.hdReady : '');
    var rb = $('cp-rec'); if (rb && !recording) rb.textContent = mode === 'hd' ? T.recHd : T.rec;
  }
  function setMode(m) {
    if (m === mode) return;
    var was = playing; if (was) stop(false);
    mode = m; simulated = false; paintEngine();
    if (was) start(cur);
  }
  [['instant', '⚡ '], ['hd', '🎙️ ']].forEach(function (pair) {
    var b = el('button', 'cp-seg', pair[1] + T[pair[0]]);
    b.type = 'button';
    b.onclick = function () {
      if (pair[0] === 'instant' || hdReady) { setMode(pair[0]); return; }
      if (!window.__CRAVIO_BUILDER) { engineNote(T.hdNeedsBuilder); return; }
      try { parent.postMessage({ __cravioPodVoices: 1 }, '*'); } catch (e) { return; }
      b.disabled = true; engineNote(T.hdBusy);
    };
    engineBtns[pair[0]] = b;
    $('cp-engine').appendChild(b);
  });
  if (!hdReady && window.__CRAVIO_BUILDER) {
    var mk = el('button', 'cp-btn cp-hd', '🎙️ ' + (V ? T.hdUpdate : T.hdMake));
    mk.type = 'button';
    mk.onclick = function () { engineBtns.hd.onclick(); mk.disabled = true; };
    $('cp-engine-row').appendChild(mk);
  }
  var parentOrigin = "";
  try { parentOrigin = new URL(document.referrer).origin; } catch (_) {}
  window.addEventListener('message', function (e) {
    if (parent === window || !parentOrigin || e.source !== parent || e.origin !== parentOrigin) return;
    var d = e.data && e.data.__cravioPodVoicesDone;
    if (!d) return;
    engineBtns.hd.disabled = false;
    var mk2 = document.querySelector('.cp-hd'); if (mk2) mk2.disabled = false;
    engineNote(typeof d.error === 'string' ? d.error.slice(0, 300) : '');
  });
  paintEngine();

  // Host setup: switching asks Cravio for a rewrite through the prompt bar.
  ['solo', 'duo'].forEach(function (f) {
    var b = el('button', 'cp-seg' + (ep.format === f ? ' on' : ''), T[f]);
    b.type = 'button';
    b.setAttribute('aria-pressed', ep.format === f ? 'true' : 'false');
    b.onclick = function () {
      if (ep.format === f) return;
      try { parent.postMessage({ __cravioRefine: f === 'duo' ? T.toDuo : T.toSolo }, '*'); } catch (e) { return; }
      var n = $('cp-setup-note'); n.textContent = T.sent; n.hidden = false;
    };
    $('cp-setup').appendChild(b);
  });

  // ---------- Tabs ----------
  function tab(name) {
    var gram = name === 'gram';
    $('cp-studio').hidden = gram;
    $('cp-gram').hidden = !gram;
    $('cp-tab-studio').classList.toggle('on', !gram);
    $('cp-tab-gram').classList.toggle('on', gram);
    $('cp-tab-studio').setAttribute('aria-selected', gram ? 'false' : 'true');
    $('cp-tab-gram').setAttribute('aria-selected', gram ? 'true' : 'false');
    if (gram) { sizeCanvas(); loop(); }
  }
  $('cp-tab-studio').onclick = function () { tab('studio'); };
  $('cp-tab-gram').onclick = function () { tab('gram'); };

  // ---------- Audiogram ----------
  var SIZES = { '9:16': [720, 1280], '1:1': [1080, 1080], '16:9': [1280, 720] };
  var aspect = SIZES[ep.aspect] ? ep.aspect : '1:1';
  var cv = $('cp-canvas'), ctx = cv.getContext('2d');
  function sizeCanvas() {
    var s = SIZES[aspect];
    if (cv.width !== s[0] || cv.height !== s[1]) { cv.width = s[0]; cv.height = s[1]; }
    $('cp-stage').setAttribute('data-aspect', aspect);
  }
  [['9:16', T.reels], ['1:1', T.square], ['16:9', T.wide]].forEach(function (a) {
    var b = el('button', 'cp-seg' + (a[0] === aspect ? ' on' : ''), a[1]);
    b.type = 'button';
    b.onclick = function () {
      aspect = a[0];
      Array.prototype.forEach.call($('cp-aspect').children, function (c) { c.classList.toggle('on', c === b); });
      sizeCanvas(); draw(performance.now());
    };
    $('cp-aspect').appendChild(b);
  });

  var amp = 0.06, bars = [];
  for (var bi = 0; bi < 56; bi++) bars.push({ ph: Math.random() * 6.28, sp: 4 + Math.random() * 6, v: 0 });

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapWords(ws, maxW) {
    var rows = [[]], w = 0, space = ctx.measureText(' ').width;
    ws.forEach(function (o) {
      if (rows[rows.length - 1].length && w + space + o.w > maxW) { rows.push([]); w = 0; }
      var row = rows[rows.length - 1];
      w += (row.length ? space : 0) + o.w;
      row.push(o);
    });
    return rows;
  }
  function draw(now) {
    var W = cv.width, H = cv.height, m = Math.min(W, H);
    var t = now / 1000;
    // Background
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#160b2e'); g.addColorStop(1, '#04030a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var r1 = ctx.createRadialGradient(W * 0.2, H * 0.1, 0, W * 0.2, H * 0.1, m * 0.8);
    r1.addColorStop(0, 'rgba(168,85,247,.45)'); r1.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = r1; ctx.fillRect(0, 0, W, H);
    var r2 = ctx.createRadialGradient(W * 0.9, H * 0.95, 0, W * 0.9, H * 0.95, m * 0.7);
    r2.addColorStop(0, 'rgba(34,211,238,.3)'); r2.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = r2; ctx.fillRect(0, 0, W, H);

    var pad = m * 0.07;
    ctx.direction = RTL ? 'rtl' : 'ltr';
    // Cover and title
    var cs = m * 0.16, cx = RTL ? W - pad - cs : pad, cy = pad;
    var cg = ctx.createLinearGradient(cx, cy, cx + cs, cy + cs);
    cg.addColorStop(0, '#7c3aed'); cg.addColorStop(0.55, '#ec4899'); cg.addColorStop(1, '#22d3ee');
    ctx.save(); ctx.shadowColor = 'rgba(168,85,247,.8)'; ctx.shadowBlur = m * 0.04;
    roundRect(cx, cy, cs, cs, cs * 0.24); ctx.fillStyle = cg; ctx.fill(); ctx.restore();
    ctx.font = (cs * 0.5) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ep.cover || '🎙️', cx + cs / 2, cy + cs / 2 + cs * 0.03);
    var tx = RTL ? cx - pad * 0.45 : cx + cs + pad * 0.45;
    ctx.textAlign = RTL ? 'right' : 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + (m * 0.045) + 'px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
    var titleW = W - cs - pad * 2.6;
    var tRows = wrapWords(words(ep.title).map(function (w) { return { s: w, w: ctx.measureText(w).width }; }), titleW).slice(0, 2);
    tRows.forEach(function (row, k) { ctx.fillText(row.map(function (o) { return o.s; }).join(' '), tx, cy + k * m * 0.055); });
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '600 ' + (m * 0.028) + 'px system-ui, sans-serif';
    ctx.fillText('Cravio Pod', tx, cy + tRows.length * m * 0.055 + m * 0.01);

    // Waveform: louder on each spoken word, calm between lines.
    var live = speechLevel();
    var target = live !== null ? 0.08 + live * 1.1 : playing ? 0.32 + pulse * 0.6 : 0.06;
    amp += (target - amp) * 0.18;
    pulse *= 0.86;
    var wy = H * (aspect === '16:9' ? 0.5 : 0.48), wh = H * (aspect === '9:16' ? 0.16 : 0.22);
    var n = bars.length, bw = (W - pad * 2) / n;
    var wg = ctx.createLinearGradient(pad, 0, W - pad, 0);
    wg.addColorStop(0, '#a855f7'); wg.addColorStop(0.5, '#ec4899'); wg.addColorStop(1, '#22d3ee');
    ctx.save(); ctx.fillStyle = wg; ctx.shadowColor = 'rgba(192,132,252,.9)'; ctx.shadowBlur = m * 0.025;
    for (var i = 0; i < n; i++) {
      var b = bars[i];
      var center = 1 - Math.abs(i - n / 2) / (n / 2);
      var shape = live !== null
        ? 0.25 + 0.75 * (freq[3 + Math.floor((1 - center) * 40)] / 255) * 1.4
        : 0.35 + 0.65 * Math.abs(Math.sin(t * b.sp + b.ph)) * (0.5 + 0.5 * center);
      var goal = Math.max(0.04, amp * shape);
      b.v += (goal - b.v) * 0.35;
      var h = Math.max(m * 0.006, b.v * wh);
      roundRect(pad + i * bw + bw * 0.2, wy - h, bw * 0.6, h * 2, Math.min(bw * 0.3, h));
      ctx.fill();
    }
    ctx.restore();

    // Speaker and captions
    var l = lines[cur];
    if (l) {
      var host = ep.hosts[l.host] || ep.hosts[0];
      var capTop = wy + wh + m * 0.08;
      ctx.font = '700 ' + (m * 0.03) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var label = host.emoji + '  ' + host.name;
      var lw = ctx.measureText(label).width + m * 0.06;
      roundRect(W / 2 - lw / 2, capTop - m * 0.03, lw, m * 0.06, m * 0.03);
      ctx.fillStyle = HOST_COLORS[l.host] === '#22d3ee' ? 'rgba(34,211,238,.22)' : 'rgba(168,85,247,.28)'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(label, W / 2, capTop);

      // A window of up to 8 words around the spoken one.
      var size = m * (aspect === '16:9' ? 0.05 : 0.058);
      ctx.font = '800 ' + size + 'px system-ui, -apple-system, Segoe UI, Arial, sans-serif';
      var k0 = Math.max(0, Math.floor(Math.max(0, word) / 8) * 8);
      var chunk = l.words.slice(k0, k0 + 8).map(function (w, j) { return { s: w, w: ctx.measureText(w).width, k: k0 + j }; });
      var rows = wrapWords(chunk, W - pad * 2).slice(0, 3);
      var lineH = size * 1.3, y0 = capTop + m * 0.08;
      var space = ctx.measureText(' ').width;
      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      rows.forEach(function (row, ri) {
        var rw = row.reduce(function (a, o) { return a + o.w; }, 0) + space * (row.length - 1);
        var x = RTL ? (W + rw) / 2 : (W - rw) / 2;
        row.forEach(function (o) {
          var px = RTL ? x - o.w : x;
          if (o.k === word) {
            ctx.save(); ctx.shadowColor = '#e879f9'; ctx.shadowBlur = size * 0.6;
            roundRect(px - size * 0.15, y0 + ri * lineH - size * 0.08, o.w + size * 0.3, size * 1.2, size * 0.25);
            ctx.fillStyle = 'rgba(217,70,239,.35)'; ctx.fill(); ctx.restore();
            ctx.fillStyle = '#fff';
          } else ctx.fillStyle = o.k < word ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.42)';
          ctx.fillText(o.s, px, y0 + ri * lineH);
          x = RTL ? x - o.w - space : x + o.w + space;
        });
      });
    }
    // Progress
    var pos = l ? l.start + Math.min(l.end - l.start, playing ? (now - lineAt) / 1000 * speed : 0) : 0;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, H - m * 0.012, W, m * 0.012);
    ctx.fillStyle = wg; ctx.fillRect(RTL ? W - W * pos / TOTAL : 0, H - m * 0.012, W * pos / TOTAL, m * 0.012);
    return pos;
  }

  var looping = false;
  function loop() {
    if (looping) return;
    looping = true;
    requestAnimationFrame(function frame(now) {
      // Without speech boundaries, words follow the estimated speaking speed.
      var l = lines[cur];
      if (playing && l && mode === 'hd' && curAudio && curAudio.duration) {
        var fr = curAudio.currentTime / curAudio.duration, wk = 0, len = l.text.length || 1;
        for (var j = 0; j < l.offs.length; j++) if (l.offs[j] / len <= fr) wk = j;
        setWord(wk);
      }
      if (playing && l && !boundary) {
        var el2 = (now - lineAt) / 1000 * speed;
        setWord(Math.min(l.words.length - 1, Math.floor(el2 * WPS)));
        if (simulated && el2 >= l.end - l.start) {
          var i = cur;
          setWord(l.words.length);
          lineAt = now + 1e9;
          gapTimer = setTimeout(function () { if (playing && cur === i) startLine(i + 1); }, GAP * 1000 / speed);
        }
      }
      var pos = 0;
      if (!$('cp-gram').hidden || recording) pos = draw(now);
      if (recording && CAPPED && pos >= CAP) { stopRecording(); stop(false); }
      else if (l) pos = l.start + Math.min(l.end - l.start, playing ? (now - lineAt) / 1000 * speed : 0);
      $('cp-time').textContent = clock(Math.max(0, pos)) + ' / ' + clock(TOTAL);
      if (playing || !$('cp-gram').hidden || recording) requestAnimationFrame(frame);
      else looping = false;
    });
  }

  // ---------- Downloads ----------
  function slug() { return (ep.title || 'cravio-pod').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'cravio-pod'; }
  function save(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function srtTime(s) {
    var ms = Math.round(s * 1000);
    function p(n, w) { return String(n).padStart(w || 2, '0'); }
    return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3);
  }
  function cappedEpisode() {
    var keep = {};
    dlLines.forEach(function (l) { keep[l.seg + ':' + l.idx] = 1; });
    var segs = [];
    ep.segments.forEach(function (s, si) {
      var ls = s.lines.filter(function (_, li) { return keep[si + ':' + li]; });
      if (ls.length) segs.push(Object.assign({}, s, { lines: ls }));
    });
    var copy = Object.assign({}, ep, { segments: segs });
    if (ep.voice && ep.voice.keys) {
      var n = dlLines.length;
      copy.voice = Object.assign({}, ep.voice, { keys: ep.voice.keys.slice(0, n), urls: (ep.voice.urls || []).slice(0, n) });
    }
    return copy;
  }
  function playerHtml() {
    if (!CAPPED) return PRISTINE;
    var json = JSON.stringify(Object.assign({}, DATA, { episode: cappedEpisode(), cap: null, capNote: '' }))
      .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return PRISTINE.replace(/(<script[^>]*id="cravio-pod-data"[^>]*>)[\s\S]*?(<\/script>)/, function (_, a, b) { return a + json + b; });
  }
  if (CAPPED && DATA.capNote) { $('cp-cap-note').textContent = DATA.capNote; $('cp-cap-note').hidden = false; }
  $('cp-dl-player').onclick = function () { save(new Blob([playerHtml()], { type: 'text/html' }), slug() + '.html'); };
  $('cp-dl-srt').onclick = function () {
    var out = dlLines.map(function (l, i) {
      var who = ep.format === 'duo' ? (ep.hosts[l.host] || ep.hosts[0]).name + ': ' : '';
      return (i + 1) + '\n' + srtTime(l.start) + ' --> ' + srtTime(l.end) + '\n' + who + l.text + '\n';
    }).join('\n');
    save(new Blob([out], { type: 'text/plain' }), slug() + '.srt');
  };
  $('cp-dl-txt').onclick = function () {
    var out = [ep.title, ep.tagline || '', ''];
    (CAPPED ? cappedEpisode() : ep).segments.forEach(function (s) {
      out.push('## ' + s.topic);
      s.lines.forEach(function (l) { out.push((ep.hosts[l.host] || ep.hosts[0]).name + ': ' + l.text); });
      out.push('');
    });
    save(new Blob([out.join('\n')], { type: 'text/plain' }), slug() + '.txt');
  };

  // Video of the audiogram (waveform and captions; speech synthesis can't be captured).
  var recording = null, chunks = [];
  function stopRecording() {
    if (!recording) return;
    try { recording.stop(); } catch (e) { /* ignore */ }
  }
  $('cp-rec').onclick = function () {
    if (recording) { stopRecording(); stop(false); return; }
    if (!cv.captureStream || !window.MediaRecorder) { $('cp-rec').disabled = true; return; }
    var type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
    var stream = cv.captureStream(30);
    if (mode === 'hd') {
      try {
        ensureAC();
        recDest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      } catch (e) { /* video without voice */ }
    }
    try { recording = new MediaRecorder(stream, type ? { mimeType: type } : undefined); } catch (e) { recording = null; return; }
    chunks = [];
    recording.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    recording.onstop = function () {
      var ext = (recording && recording.mimeType || '').indexOf('mp4') >= 0 ? 'mp4' : 'webm';
      save(new Blob(chunks, { type: ext === 'mp4' ? 'video/mp4' : 'video/webm' }), slug() + '-' + aspect.replace(':', 'x') + '.' + ext);
      recording = null;
      $('cp-rec').textContent = mode === 'hd' ? T.recHd : T.rec; $('cp-rec').classList.remove('on');
    };
    recording.start(250);
    $('cp-rec').textContent = T.recStop; $('cp-rec').classList.add('on');
    $('cp-rec-note').hidden = mode === 'hd';
    start(0);
  };

  // ---------- Labels ----------
  $('cp-tab-studio').textContent = '🎙️ ' + T.studio;
  $('cp-tab-gram').textContent = '〰️ ' + T.gram;
  $('cp-setup-l').textContent = T.setup;
  $('cp-engine-l').textContent = T.engine;
  $('cp-speed-l').textContent = T.speed;
  $('cp-script-l').textContent = T.script;
  $('cp-aspect-l').textContent = T.aspect;
  $('cp-prev').setAttribute('aria-label', T.prev); $('cp-prev').title = T.prev;
  $('cp-next').setAttribute('aria-label', T.next); $('cp-next').title = T.next;
  $('cp-dl-player').textContent = T.dlPlayer;
  $('cp-dl-srt').textContent = T.dlSrt;
  $('cp-dl-txt').textContent = T.dlTxt;
  $('cp-rec').textContent = mode === 'hd' ? T.recHd : T.rec;
  $('cp-rec-note').textContent = T.recNote;

  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (e.key !== ' ' || e.ctrlKey || e.metaKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON'))) return;
    e.preventDefault(); toggle();
  });
  window.addEventListener('pagehide', function () { try { if (hasSpeech) synth.cancel(); } catch (e) {} });

  updatePlay();
  sizeCanvas();
  $('cp-time').textContent = '0:00 / ' + clock(TOTAL);
  if (DATA.view === 'gram') tab('gram');
})();
`;
