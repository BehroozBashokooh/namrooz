/* وصل‌کردن همه‌چیز: وضعیت، چرخ، نمای ماه، روز شما و خروجی تقویم */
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
  var DATE_HASH = /^#(\d{3,4})-(\d{1,2})-(\d{1,2})(-z)?$/;
  function readHash() {
    var m = DATE_HASH.exec(location.hash || '');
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

  function select(jy, jm, jd, keepScroll) {
    if (jy < MINY || jy > MAXY) return;
    var yearChanged = jy !== S.jy;
    S.sel = { jy: jy, jm: jm, jd: jd };
    S.jy = jy; S.jm = jm;
    if (yearChanged) { renderAll(); return; }
    renderGrid(); renderHub(); renderBar();
    W.mark(svg, 'sel', J.doyOf(jy, jm, jd));
    writeHash();
    if (!keepScroll) { /* جای صفحه دست‌نخورده می‌ماند */ }
  }

  /* ---------- نوار بالا ---------- */
  function renderBar() {
    $('year-label').textContent = fa(S.jy);
    $('month-label').textContent = D.MONTHS[S.jm - 1];
    $('day-label').textContent = fa(S.sel.jm === S.jm && S.sel.jy === S.jy ? S.sel.jd : 1);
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
      '<span class="num">' + fa(jd) + '<span class="abjad">' + C.abjad(jd) + '</span></span>' +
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

  /* ---------- جدول‌ها ---------- */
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

  function renderStatic() {
    var h = '', i;
    for (i = 0; i < D.DAYS.length; i++) {
      var isJ = D.JASHN.some(function (Jn) { return Jn.d === i + 1 && D.MONTHS[Jn.m - 1] === D.DAYS[i].name; });
      h += '<button class="name-card' + (isJ ? ' is-jashn' : '') + '" data-i="' + (i + 1) +
           '" data-name="' + D.DAYS[i].name + '">' +
           '<span class="i">' + fa(i + 1) + '</span><span class="t">' + D.DAYS[i].name + '</span>' +
           '<span class="m">' + D.DAYS[i].mean + '</span></button>';
    }
    $('name-list').innerHTML = h;
    h = '';
    for (i = 0; i < D.GATHA.length; i++) {
      h += '<button class="name-card" data-doy="' + (361 + i) + '" data-name="' + D.GATHA[i].name +
           '"><span class="i">' + fa(361 + i) + '</span>' +
           '<span class="t">' + D.GATHA[i].name + '</span><span class="m">' + D.GATHA[i].mean + '</span></button>';
    }
    h += '<div class="name-card"><span class="i">۳۶۶</span><span class="t">' + D.LEAPDAY.name +
         '</span><span class="m">' + D.LEAPDAY.mean + '</span></div>';
    $('gatha-list').innerHTML = h;
    h = '';
    D.NOTES.forEach(function (N) { h += '<div class="note"><b>' + N[0] + '</b><p>' + N[1] + '</p></div>'; });
    $('notes').innerHTML = h;
  }

  function renderAll() {
    W.build(svg, S.jy, S.mode);
    W.mark(svg, 'sel', (S.sel.jy === S.jy) ? J.doyOf(S.sel.jy, S.sel.jm, S.sel.jd) : 0);
    renderBar(); renderHub(); renderGrid(); renderFeasts(); renderGahan();
    renderLookup(); writeHash();
  }

  /* ---------- گام‌ها ---------- */
  function stepYear(k) {
    var y = S.jy + k;
    if (y < MINY || y > MAXY) return;
    var jd = Math.min(S.sel.jd, J.monthLen(y, S.sel.jm));
    select(y, S.sel.jm, jd);
  }
  function stepMonth(k) {
    var m = S.jm + k, y = S.jy;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    if (y < MINY || y > MAXY) return;
    select(y, m, Math.min(S.sel.jd, J.monthLen(y, m)));
  }
  function stepDay(k) {
    var base = (S.sel.jy === S.jy && S.sel.jm === S.jm) ? S.sel : { jy: S.jy, jm: S.jm, jd: 1 };
    var d = J.d2j(J.j2d(base.jy, base.jm, base.jd) + k);
    select(d.jy, d.jm, d.jd);
  }
  function setMode(m) {
    S.mode = m;
    $('mode-rasmi').setAttribute('aria-pressed', m === 'rasmi');
    $('mode-fasli').setAttribute('aria-pressed', m === 'fasli');
    try { localStorage.setItem('namrooz-mode', m); } catch (e) {}
    renderAll();
    syncIcsMode();
  }

  /* ---------- روز شما ---------- */
  function fillSelect(el, items, val) {
    var h = '';
    for (var i = 0; i < items.length; i++) {
      h += '<option value="' + items[i].v + '"' + (items[i].v === val ? ' selected' : '') + '>' + items[i].t + '</option>';
    }
    el.innerHTML = h;
  }
  function lkState() {
    return { jy: +$('lk-jy').value, jm: +$('lk-jm').value, jd: +$('lk-jd').value };
  }
  function lkSetDays(jy, jm, keep) {
    var L = J.monthLen(jy, jm), items = [];
    for (var d = 1; d <= L; d++) items.push({ v: d, t: fa(d) });
    fillSelect($('lk-jd'), items, Math.min(keep || 1, L));
  }
  function lkSet(jy, jm, jd) {
    $('lk-jy').value = jy;
    fillSelect($('lk-jm'), D.MONTHS.map(function (m, i) { return { v: i + 1, t: m }; }), jm);
    lkSetDays(jy, jm, jd);
    var g = J.j2g(jy, jm, jd);
    $('lk-g').value = g.gy + '-' + (g.gm < 10 ? '0' : '') + g.gm + '-' + (g.gd < 10 ? '0' : '') + g.gd;
    renderLookup();
  }
  function renderLookup() {
    var out = $('lk-out');
    if (!out) return;
    var s = lkState();
    if (!s.jy || s.jy < MINY || s.jy > MAXY || !s.jm || !s.jd) {
      out.innerHTML = '<p class="mean">تاریخی میان ۱۲۰۰ تا ۱۵۰۰ خورشیدی بنویسید.</p>';
      return;
    }
    if (s.jd > J.monthLen(s.jy, s.jm)) s.jd = J.monthLen(s.jy, s.jm);
    var ra = C.reading(s.jy, s.jm, s.jd, 'rasmi');
    var rf = C.reading(s.jy, s.jm, s.jd, 'fasli');
    var r = S.mode === 'rasmi' ? ra : rf;
    var f = C.festivals(s.jy, s.jm, s.jd, S.mode);
    var g = J.j2g(s.jy, s.jm, s.jd);
    var diff = J.j2d(today.jy, today.jm, today.jd) - J.j2d(s.jy, s.jm, s.jd);

    var h = '<div class="lk-card">';
    h += '<div class="lk-big">' + (r.name || '—') + '</div>';
    h += '<div class="lk-sub">' + (r.name ? r.name + '‌روز از ' + (r.mIdx ? D.MONTHS[r.mIdx - 1] + 'ماه' : 'پنجه') : 'روز سی‌ویکم، بی‌نام در گاه‌شماری کهن') + '</div>';
    h += '<div class="lk-line">' + D.WEEK[J.weekday(s.jy, s.jm, s.jd)] + ' · ' + fa(s.jd) + ' ' +
         D.MONTHS[s.jm - 1] + ' ' + fa(s.jy) + ' · ' + C.gregFa(g) + '</div>';
    h += '<div class="lk-line muted">' + r.mean + '</div>';
    if (f.length) {
      h += '<div class="chips">';
      f.forEach(function (x) { h += '<span class="chip ' + x.k + '">' + x.n + '</span>'; });
      h += '</div>';
    }
    h += '<dl class="lk-rows">';
    h += '<div><dt>خوانش رسمی</dt><dd>' + (ra.name || '—') + '</dd></div>';
    h += '<div><dt>خوانش زرتشتی</dt><dd>' + rf.name + (rf.mIdx ? ' از ' + D.MONTHS[rf.mIdx - 1] : ' (پنجه)') + '</dd></div>';
    h += '<div><dt>روز سال</dt><dd>' + fa(J.doyOf(s.jy, s.jm, s.jd)) + ' از ' + fa(J.yearLen(s.jy)) + '</dd></div>';
    h += '<div><dt>به ابجد</dt><dd>' + C.abjad(s.jd) + ' ' + D.MONTHS[s.jm - 1] + '</dd></div>';
    if (diff > 0) h += '<div><dt>از آن روز</dt><dd>' + fa(diff) + ' روز گذشته</dd></div>';
    else if (diff < 0) h += '<div><dt>تا آن روز</dt><dd>' + fa(-diff) + ' روز مانده</dd></div>';
    else h += '<div><dt>امروز</dt><dd>همین امروز است</dd></div>';

    /* همان نام‌روز در سال جاری */
    if (s.jy !== today.jy) {
      var same = { jm: s.jm, jd: Math.min(s.jd, J.monthLen(today.jy, s.jm)) };
      if (S.mode === 'fasli') {
        var dd = J.fromDoy(today.jy, Math.min(J.doyOf(s.jy, s.jm, s.jd), J.yearLen(today.jy)));
        same = dd;
      }
      var g2 = J.j2g(today.jy, same.jm, same.jd);
      h += '<div><dt>امسال</dt><dd>' + fa(same.jd) + ' ' + D.MONTHS[same.jm - 1] + ' ' + fa(today.jy) +
           ' · ' + C.gregFa(g2) + '</dd></div>';
    }
    h += '</dl>';
    h += '<div class="btn-row"><button class="btn tiny" id="lk-show">روی چرخ نشان بده</button>';
    if (r.name && (global.Lore || {})[r.name]) {
      h += '<button class="btn tiny ghost" id="lk-lore">دربارهٔ نام این روز</button>';
    }
    h += '</div>';
    h += '</div>';
    out.innerHTML = h;
    var bl = $('lk-lore');
    if (bl) bl.onclick = function () { openLore(r.name, r.dIdx || 0, 0); };
    var b = $('lk-show');
    if (b) b.onclick = function () {
      select(s.jy, s.jm, s.jd);
      var pw = document.querySelector('.plate-wrap');
      if (pw) pw.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }

  /* ---------- ریشه‌شناسی و شعر ---------- */
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function runSearch(term) {
    var out = $('gj-out');
    if (!out) return;
    if (!term) { out.innerHTML = '<p class="mean">عبارتی بنویسید و بگردید.</p>'; return; }
    out.innerHTML = '<p class="mean">در گنجور می‌گردیم…</p>';
    global.Ganjoor.search(term, 6, function (err, rows) {
      if (!$('gj-out')) return;
      if (err) {
        $('gj-out').innerHTML = '<p class="mean">گنجور پاسخ نداد. شاید اینترنت وصل نیست — دوباره بزنید.</p>';
        return;
      }
      if (!rows.length) {
        $('gj-out').innerHTML = '<p class="mean">برای «' + esc(term) + '» چیزی پیدا نشد. عبارت دیگری بنویسید.</p>';
        return;
      }
      var h = '';
      rows.forEach(function (r) {
        var cap = (r.title && r.poet && r.title.indexOf(r.poet) === 0)
          ? r.title : (r.poet + (r.title ? ' » ' + r.title : ''));
        h += '<figure class="poem"><blockquote class="beyt-2">' +
             '<span>' + esc(r.a) + '</span><span>' + esc(r.b) + '</span></blockquote>' +
             '<figcaption><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' +
             esc(cap) + '</a></figcaption></figure>';
      });
      $('gj-out').innerHTML = h;
    });
  }
  function nextDayWithName(idx) {
    var L = J.yearLen(S.jy);
    var start = (S.sel.jy === S.jy) ? J.doyOf(S.sel.jy, S.sel.jm, S.sel.jd) : 1;
    for (var k = 1; k <= L; k++) {
      var doy = ((start - 1 + k) % L) + 1;
      var dt = J.fromDoy(S.jy, doy);
      if (C.reading(S.jy, dt.jm, dt.jd, S.mode).dIdx === idx) return dt;
    }
    return null;
  }
  function openLore(name, idx, doy) {
    var el = $('lore'), Lr = (global.Lore || {})[name];
    if (!el || !Lr) return;
    var h = '<div class="lore-head"><h3 class="lore-name">' + esc(name) + '</h3>';
    if (Lr.av || Lr.pa) {
      h += '<div class="lore-forms">' +
        (Lr.av ? 'اوستایی <span class="ltr">' + esc(Lr.av) + '</span>' : '') +
        (Lr.av && Lr.pa ? ' · ' : '') +
        (Lr.pa ? 'پهلوی <span class="ltr">' + esc(Lr.pa) + '</span>' : '') + '</div>';
    }
    h += '<button class="btn tiny" id="lore-close">بستن</button></div>';
    h += '<p class="lore-note">' + Lr.note + '</p>';
    if (Lr.kin) h += '<p class="lore-kin"><span class="lf-label inline">بازمانده‌ها:</span> ' + Lr.kin + '</p>';
    h += '<div class="btn-row"><button class="btn tiny" id="lore-wheel">روی چرخ نشان بده</button></div>';
    h += '<div class="lore-poems"><div class="poems-head">' +
         '<span class="lf-label inline">در گنجور بگرد:</span>' +
         '<input id="gj-term" value="' + esc(Lr.q || '') + '" aria-label="عبارت جست‌وجو">' +
         '<button class="btn tiny" id="gj-go">بگرد</button></div>' +
         '<p class="mean gj-note">جست‌وجو واژه‌به‌واژه در گنجور است، پس گاهی واژه به معنای دیگری آمده — عبارت را عوض کنید و دوباره بگردید.</p>' +
         '<div id="gj-out"></div></div>';
    el.innerHTML = h;
    el.hidden = false;
    $('lore-close').onclick = function () { el.hidden = true; };
    $('lore-wheel').onclick = function () {
      var dt = doy ? J.fromDoy(S.jy, Math.min(doy, J.yearLen(S.jy))) : nextDayWithName(idx);
      if (dt) select(S.jy, dt.jm, dt.jd);
      var pw = document.querySelector('.plate-wrap');
      if (pw) pw.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    $('gj-go').onclick = function () { runSearch($('gj-term').value.trim()); };
    $('gj-term').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); runSearch($('gj-term').value.trim()); }
    });
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (Lr.q) runSearch(Lr.q);
    else $('gj-out').innerHTML = '<p class="mean">برای این نام عبارت آماده‌ای نگذاشته‌ایم؛ چیزی بنویسید و بگردید.</p>';
  }

  /* ---------- خروجی تقویم ---------- */
  function syncIcsMode() {
    var n = $('ics-mode-note');
    if (n) n.textContent = 'بر پایهٔ خوانشِ فعال: ' + (S.mode === 'rasmi' ? 'تقویم رسمی' : 'گاه‌شماری زرتشتی') +
      '. برای تغییر، کلید بالای صفحه را بزنید.';
    var u = $('ics-url');
    if (u) u.textContent = 'https://behroozbashokooh.github.io/namrooz/' +
      (S.mode === 'rasmi' ? 'namrooz.ics' : 'namrooz-zartoshti.ics');
  }
  function initIcs() {
    if (!$('ics-build')) return;
    $('ics-from').value = today.jy;
    $('ics-to').value = Math.min(MAXY, today.jy + 10);
    syncIcsMode();
    $('ics-build').onclick = function () {
      var from = Math.max(MINY, Math.min(MAXY, +$('ics-from').value || today.jy));
      var to = Math.max(from, Math.min(MAXY, +$('ics-to').value || from));
      if (to - from > 100) to = from + 100;
      var text = global.Ics.build({
        from: from, to: to, mode: S.mode,
        jashn: $('ics-jashn').checked,
        gahanbar: $('ics-gahan').checked,
        civil: $('ics-civil').checked
      });
      var n = (text.match(/BEGIN:VEVENT/g) || []).length;
      try {
        var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'namrooz-' + from + '-' + to + '.ics';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        $('ics-result').textContent = 'فایل ساخته شد: ' + fa(n) + ' رویداد، از ' + fa(from) + ' تا ' + fa(to) + '.';
      } catch (e) {
        $('ics-result').textContent = 'مرورگر اجازهٔ دریافت فایل نداد. از راه اشتراک استفاده کنید.';
      }
    };
    $('ics-copy').onclick = function () {
      var t = $('ics-url').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () {
          $('ics-copy').textContent = 'رونوشت شد ✓';
          setTimeout(function () { $('ics-copy').textContent = 'رونوشت نشانی'; }, 2000);
        }, function () { selectText($('ics-url')); });
      } else selectText($('ics-url'));
    };
  }
  function selectText(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  /* ---------- منو ---------- */
  function initMenu() {
    var links = Array.prototype.slice.call(document.querySelectorAll('#menu a'));
    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting ? e.boundingClientRect.top : null; });
      var best = null;
      links.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        if (seen[id] != null && (best === null || seen[id] < seen[best])) best = id;
      });
      links.forEach(function (a) {
        a.classList.toggle('on', best !== null && a.getAttribute('href') === '#' + best);
      });
    }, { rootMargin: '-120px 0px -55% 0px' });
    document.querySelectorAll('.sec-anchor').forEach(function (s) { obs.observe(s); });
  }

  /* ---------- راه‌اندازی ---------- */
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
    $('day-prev').onclick = function () { stepDay(-1); };
    $('day-next').onclick = function () { stepDay(1); };
    $('today-btn').onclick = function () { select(today.jy, today.jm, today.jd); };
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

    /* نام‌روزها: پنل ریشه و شعر را باز کن */
    document.addEventListener('click', function (e) {
      var card = e.target.closest('.name-card[data-name]');
      if (card) { openLore(card.dataset.name, +card.dataset.i || 0, +card.dataset.doy || 0); return; }
      var tr = e.target.closest('#feast-table tr[data-m], #gahan-table tr[data-m]');
      if (tr) select(S.jy, +tr.dataset.m, +tr.dataset.d);
    });

    document.addEventListener('keydown', function (e) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') stepDay(-1);
      else if (e.key === 'ArrowLeft') stepDay(1);
      else if (e.key === 'PageUp') stepMonth(-1);
      else if (e.key === 'PageDown') stepMonth(1);
      else return;
      e.preventDefault();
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

    /* روز شما */
    $('lk-jy').addEventListener('input', function () {
      var s = lkState();
      if (s.jy >= MINY && s.jy <= MAXY) { lkSetDays(s.jy, s.jm, s.jd); syncGreg(); }
      renderLookup();
    });
    $('lk-jm').addEventListener('change', function () {
      var s = lkState(); lkSetDays(s.jy, s.jm, s.jd); syncGreg(); renderLookup();
    });
    $('lk-jd').addEventListener('change', function () { syncGreg(); renderLookup(); });
    $('lk-g').addEventListener('change', function () {
      var v = /^(\d{4})-(\d{2})-(\d{2})$/.exec($('lk-g').value);
      if (!v) return;
      var d = J.d2j(J.g2d(+v[1], +v[2], +v[3]));
      if (d.jy < MINY || d.jy > MAXY) { renderLookup(); return; }
      lkSet(d.jy, d.jm, d.jd);
    });
    function syncGreg() {
      var s = lkState();
      if (!s.jy || s.jy < MINY || s.jy > MAXY) return;
      var g = J.j2g(s.jy, s.jm, Math.min(s.jd, J.monthLen(s.jy, s.jm)));
      $('lk-g').value = g.gy + '-' + (g.gm < 10 ? '0' : '') + g.gm + '-' + (g.gd < 10 ? '0' : '') + g.gd;
    }

    window.addEventListener('hashchange', function () {
      if (!DATE_HASH.test(location.hash)) return;
      readHash(); renderAll();
    });

    renderStatic();
    lkSet(today.jy, today.jm, today.jd);
    initIcs();
    renderAll();
    initMenu();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}(window));
