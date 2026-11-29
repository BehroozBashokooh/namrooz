/* ساختن فایل تقویم (iCalendar / RFC 5545) از جشن‌ها.
   همین فایل هم در مرورگر کار می‌کند و هم زیر Node برای ساختن فایل آمادهٔ اشتراک. */
(function (global) {
  'use strict';
  var J = global.Jalali, D = global.Data, C = global.Cal;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dstr(g) { return '' + g.gy + pad(g.gm) + pad(g.gd); }
  function nextDay(jy, jm, jd) { return J.d2g(J.j2d(jy, jm, jd) + 1); }
  function esc(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;')
                    .replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  function blen(ch) {
    var c = ch.codePointAt(0);
    return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  /* تاکردن خط‌ها در ۷۵ اوکتت، بی‌آنکه نویسهٔ چندبایتی نصف شود */
  function fold(line) {
    var chars = Array.from(line), out = '', cur = '', n = 0;
    for (var i = 0; i < chars.length; i++) {
      var b = blen(chars[i]);
      if (n + b > 75) { out += cur + '\r\n'; cur = ' '; n = 1; }
      cur += chars[i]; n += b;
    }
    return out + cur;
  }

  function build(opt) {
    opt = opt || {};
    var from = opt.from || J.today().jy;
    var to = opt.to || (from + 10);
    var mode = opt.mode === 'fasli' ? 'fasli' : 'rasmi';
    var want = { jashn: opt.jashn !== false, gahanbar: opt.gahanbar !== false, civil: opt.civil !== false };
    var stamp = (opt.stamp || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d+/, '');
    var modeName = mode === 'rasmi' ? 'تقویم رسمی' : 'گاه‌شماری زرتشتی';
    var L = [];

    L.push('BEGIN:VCALENDAR');
    L.push('VERSION:2.0');
    L.push('PRODID:-//namrooz//Iranian day-name calendar//FA');
    L.push('CALSCALE:GREGORIAN');
    L.push('METHOD:PUBLISH');
    L.push(fold('X-WR-CALNAME:' + esc('نام‌روز — جشن‌های ایرانی (' + modeName + ')')));
    L.push(fold('X-WR-CALDESC:' + esc('جشن‌های نام‌روز، گاهنبارها و روزهای تقویمی ایران، بر پایهٔ ' +
      modeName + '. ساختهٔ https://behroozbashokooh.github.io/namrooz/')));
    L.push('X-PUBLISHED-TTL:P30D');
    L.push('REFRESH-INTERVAL;VALUE=DURATION:P30D');

    function ev(uid, start, endExclusive, summary, desc) {
      L.push('BEGIN:VEVENT');
      L.push('UID:' + uid + '@namrooz.github.io');
      L.push('DTSTAMP:' + stamp);
      L.push('DTSTART;VALUE=DATE:' + start);
      L.push('DTEND;VALUE=DATE:' + endExclusive);
      L.push(fold('SUMMARY:' + esc(summary)));
      L.push(fold('DESCRIPTION:' + esc(desc)));
      L.push('TRANSP:TRANSPARENT');
      L.push('CATEGORIES:' + esc('نام‌روز'));
      L.push('END:VEVENT');
    }

    for (var jy = from; jy <= to; jy++) {
      var i;
      if (want.jashn) {
        for (i = 0; i < D.JASHN.length; i++) {
          var Jn = D.JASHN[i], dt = C.jashnDate(jy, Jn, mode);
          var other = C.jashnDate(jy, Jn, mode === 'rasmi' ? 'fasli' : 'rasmi');
          ev('jashn-' + i + '-' + jy + '-' + mode,
             dstr(J.j2g(jy, dt.jm, dt.jd)), dstr(nextDay(jy, dt.jm, dt.jd)),
             Jn.n,
             D.DAYS[Jn.d - 1].name + '‌روز از ' + D.MONTHS[Jn.m - 1] + 'ماه · ' + Jn.w + '\n' +
             C.fa(dt.jd) + ' ' + D.MONTHS[dt.jm - 1] + ' ' + C.fa(jy) + ' (' + modeName + ')\n' +
             'در خوانش دیگر: ' + C.fa(other.jd) + ' ' + D.MONTHS[other.jm - 1] + '\n' +
             'https://behroozbashokooh.github.io/namrooz/#' + jy + '-' + dt.jm + '-' + dt.jd);
        }
      }
      if (want.gahanbar) {
        for (i = 0; i < D.GAHANBAR.length; i++) {
          var G = D.GAHANBAR[i];
          var a = J.fromDoy(jy, G.a), b = J.fromDoy(jy, G.b);
          ev('gahanbar-' + i + '-' + jy,
             dstr(J.j2g(jy, a.jm, a.jd)), dstr(nextDay(jy, b.jm, b.jd)),
             'گاهنبار ' + G.n,
             G.w + ' · جشن پنج‌روزه\n' +
             C.fa(a.jd) + ' ' + D.MONTHS[a.jm - 1] + ' تا ' + C.fa(b.jd) + ' ' + D.MONTHS[b.jm - 1] +
             ' ' + C.fa(jy) + '\nروزهای ' + C.fa(G.a) + ' تا ' + C.fa(G.b) + ' سال از نوروز\n' +
             'https://behroozbashokooh.github.io/namrooz/#' + jy + '-' + a.jm + '-' + a.jd);
        }
      }
      if (want.civil) {
        for (i = 0; i < D.CIVIL.length; i++) {
          var Cv = D.CIVIL[i];
          ev('civil-' + i + '-' + jy,
             dstr(J.j2g(jy, Cv.m, Cv.d)), dstr(nextDay(jy, Cv.m, Cv.d)),
             Cv.n, C.fa(Cv.d) + ' ' + D.MONTHS[Cv.m - 1] + ' ' + C.fa(jy));
        }
        var w = C.lastWedOfYear(jy);
        if (w) {
          ev('suri-' + jy, dstr(J.j2g(jy, 12, w)), dstr(nextDay(jy, 12, w)),
             'چهارشنبه‌سوری', 'آخرین چهارشنبهٔ سال؛ جشن شبِ پیش از آن است.');
        }
      }
    }

    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }

  global.Ics = { build: build };
}(typeof window !== 'undefined' ? window : globalThis));
