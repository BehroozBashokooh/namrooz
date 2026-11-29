/* آزمون زنده — همان محاسبه‌ای که صفحه با آن کار می‌کند، اینجا جلوی چشم کاربر
   روی لنگرهای تاریخی و روی سیصد سال داده آزموده می‌شود. */
(function (global) {
  'use strict';
  var J = global.Jalali, D = global.Data, C = global.Cal, fa = global.Cal.fa;

  function num(n) {
    return fa(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));
  }
  function iso(g) {
    return g.gy + '-' + String(g.gm).padStart(2, '0') + '-' + String(g.gd).padStart(2, '0');
  }
  function gw(jy, jm, jd) { return iso(J.j2g(jy, jm, jd)) + ' · ' + D.WEEK[J.weekday(jy, jm, jd)]; }

  function run() {
    var t = [], i, bad, n;

    t.push({
      q: '۲۲ بهمن ۱۳۵۷ — روز پیروزی انقلاب',
      want: '1979-02-11 · یک‌شنبه',
      got: gw(1357, 11, 22)
    });
    t.push({ q: 'نوروز ۱۴۰۳', want: '2024-03-20 · چهارشنبه', got: gw(1403, 1, 1) });
    t.push({
      q: 'سال ۱۴۰۳ کبیسه است (اسفند ۳۰ روز)',
      want: '۳۰ روز', got: fa(J.monthLen(1403, 12)) + ' روز'
    });
    t.push({ q: 'نوروز ۱۴۰۴', want: '2025-03-21 · جمعه', got: gw(1404, 1, 1) });
    t.push({ q: 'نوروز ۱۴۰۵', want: '2026-03-21 · شنبه', got: gw(1405, 1, 1) });

    /* ساعت خودِ دستگاه شما */
    var now = new Date();
    var td = J.today();
    t.push({
      q: 'امروزِ دستگاه شما، رفته و برگشته',
      want: iso({ gy: now.getFullYear(), gm: now.getMonth() + 1, gd: now.getDate() }),
      got: iso(J.j2g(td.jy, td.jm, td.jd)),
      note: fa(td.jd) + ' ' + D.MONTHS[td.jm - 1] + ' ' + fa(td.jy)
    });

    /* رفت‌وبرگشت روی هر روزِ سیصد سال */
    var a = J.j2d(1200, 1, 1), b = J.j2d(1500, 12, 29);
    bad = 0;
    for (var jdn = a; jdn <= b; jdn++) {
      var d = J.d2j(jdn);
      if (J.j2d(d.jy, d.jm, d.jd) !== jdn) bad++;
    }
    n = b - a + 1;
    t.push({
      q: 'تبدیل رفت‌وبرگشت برای هر روزِ ۱۲۰۰ تا ۱۵۰۰',
      want: '۰ ناسازگاری', got: num(bad) + ' ناسازگاری در ' + num(n) + ' روز'
    });

    /* طول سال */
    bad = 0;
    for (var y = 1200; y <= 1500; y++) {
      var s = 0;
      for (var m = 1; m <= 12; m++) s += J.monthLen(y, m);
      if (s !== J.yearLen(y) || (s !== 365 && s !== 366)) bad++;
    }
    t.push({
      q: 'مجموع روزهای ماه‌ها در هر سال ۳۶۵ یا ۳۶۶ است',
      want: '۰ ناسازگاری', got: num(bad) + ' ناسازگاری در ۳۰۱ سال'
    });

    /* پیوستگی روزهای هفته */
    bad = 0;
    var prev = J.weekday(1399, 1, 1);
    for (var k = J.j2d(1399, 1, 1) + 1; k <= J.j2d(1410, 1, 1); k++) {
      var dd = J.d2j(k), w = J.weekday(dd.jy, dd.jm, dd.jd);
      if (w !== (prev + 1) % 7) bad++;
      prev = w;
    }
    t.push({
      q: 'روز هفته هر بار دقیقاً یکی جلو می‌رود (۱۳۹۹ تا ۱۴۱۰)',
      want: '۰ ناسازگاری', got: num(bad) + ' ناسازگاری'
    });

    /* آزمون معنایی: جای مهرگان در خوانش زرتشتی */
    var mg = C.jashnDate(1405, { m: 7, d: 16 }, 'fasli');
    t.push({
      q: 'مهرگان در خوانش زرتشتی — تاریخی که زرتشتیان ایران به کار می‌برند',
      want: '۱۰ مهر', got: fa(mg.jd) + ' ' + D.MONTHS[mg.jm - 1]
    });

    var html = '<thead><tr><th>آزمون</th><th>انتظار</th><th>نتیجهٔ همین صفحه</th><th></th></tr></thead><tbody>';
    var allOk = true;
    for (i = 0; i < t.length; i++) {
      var ok = t[i].want === t[i].got || (t[i].want && t[i].got && t[i].got.indexOf(t[i].want) === 0);
      if (!ok) allOk = false;
      html += '<tr><td class="wrap">' + t[i].q + (t[i].note ? ' <span class="muted">(' + t[i].note + ')</span>' : '') +
        '</td><td class="muted"><span class="ltr">' + t[i].want + '</span></td>' +
        '<td><span class="ltr">' + t[i].got + '</span></td>' +
        '<td class="' + (ok ? 'pass' : 'fail') + '">' + (ok ? '✓' : '✗') + '</td></tr>';
    }
    html += '</tbody>';
    document.getElementById('verify-table').innerHTML = html;
    var head = document.getElementById('verify-state');
    head.textContent = allOk
      ? 'همهٔ ' + fa(t.length) + ' آزمون همین الان در مرورگر شما اجرا شد و درست درآمد.'
      : 'یکی از آزمون‌ها درست درنیامد — سطر قرمز را ببینید.';
    head.className = 'verify-state ' + (allOk ? 'ok' : 'bad');
  }

  function start() {
    var head = document.getElementById('verify-state');
    if (!head) return;
    head.textContent = 'در حال اجرای آزمون…';
    setTimeout(run, 30);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}(window));
