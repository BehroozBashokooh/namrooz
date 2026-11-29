/* وصل‌کردن همه‌چیز: وضعیت، چرخ، نمای ماه و پنل روز */
(function (global) {
  'use strict';
  var J = global.Jalali, D = global.Data, C = global.Cal, W = global.Wheel;
  var fa = C.fa;
  var MINY = 1200, MAXY = 1500;

  var today = J.today();
  var S = { jy: today.jy, jm: today.jm, mode: 'rasmi', sel: { jy: today.jy, jm: today.jm, jd: today.jd } };

  var $ = function (id) { return document.getElementById(id); };
  var svg, hub, grid;

  /* ---------- وضعیت از نشانی ---------- */
  function readHash() {
    var m = /^#(\d{3,4})-(\d{1,2})-(\d{1,2})(-z)?$/.exec(location.hash || '');
    if (!m) return;
    var jy = +m[1], jm = +m[2], jd = +m[3];
    if (jy < MINY || jy > MAXY || jm < 1 || jm > 12) return;
    if (jd < 1 || jd > J.monthLen(jy, jm)) return;
    S.jy = jy; S.jm = jm; S.sel = { jy: jy, jm: jm, jd: jd };
    S.mode = m[4] ? 'fasli' : 'rasmi';
  }
  function writeHash() {
    var h = '#' + S.sel.jy + '-' + S.sel.jm + '-' + S.sel.jd + (S.mode === 'fasli' ? '-z' : '');
    if (location.hash !== h) history.replaceState(null, '', h);
  }

  function select(jy, jm, jd) {
    S.sel = { jy: jy, jm: jm, jd: jd };
    if (jy !== S.jy) { S.jy = jy; S.jm = jm; renderAll(); return; }
    if (jm !== S.jm) { S.jm = jm; renderGrid(); }
    renderHub(); renderGridSelection();
    W.mark(svg, 'sel', J.doyOf(jy, jm, jd));
    writeHash();
  }

  /* ---------- مرکز چرخ ---------- */
  function renderHub() {
    var s = S.sel;
    var ra = C.reading(s.jy, s.jm, s.jd, 'rasmi');
    var rf = C.reading(s.jy, s.jm, s.jd, 'fasli');
    var r = S.mode === 'rasmi' ? ra : rf;
    var f = C.festivals(s.jy, s.jm, s.jd, S.mode);
    var g = J.j2g(s.jy, s.jm, s.jd);
    var doy = J.doyOf(s.jy, s.jm, s.jd);
    var other = S.mode === 'rasmi' ? rf : ra;
    var otherLabel = S.mode === 'rasmi' ? 'زرتشتی' : 'رسمی';

    var h = '<div class="hub-kicker">' + D.WEEK[J.weekday(s.jy, s.jm, s.jd)] + ' · ' +
            fa(s.jd) + ' ' + D.MONTHS[s.jm - 1] + ' ' + fa(s.jy) + '</div>' +
            '<div class="hub-name">' + (r.name || '—') + '</div>' +
            '<div class="hub-mean">' + r.mean + '</div>';
    if (f.length) {
      h += '<div class="hub-badges">';
      f.forEach(function (x) {
        h += '<span class="badge ' + x.k + '">' + x.n + (x.nth ? ' · روز ' + fa(x.nth) : '') + '</span>';
      });
      h += '</div>';
    }
    h += '<div class="hub-foot">' + C.gregFa(g) + ' · روز ' + fa(doy) + ' سال</div>' +
         '<div class="hub-alt">خوانش ' + otherLabel + ': <b>' + (other.name || '—') + '</b>' +
         (other.mIdx ? ' از ' + D.MONTHS[other.mIdx - 1] : '') + '</div>';
    hub.innerHTML = h;
  }

  /* ---------- نمای ماه ---------- */
  function cellHTML(jy, jm, jd) {
    var r = C.reading(jy, jm, jd, S.mode);
    var f = C.festivals(jy, jm, jd, S.mode);
    var g = J.j2g(jy, jm, jd);
    var cls = ['cell'];
    var jashn = f.filter(function (x) { return x.k === 'jashn'; })[0];
    var top = jashn || f.filter(function (x) { return x.k === 'civil'; })[0] || f[0];
    if (jashn) cls.push('jashn');
    else if (f.some(function (x) { return x.k === 'gahan'; })) cls.push('gahan');
    if (!r.name) cls.push('off');
    if (jy === today.jy && jm === today.jm && jd === today.jd) cls.push('now');
    var tm = (S.mode === 'fasli' && r.mIdx && r.mIdx !== jm) ?
             '<span class="tm"> · ' + D.MONTHS[r.mIdx - 1] + '</span>' : '';
    return '<button class="' + cls.join(' ') + '" data-d="' + jd + '" aria-pressed="false">' +
      '<span class="wd">' + D.WEEK[J.weekday(jy, jm, jd)] + '</span>' +
      '<span class="num">' + fa(jd) + '</span>' +
      '<span class="greg">' + C.gregEn(g) + '</span>' +
      '<span class="nm">' + (r.name ? '<b>' + r.name + '</b>' + tm : '—') + '</span>' +
      '<span class="fest">' + (top ? top.n : '') + '</span></button>';
  }
  function renderGrid() {
    var L = J.monthLen(S.jy, S.jm), lead = J.weekday(S.jy, S.jm, 1), h = '', i;
    for (i = 0; i < lead; i++) h += '<span class="cell blank"></span>';
    for (i = 1; i <= L; i++) h += cellHTML(S.jy, S.jm, i);
    grid.innerHTML = h;
    $('month-name').textContent = D.MONTHS[S.jm - 1] + ' ' + fa(S.jy);
    renderGridSelection();
  }
  function renderGridSelection() {
    var cells = grid.querySelectorAll('.cell[data-d]');
    for (var i = 0; i < cells.length; i++) {
      var on = S.sel.jy === S.jy && S.sel.jm === S.jm && +cells[i].dataset.d === S.sel.jd;
      cells[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  /* ---------- جدول جشن‌ها ---------- */
  function renderFeasts() {
    var jy = S.jy;
    var h = '<thead><tr><th>جشن</th><th>نام‌روز</th><th>تقویم رسمی</th><th>زرتشتی</th><th>میلادی</th><th>معنا</th></tr></thead><tbody>';
    D.JASHN.forEach(function (Jn) {
      var ra = C.jashnDate(jy, Jn, 'rasmi'), rf = C.jashnDate(jy, Jn, 'fasli');
      var act = S.mode === 'rasmi' ? ra : rf;
      var g = J.j2g(jy, act.jm, act.jd);
      h += '<tr data-m="' + act.jm + '" data-d="' + act.jd + '">' +
        '<td class="nm">' + Jn.n + '</td>' +
        '<td>' + D.DAYS[Jn.d - 1].name + ' از ' + D.MONTHS[Jn.m - 1] + '</td>' +
        '<td' + (S.mode === 'rasmi' ? ' class="on"' : '') + '>' + fa(ra.jd) + ' ' + D.MONTHS[ra.jm - 1] + '</td>' +
        '<td' + (S.mode === 'fasli' ? ' class="on"' : '') + '>' + fa(rf.jd) + ' ' + D.MONTHS[rf.jm - 1] + '</td>' +
        '<td class="muted"><span class="ltr">' + C.gregEn(g) + ' ' + g.gy + '</span></td>' +
        '<td class="muted wrap">' + Jn.w + '</td></tr>';
    });
    $('feast-table').innerHTML = h + '</tbody>';
  }
  function renderGahan() {
    var jy = S.jy;
    var h = '<thead><tr><th>گاهنبار</th><th>روزهای سال</th><th>تاریخ خورشیدی</th><th>میلادی</th><th>هنگام</th></tr></thead><tbody>';
    D.GAHANBAR.forEach(function (G) {
      var a = J.fromDoy(jy, G.a), b = J.fromDoy(jy, G.b);
      var ga = J.j2g(jy, a.jm, a.jd), gb = J.j2g(jy, b.jm, b.jd);
      h += '<tr data-m="' + a.jm + '" data-d="' + a.jd + '">' +
        '<td class="nm">' + G.n + '</td>' +
        '<td class="muted">' + fa(G.a) + '–' + fa(G.b) + '</td>' +
        '<td>' + fa(a.jd) + ' ' + D.MONTHS[a.jm - 1] + ' – ' + fa(b.jd) + ' ' + D.MONTHS[b.jm - 1] + '</td>' +
        '<td class="muted"><span class="ltr">' + C.gregEn(ga) + ' – ' + C.gregEn(gb) + '</span></td>' +
        '<td class="muted wrap">' + G.w + '</td></tr>';
    });
    $('gahan-table').innerHTML = h + '</tbody>';
  }

  /* ---------- بخش‌های ثابت ---------- */
  function renderStatic() {
    var h = '', i;
    for (i = 0; i < D.DAYS.length; i++) {
      var isJ = D.JASHN.some(function (Jn) { return Jn.d === i + 1 && D.MONTHS[Jn.m - 1] === D.DAYS[i].name; });
      h += '<div class="name-card' + (isJ ? ' is-jashn' : '') + '">' +
           '<span class="i">' + fa(i + 1) + '</span><span class="t">' + D.DAYS[i].name + '</span>' +
           '<div class="m">' + D.DAYS[i].mean + '</div></div>';
    }
    $('name-list').innerHTML = h;
    h = '';
    for (i = 0; i < D.GATHA.length; i++) {
      h += '<div class="name-card"><span class="i">' + fa(361 + i) + '</span>' +
           '<span class="t">' + D.GATHA[i].name + '</span><div class="m">' + D.GATHA[i].mean + '</div></div>';
    }
    h += '<div class="name-card"><span class="i">۳۶۶</span><span class="t">' + D.LEAPDAY.name +
         '</span><div class="m">' + D.LEAPDAY.mean + '</div></div>';
    $('gatha-list').innerHTML = h;
    h = '';
    D.NOTES.forEach(function (N) { h += '<div class="note"><b>' + N[0] + '</b><p>' + N[1] + '</p></div>'; });
    $('notes').innerHTML = h;
  }

  function renderAll() {
    W.build(svg, S.jy, S.mode);
    W.mark(svg, 'sel', (S.sel.jy === S.jy) ? J.doyOf(S.sel.jy, S.sel.jm, S.sel.jd) : 0);
    $('year-label').textContent = fa(S.jy);
    renderHub(); renderGrid(); renderFeasts(); renderGahan(); writeHash();
  }

  /* ---------- رویدادها ---------- */
  function stepYear(k) {
    var y = S.jy + k;
    if (y < MINY || y > MAXY) return;
    S.jy = y;
    if (S.sel.jd > J.monthLen(y, S.sel.jm)) S.sel.jd = J.monthLen(y, S.sel.jm);
    S.sel.jy = y;
    renderAll();
  }
  function stepMonth(k) {
    var m = S.jm + k, y = S.jy;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    if (y < MINY || y > MAXY) return;
    S.jm = m;
    if (y !== S.jy) { S.jy = y; renderAll(); } else { renderGrid(); }
  }
  function setMode(m) {
    S.mode = m;
    $('mode-rasmi').setAttribute('aria-pressed', m === 'rasmi');
    $('mode-fasli').setAttribute('aria-pressed', m === 'fasli');
    try { localStorage.setItem('namrooz-mode', m); } catch (e) {}
    renderAll();
  }

  function init() {
    svg = $('wheel'); hub = $('hub'); grid = $('grid');
    try {
      var sv = localStorage.getItem('namrooz-mode');
      if (sv === 'fasli' || sv === 'rasmi') S.mode = sv;
    } catch (e) {}
    readHash();
    $('mode-rasmi').setAttribute('aria-pressed', S.mode === 'rasmi');
    $('mode-fasli').setAttribute('aria-pressed', S.mode === 'fasli');

    $('year-prev').onclick = function () { stepYear(-1); };
    $('year-next').onclick = function () { stepYear(1); };
    $('month-prev').onclick = function () { stepMonth(-1); };
    $('month-next').onclick = function () { stepMonth(1); };
    $('today-btn').onclick = function () {
      S.jy = today.jy; S.jm = today.jm; S.sel = { jy: today.jy, jm: today.jm, jd: today.jd };
      renderAll();
    };
    $('mode-rasmi').onclick = function () { setMode('rasmi'); };
    $('mode-fasli').onclick = function () { setMode('fasli'); };

    svg.addEventListener('pointermove', function (e) {
      var doy = W.doyAt(svg, e.clientX, e.clientY);
      W.mark(svg, 'hover', doy);
      svg.style.cursor = doy ? 'pointer' : 'default';
    });
    svg.addEventListener('pointerleave', function () { W.mark(svg, 'hover', 0); });
    svg.addEventListener('click', function (e) {
      var doy = W.doyAt(svg, e.clientX, e.clientY);
      if (!doy) return;
      var dt = J.fromDoy(S.jy, doy);
      select(S.jy, dt.jm, dt.jd);
    });

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cell[data-d]');
      if (b) select(S.jy, S.jm, +b.dataset.d);
    });
    document.addEventListener('click', function (e) {
      var tr = e.target.closest('#feast-table tr[data-m], #gahan-table tr[data-m]');
      if (tr) select(S.jy, +tr.dataset.m, +tr.dataset.d);
    });
    document.addEventListener('keydown', function (e) {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { stepMonth(-1); }
      else if (e.key === 'ArrowLeft') { stepMonth(1); }
    });
    var epi = $('epi-jump');
    if (epi) {
      var jump = function () {
        select(S.jy, 1, 1);
        var pw = document.querySelector('.plate-wrap');
        if (pw) pw.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      epi.addEventListener('click', jump);
      epi.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(); }
      });
    }

    window.addEventListener('hashchange', function () { readHash(); renderAll(); });

    renderStatic();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}(window));
