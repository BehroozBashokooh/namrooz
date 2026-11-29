/* منطق گاه‌شمار: خواندن نام هر روز در دو خوانش، و یافتن جشن‌ها */
(function (global) {
  'use strict';
  var J = global.Jalali, D = global.Data;

  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/\d/g, function (c) { return FA[+c]; }); }

  /* ارقام ابجد — شمارهٔ روز به حروف، چنان‌که در تقویم‌های کهن می‌نوشتند */
  var ABJ_ONES = ['', 'ا', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح', 'ط'];
  var ABJ_TENS = ['', 'ی', 'ک', 'ل'];
  function abjad(n) { return ABJ_TENS[Math.floor(n / 10)] + ABJ_ONES[n % 10]; }

  /* نام روز در خوانش داده‌شده.
     rasmi: نام = شمارهٔ روز در ماهِ رسمی.  fasli: ماه‌های سی‌روزه از نوروز. */
  function reading(jy, jm, jd, mode) {
    if (mode === 'rasmi') {
      if (jd <= 30) return { name: D.DAYS[jd - 1].name, mean: D.DAYS[jd - 1].mean, mIdx: jm, dIdx: jd };
      return { name: null, mean: 'در گاه‌شماری سی‌روزه چنین روزی نبود', mIdx: jm, dIdx: null };
    }
    var doy = J.doyOf(jy, jm, jd);
    if (doy <= 360) {
      var i = (doy - 1) % 30;
      return { name: D.DAYS[i].name, mean: D.DAYS[i].mean, mIdx: Math.floor((doy - 1) / 30) + 1, dIdx: i + 1 };
    }
    if (doy <= 365) {
      var k = doy - 361;
      return { name: D.GATHA[k].name, mean: D.GATHA[k].mean, mIdx: 0, dIdx: null, gatha: true };
    }
    return { name: D.LEAPDAY.name, mean: D.LEAPDAY.mean, mIdx: 0, dIdx: null, gatha: true };
  }

  function lastWedOfYear(jy) {
    var L = J.monthLen(jy, 12);
    for (var d = L; d > 0; d--) if (J.weekday(jy, 12, d) === 4) return d;
    return null;
  }

  function festivals(jy, jm, jd, mode) {
    var out = [], r = reading(jy, jm, jd, mode), doy = J.doyOf(jy, jm, jd), i;
    for (i = 0; i < D.JASHN.length; i++) {
      if (r.dIdx === D.JASHN[i].d && r.mIdx === D.JASHN[i].m) {
        out.push({ k: 'jashn', n: D.JASHN[i].n, s: D.JASHN[i].s || D.JASHN[i].n, w: D.JASHN[i].w });
      }
    }
    for (i = 0; i < D.GAHANBAR.length; i++) {
      var G = D.GAHANBAR[i];
      if (doy >= G.a && doy <= G.b) {
        out.push({ k: 'gahan', n: 'گاهنبار ' + G.n, w: G.w, nth: doy - G.a + 1 });
      }
    }
    for (i = 0; i < D.CIVIL.length; i++) {
      if (D.CIVIL[i].m === jm && D.CIVIL[i].d === jd) out.push({ k: 'civil', n: D.CIVIL[i].n, w: '' });
    }
    if (jm === 12 && jd === lastWedOfYear(jy)) {
      out.push({ k: 'civil', n: 'چهارشنبه‌سوری', w: 'شبِ پیش از این روز' });
    }
    return out;
  }

  /* کمانه‌های ماه روی چرخ: در خوانش رسمی ماه‌های تقویم، در زرتشتی ۱۲×۳۰ به‌اضافهٔ پنجه */
  function monthSpans(jy, mode) {
    var out = [], m, start = 1, L;
    if (mode === 'rasmi') {
      for (m = 1; m <= 12; m++) {
        L = J.monthLen(jy, m);
        out.push({ label: D.MONTHS[m - 1], a: start, b: start + L - 1, idx: m });
        start += L;
      }
    } else {
      for (m = 1; m <= 12; m++) {
        out.push({ label: D.MONTHS[m - 1], a: (m - 1) * 30 + 1, b: m * 30, idx: m });
      }
      out.push({ label: 'پنجه', a: 361, b: J.yearLen(jy), idx: 0 });
    }
    return out;
  }

  /* تاریخ خورشیدیِ هر جشن در خوانش داده‌شده */
  function jashnDate(jy, J1, mode) {
    if (mode === 'rasmi') return { jm: J1.m, jd: J1.d };
    return J.fromDoy(jy, (J1.m - 1) * 30 + J1.d);
  }

  function gregFa(g) { return fa(g.gd) + ' ' + D.GREG[g.gm - 1] + ' ' + fa(g.gy); }
  function gregEn(g) { return g.gd + ' ' + D.GREG_EN[g.gm - 1]; }

  global.Cal = {
    fa: fa, abjad: abjad, reading: reading, festivals: festivals, monthSpans: monthSpans,
    jashnDate: jashnDate, gregFa: gregFa, gregEn: gregEn, lastWedOfYear: lastWedOfYear
  };
}(window));
