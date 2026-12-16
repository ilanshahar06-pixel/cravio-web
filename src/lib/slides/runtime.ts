/**
 * The Cravio Slide presenter script. It runs inside the creation (an iframe or a published page),
 * reads the deck from #cravio-slides-data and shows it: navigation, keyboard and swipe, a counter,
 * a progress bar, fullscreen and a presenter popover with notes and a live-audience mockup.
 * It also speaks the builder's filmstrip protocol (__cravioSlides / __cravioCmd).
 * Kept as plain ES5-style text (no backticks, no template placeholders) so it can be embedded as-is.
 */
export const SLIDES_RUNTIME = String.raw`
(function () {
  'use strict';
  var DICT = {
    he: { slide: 'שקופית', prev: 'הקודמת', next: 'הבאה', presenter: 'מצב מציג', fullscreen: 'מסך מלא', exitFs: 'יציאה ממסך מלא', notes: 'הערות דובר', noNotes: 'אין הערות לשקופית הזו', upNext: 'הבאה בתור', end: 'סוף המצגת', timer: 'זמן', reset: 'איפוס', live: 'קהל בשידור חי', scan: 'סרקו כדי להצטרף לסקר החי', demo: 'הדגמה', poll: 'כמה ברורה השקופית הזו?', o1: '🤩 מעולה', o2: '🙂 די ברורה', o3: '🤔 צריך הסבר', votes: 'הצבעות', close: 'סגירה', swipe: 'החליקו או השתמשו בחצים' },
    en: { slide: 'Slide', prev: 'Previous', next: 'Next', presenter: 'Presenter mode', fullscreen: 'Fullscreen', exitFs: 'Exit fullscreen', notes: 'Speaker notes', noNotes: 'No notes for this slide', upNext: 'Up next', end: 'End of deck', timer: 'Time', reset: 'Reset', live: 'Live audience', scan: 'Scan to join the live poll', demo: 'Demo', poll: 'How clear is this slide?', o1: '🤩 Crystal clear', o2: '🙂 Mostly clear', o3: '🤔 Need more', votes: 'votes', close: 'Close', swipe: 'Swipe or use the arrows' },
    ar: { slide: 'شريحة', prev: 'السابقة', next: 'التالية', presenter: 'وضع المقدّم', fullscreen: 'ملء الشاشة', exitFs: 'الخروج من ملء الشاشة', notes: 'ملاحظات المتحدث', noNotes: 'لا ملاحظات لهذه الشريحة', upNext: 'التالية', end: 'نهاية العرض', timer: 'الوقت', reset: 'إعادة', live: 'الجمهور المباشر', scan: 'امسح للانضمام إلى الاستطلاع المباشر', demo: 'عرض توضيحي', poll: 'ما مدى وضوح هذه الشريحة؟', o1: '🤩 واضحة جدًا', o2: '🙂 واضحة غالبًا', o3: '🤔 أحتاج شرحًا', votes: 'أصوات', close: 'إغلاق', swipe: 'اسحب أو استخدم الأسهم' },
    ru: { slide: 'Слайд', prev: 'Назад', next: 'Далее', presenter: 'Режим докладчика', fullscreen: 'Во весь экран', exitFs: 'Выйти из полноэкранного', notes: 'Заметки докладчика', noNotes: 'Для этого слайда нет заметок', upNext: 'Дальше', end: 'Конец презентации', timer: 'Время', reset: 'Сброс', live: 'Зрители онлайн', scan: 'Сканируйте, чтобы участвовать в опросе', demo: 'Демо', poll: 'Насколько понятен этот слайд?', o1: '🤩 Всё ясно', o2: '🙂 В целом ясно', o3: '🤔 Нужно пояснить', votes: 'голосов', close: 'Закрыть', swipe: 'Листайте или используйте стрелки' },
    es: { slide: 'Diapositiva', prev: 'Anterior', next: 'Siguiente', presenter: 'Modo presentador', fullscreen: 'Pantalla completa', exitFs: 'Salir de pantalla completa', notes: 'Notas del orador', noNotes: 'Sin notas para esta diapositiva', upNext: 'A continuación', end: 'Fin de la presentación', timer: 'Tiempo', reset: 'Reiniciar', live: 'Público en vivo', scan: 'Escanea para unirte a la encuesta en vivo', demo: 'Demo', poll: '¿Qué tan clara es esta diapositiva?', o1: '🤩 Clarísima', o2: '🙂 Bastante clara', o3: '🤔 Necesito más', votes: 'votos', close: 'Cerrar', swipe: 'Desliza o usa las flechas' }
  };

  var DATA;
  try { DATA = JSON.parse(document.getElementById('cravio-slides-data').textContent); } catch (e) { return; }
  var deck = DATA && DATA.deck;
  if (!deck || !deck.slides || !deck.slides.length) return;
  var T = DICT[DATA.lang] || DICT.en;
  var RTL = DATA.lang === 'he' || DATA.lang === 'ar';
  var slides = deck.slides;
  var N = slides.length;
  var TALL = deck.aspect === '9:16';
  var W = TALL ? 900 : 1600, H = TALL ? 1600 : 900;
  var $ = function (id) { return document.getElementById(id); };
  var app = $('cs-app'), stage = $('cs-stage'), holder = $('cs-slides');
  var index = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Slides ----------
  function build(s, i) {
    var node = el('section', 'cs-slide L-' + s.layout);
    node.setAttribute('aria-roledescription', 'slide');
    node.setAttribute('aria-label', T.slide + ' ' + (i + 1));
    if (s.photo) {
      // A real photograph, full-bleed, under dark glass so the words always read.
      node.className += ' has-photo';
      var ph = el('div', 'cs-photo');
      ph.style.backgroundImage = 'url("' + s.photo + '")';
      node.appendChild(ph);
      node.appendChild(el('div', 'cs-shade'));
    } else {
      node.appendChild(el('div', 'cs-orb cs-orb1'));
      node.appendChild(el('div', 'cs-orb cs-orb2'));
    }
    var inner = el('div', 'cs-inner');
    node.appendChild(inner);
    if (s.emoji) inner.appendChild(el('div', 'cs-emoji', s.emoji));
    if (s.layout === 'title') {
      inner.appendChild(el('h1', 'cs-h1', s.title));
      if (s.subtitle) inner.appendChild(el('p', 'cs-sub', s.subtitle));
    } else if (s.layout === 'subtitle') {
      inner.appendChild(el('div', 'cs-kicker', String(i + 1).padStart(2, '0')));
      inner.appendChild(el('h2', 'cs-h2 cs-big', s.title));
      if (s.subtitle) inner.appendChild(el('p', 'cs-sub', s.subtitle));
    } else if (s.layout === 'bullets') {
      inner.appendChild(el('h2', 'cs-h2', s.title));
      var grid = el('div', 'cs-cards' + ((s.bullets || []).length > 3 && !TALL ? ' two' : ''));
      (s.bullets || []).forEach(function (b, k) {
        var c = el('div', 'cs-card');
        c.style.setProperty('--d', (k * 80) + 'ms');
        c.appendChild(el('span', 'cs-num', String(k + 1)));
        c.appendChild(el('span', 'cs-card-t', b));
        grid.appendChild(c);
      });
      inner.appendChild(grid);
    } else if (s.layout === 'split') {
      inner.appendChild(el('h2', 'cs-h2', s.title));
      var row = el('div', 'cs-split');
      [s.left, s.right].forEach(function (col, k) {
        var p = el('div', 'cs-col ' + (k ? 'right' : 'left'));
        p.appendChild(el('h3', 'cs-col-h', (col && col.heading) || ''));
        var ul = el('ul');
        ((col && col.points) || []).forEach(function (pt) { ul.appendChild(el('li', '', pt)); });
        p.appendChild(ul);
        row.appendChild(p);
        if (!k) row.appendChild(el('div', 'cs-vs', 'VS'));
      });
      inner.appendChild(row);
    } else if (s.layout === 'stat') {
      inner.appendChild(el('h2', 'cs-h2', s.title));
      var v = el('div', 'cs-stat', s.stat ? s.stat.value : '');
      v.setAttribute('data-value', s.stat ? s.stat.value : '');
      inner.appendChild(v);
      if (s.stat && s.stat.label) inner.appendChild(el('div', 'cs-stat-l', s.stat.label));
      if (s.subtitle) inner.appendChild(el('p', 'cs-sub', s.subtitle));
    }
    return node;
  }
  var nodes = slides.map(build);
  nodes.forEach(function (n) { holder.appendChild(n); });

  // A number on a stat slide counts up when the slide appears.
  function countUp(node) {
    var v = node.querySelector('.cs-stat');
    if (!v) return;
    var full = v.getAttribute('data-value') || '';
    var m = full.match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!m) return;
    var target = parseFloat(m[2].replace(',', '.'));
    var decimals = (m[2].split(/[.,]/)[1] || '').length;
    var t0 = performance.now();
    function step(now) {
      var k = Math.min(1, (now - t0) / 900);
      var e = 1 - Math.pow(1 - k, 3);
      v.textContent = m[1] + (target * e).toFixed(decimals) + m[3];
      if (k < 1) requestAnimationFrame(step); else v.textContent = full;
    }
    requestAnimationFrame(step);
  }

  // ---------- Fit the stage ----------
  var wrap = stage.parentNode.parentNode;
  function fit() {
    var cs = getComputedStyle(wrap);
    var cw = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var ch = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var s = Math.min(cw / W, ch / H);
    if (!isFinite(s) || s <= 0) s = 0.2;
    stage.style.transform = 'scale(' + s + ')';
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    wrap.style.setProperty('--sw', (W * s) + 'px');
    wrap.style.setProperty('--sh', (H * s) + 'px');
  }
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(wrap);

  // ---------- Navigation ----------
  function report() {
    try {
      parent.postMessage({ __cravioSlides: {
        index: index, count: N,
        titles: slides.map(function (s) { return s.title; }),
        notes: slides.map(function (s) { return s.notes || ''; })
      } }, '*');
    } catch (e) { /* not in a frame */ }
  }
  function show(i) {
    i = Math.max(0, Math.min(N - 1, i | 0));
    var dirn = i >= index ? 1 : -1;
    index = i;
    nodes.forEach(function (n, k) {
      n.classList.toggle('on', k === i);
      n.classList.toggle('before', k < i);
      n.classList.toggle('after', k > i);
      n.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    app.style.setProperty('--dir', String(dirn));
    $('cs-count').textContent = T.slide + ' ' + (i + 1) + ' / ' + N;
    $('cs-progress-bar').style.width = ((i + 1) / N * 100) + '%';
    $('cs-prev').disabled = i === 0;
    $('cs-next').disabled = i === N - 1;
    countUp(nodes[i]);
    renderPresenter();
    report();
  }
  function next() { show(index + 1); }
  function prev() { show(index - 1); }
  $('cs-prev').onclick = prev;
  $('cs-next').onclick = next;

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var k = e.key;
    var fwd = RTL ? 'ArrowLeft' : 'ArrowRight';
    var back = RTL ? 'ArrowRight' : 'ArrowLeft';
    if (k === fwd || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); next(); }
    else if (k === back || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); show(0); }
    else if (k === 'End') { e.preventDefault(); show(N - 1); }
    else if (k === 'f' || k === 'F') { e.preventDefault(); toggleFs(); }
    else if (k === 'p' || k === 'P') { e.preventDefault(); togglePresenter(); }
    else if (k === 'Escape' && !$('cs-presenter').hidden) { togglePresenter(false); }
  });

  // Swipe on the stage: a quick horizontal move changes the slide.
  var sx = 0, sy = 0, st = 0, tracking = false;
  var area = wrap;
  area.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  area.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - st < 800) {
      var forward = RTL ? dx > 0 : dx < 0;
      if (forward) next(); else prev();
    }
  }, { passive: true });

  // ---------- Fullscreen ----------
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFs() {
    try {
      if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (app.requestFullscreen || app.webkitRequestFullscreen).call(app);
    } catch (e) { /* not allowed here */ }
  }
  function fsLabel() {
    var b = $('cs-fs');
    b.title = isFs() ? T.exitFs : T.fullscreen;
    b.setAttribute('aria-label', b.title);
    b.textContent = isFs() ? '🗗' : '⛶';
    $('cs-p-fs').textContent = (isFs() ? '🗗 ' : '⛶ ') + b.title;
    setTimeout(fit, 60);
  }
  document.addEventListener('fullscreenchange', fsLabel);
  document.addEventListener('webkitfullscreenchange', fsLabel);
  $('cs-fs').onclick = toggleFs;
  $('cs-p-fs').onclick = toggleFs;

  // ---------- Presenter popover ----------
  var t0 = Date.now(), timerId = 0, pollTimer = 0;
  var votes = [0, 0, 0];
  function renderPresenter() {
    var s = slides[index];
    $('cs-p-notes').textContent = s.notes || T.noNotes;
    $('cs-p-notes').classList.toggle('empty', !s.notes);
    $('cs-p-next').textContent = index < N - 1 ? slides[index + 1].title : T.end;
    $('cs-p-pos').textContent = (index + 1) + ' / ' + N;
  }
  function tick() {
    var s = Math.floor((Date.now() - t0) / 1000);
    $('cs-p-time').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function renderPoll() {
    var total = votes[0] + votes[1] + votes[2];
    for (var i = 0; i < 3; i++) {
      var pct = total ? Math.round(votes[i] / total * 100) : 0;
      $('cs-o' + i + '-bar').style.width = pct + '%';
      $('cs-o' + i + '-v').textContent = pct + '%';
    }
    $('cs-votes').textContent = total + ' ' + T.votes;
  }
  function togglePresenter(force) {
    var pop = $('cs-presenter');
    var open = typeof force === 'boolean' ? force : pop.hidden;
    pop.hidden = !open;
    $('cs-pres').setAttribute('aria-expanded', open ? 'true' : 'false');
    clearInterval(timerId); clearInterval(pollTimer);
    if (open) {
      renderPresenter(); tick(); renderPoll();
      timerId = setInterval(tick, 1000);
      // A demo audience: a few simulated votes arrive while the popover is open.
      pollTimer = setInterval(function () {
        var r = Math.random();
        votes[r < 0.55 ? 0 : r < 0.85 ? 1 : 2] += 1 + Math.floor(Math.random() * 2);
        renderPoll();
      }, 1800);
    }
  }
  $('cs-pres').onclick = function () { togglePresenter(); };
  $('cs-p-close').onclick = function () { togglePresenter(false); };
  $('cs-p-reset').onclick = function () { t0 = Date.now(); tick(); };
  [0, 1, 2].forEach(function (i) {
    $('cs-o' + i).onclick = function () { votes[i] += 1; renderPoll(); };
  });

  // A QR-style placeholder drawn from the deck title (not a real code).
  (function qr() {
    var svg = $('cs-qr');
    var n = 21, h = 0, out = '';
    var seed = deck.title || 'cravio';
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="7" height="7" rx="1.2" fill="currentColor"/>' +
        '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" rx=".8" fill="#fff"/>' +
        '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx=".6" fill="currentColor"/>';
    }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      if (!inFinder && rnd() > 0.52) out += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="currentColor"/>';
    }
    svg.innerHTML = '<rect x="-1" y="-1" width="' + (n + 2) + '" height="' + (n + 2) + '" fill="#fff" rx="1.5"/>' + out + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7);
  })();

  // ---------- Labels ----------
  $('cs-prev').setAttribute('aria-label', T.prev);
  $('cs-next').setAttribute('aria-label', T.next);
  $('cs-prev-t').textContent = T.prev;
  $('cs-next-t').textContent = T.next;
  $('cs-pres-t').textContent = T.presenter;
  $('cs-pres').title = T.presenter + ' (P)';
  $('cs-p-title').textContent = T.presenter;
  $('cs-p-notes-l').textContent = T.notes;
  $('cs-p-next-l').textContent = T.upNext;
  $('cs-p-time-l').textContent = T.timer;
  $('cs-p-reset').textContent = T.reset;
  $('cs-p-close').setAttribute('aria-label', T.close);
  $('cs-p-live').textContent = T.live;
  $('cs-p-demo').textContent = T.demo;
  $('cs-p-scan').textContent = T.scan;
  $('cs-p-poll').textContent = T.poll;
  $('cs-o0-t').textContent = T.o1;
  $('cs-o1-t').textContent = T.o2;
  $('cs-o2-t').textContent = T.o3;
  $('cs-hint').textContent = T.swipe;

  // ---------- Builder protocol ----------
  window.addEventListener('message', function (e) {
    var c = e.data && e.data.__cravioCmd;
    if (!c) return;
    if (c.type === 'go') show(c.index);
    if (c.type === 'report') report();
  });

  fsLabel();
  fit();
  show(0);
  setTimeout(function () { $('cs-hint').classList.add('gone'); }, 3500);
})();
`;
