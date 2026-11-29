/* صفحهٔ نمونه: همان داده و همان چرخ، فقط برای سنجیدن سه طرح */
(function () {
  'use strict';
  var J = window.Jalali, D = window.Data, C = window.Cal, W = window.Wheel;
  var fa = C.fa, t = J.today(), MODE = 'rasmi';
  var $ = function (id) { return document.getElementById(id); };

  /* ارقام ابجد — فقط پوستهٔ اسطرلاب نشانشان می‌دهد */
  var ONES = ['', 'ا', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح', 'ط'];
  var TENS = ['', 'ی', 'ک', 'ل'];
  function abjad(n) { return TENS[Math.floor(n / 10)] + ONES[n % 10]; }

  $('y').textContent = fa(t.jy);
  $('m').textContent = D.MONTHS[t.jm - 1];
  $('d').textContent = fa(t.jd);
  $('month-name').textContent = D.MONTHS[t.jm - 1] + ' ' + fa(t.jy);

  W.build($('wheel'), t.jy, MODE);
  W.mark($('wheel'), 'sel', J.doyOf(t.jy, t.jm, t.jd));

  var r = C.reading(t.jy, t.jm, t.jd, MODE);
  var rf = C.reading(t.jy, t.jm, t.jd, 'fasli');
  var f = C.festivals(t.jy, t.jm, t.jd, MODE);
  var h = '<div class="hub-kicker">' + D.WEEK[J.weekday(t.jy, t.jm, t.jd)] + ' · ' +
          fa(t.jd) + ' ' + D.MONTHS[t.jm - 1] + ' ' + fa(t.jy) + '</div>' +
          '<div class="hub-name">' + (r.name || '—') + '</div>' +
          '<div class="hub-mean">' + r.mean + '</div>';
  if (f.length) {
    h += '<div class="hub-badges">';
    f.forEach(function (x) { h += '<span class="badge ' + x.k + '">' + x.n + '</span>'; });
    h += '</div>';
  }
  h += '<div class="hub-foot">' + C.gregFa(J.j2g(t.jy, t.jm, t.jd)) + ' · روز ' + fa(J.doyOf(t.jy, t.jm, t.jd)) + ' سال</div>' +
       '<div class="hub-alt">خوانش زرتشتی: <b>' + rf.name + '</b>' + (rf.mIdx ? ' از ' + D.MONTHS[rf.mIdx - 1] : '') + '</div>';
  $('hub').innerHTML = h;

  var L = J.monthLen(t.jy, t.jm), lead = J.weekday(t.jy, t.jm, 1), g = '', i;
  for (i = 0; i < lead; i++) g += '<span class="cell blank"></span>';
  for (i = 1; i <= L; i++) {
    var rr = C.reading(t.jy, t.jm, i, MODE), ff = C.festivals(t.jy, t.jm, i, MODE);
    var jashn = ff.filter(function (x) { return x.k === 'jashn'; })[0];
    var top = jashn || ff[0];
    var cls = ['cell'];
    if (jashn) cls.push('jashn');
    else if (ff.some(function (x) { return x.k === 'gahan'; })) cls.push('gahan');
    if (!rr.name) cls.push('off');
    if (i === t.jd) cls.push('now');
    g += '<button class="' + cls.join(' ') + '" aria-pressed="' + (i === t.jd) + '">' +
      '<span class="wd">' + D.WEEK[J.weekday(t.jy, t.jm, i)] + '</span>' +
      '<span class="num">' + fa(i) + '<span class="abjad">' + abjad(i) + '</span></span>' +
      '<span class="greg">' + C.gregEn(J.j2g(t.jy, t.jm, i)) + '</span>' +
      '<span class="nm">' + (rr.name ? '<b>' + rr.name + '</b>' : '—') + '</span>' +
      '<span class="fest">' + (top ? top.n : '') + '</span></button>';
  }
  $('grid').innerHTML = g;

  g = '';
  for (i = 0; i < 12; i++) {
    var isJ = D.JASHN.some(function (Jn) { return Jn.d === i + 1 && D.MONTHS[Jn.m - 1] === D.DAYS[i].name; });
    g += '<button class="name-card' + (isJ ? ' is-jashn' : '') + '">' +
         '<span class="i">' + fa(i + 1) + '</span><span class="t">' + D.DAYS[i].name + '</span>' +
         '<span class="m">' + D.DAYS[i].mean + '</span></button>';
  }
  $('name-list').innerHTML = g;

  g = '<thead><tr><th>جشن</th><th>نام‌روز</th><th>تقویم رسمی</th><th>زرتشتی</th><th>میلادی</th></tr></thead><tbody>';
  D.JASHN.slice(0, 7).forEach(function (Jn) {
    var ra = C.jashnDate(t.jy, Jn, 'rasmi'), rz = C.jashnDate(t.jy, Jn, 'fasli');
    g += '<tr><td class="nm">' + Jn.n + '</td><td>' + D.DAYS[Jn.d - 1].name + ' از ' + D.MONTHS[Jn.m - 1] + '</td>' +
      '<td class="on">' + fa(ra.jd) + ' ' + D.MONTHS[ra.jm - 1] + '</td>' +
      '<td>' + fa(rz.jd) + ' ' + D.MONTHS[rz.jm - 1] + '</td>' +
      '<td class="muted"><span class="ltr">' + C.gregEn(J.j2g(t.jy, ra.jm, ra.jd)) + '</span></td></tr>';
  });
  $('feast-table').innerHTML = g + '</tbody>';

  g = '';
  D.NOTES.slice(0, 3).forEach(function (N) { g += '<div class="note"><b>' + N[0] + '</b><p>' + N[1] + '</p></div>'; });
  $('notes').innerHTML = g;

  /* کلید طرح */
  var bar = document.getElementById('skinbar');
  var link = document.getElementById('skin');
  try {
    var saved = localStorage.getItem('namrooz-skin');
    if (saved) setSkin(saved);
  } catch (e) {}
  function setSkin(href) {
    link.href = href;
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.skin === href);
    });
    document.documentElement.dataset.skin = href.replace(/.*\//, '').replace('.css', '');
    try { localStorage.setItem('namrooz-skin', href); } catch (e) {}
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-skin]');
    if (b) setSkin(b.dataset.skin);
  });
}());
